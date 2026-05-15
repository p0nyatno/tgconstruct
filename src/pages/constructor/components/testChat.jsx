// FILE: src/pages/constructor/testChat.jsx
// Telegram-like chat panel for testing bot scenarios without deploying.
// Sends messages to /api/bot/test endpoint which runs the scenario graph
// and returns what the bot would have responded.

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import "../styles/testChat.scss";

const API = import.meta.env.VITE_API_URL ?? '';

// ── Fake user identity for test ──
const TEST_USER = {
  id: 999999999,
  first_name: "Test",
  last_name: "User",
  username: "test_user",
  is_bot: false,
};
const TEST_CHAT_ID = 999999999;

let updateIdCounter = 100;

function buildFakeUpdate(text, callbackData = null) {
  updateIdCounter++;
  const now = Math.floor(Date.now() / 1000);

  if (callbackData !== null) {
    return {
      update_id: updateIdCounter,
      callback_query: {
        id: String(updateIdCounter),
        from: TEST_USER,
        chat_instance: "test",
        data: callbackData,
        message: {
          message_id: updateIdCounter - 1,
          from: { id: 0, is_bot: true, first_name: "Bot" },
          chat: { id: TEST_CHAT_ID, type: "private" },
          date: now,
          text: text || "",
        },
      },
    };
  }

  return {
    update_id: updateIdCounter,
    message: {
      message_id: updateIdCounter,
      from: TEST_USER,
      chat: { id: TEST_CHAT_ID, type: "private" },
      date: now,
      text: text,
    },
  };
}

/* ── Icons ── */
const IconClose = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const IconSend = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);
const IconTrash = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
  </svg>
);
const IconBot = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="10" rx="2" />
    <circle cx="12" cy="5" r="2" />
    <path d="M12 7v4" />
    <line x1="8" y1="16" x2="8" y2="16" strokeWidth="3" />
    <line x1="16" y1="16" x2="16" y2="16" strokeWidth="3" />
  </svg>
);
const IconRestart = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
  </svg>
);

function MessageBubble({ msg, onCallbackClick }) {
  const isUser = msg.role === "user";
  const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div className={`tc-message ${isUser ? "tc-message--user" : "tc-message--bot"}`}>
      {!isUser && (
        <div className="tc-message__avatar">
          <IconBot />
        </div>
      )}
      <div className="tc-message__bubble">
        {msg.type === "error" ? (
          <div className="tc-message__error">{msg.text}</div>
        ) : (
          <>
            <div
              className="tc-message__text"
              dangerouslySetInnerHTML={{
                __html: escapeHtml(msg.text || "").replace(/\n/g, "<br/>"),
              }}
            />
            {/* Inline keyboard buttons (NOT reply keyboard — those go above input) */}
            {msg.inlineButtons && msg.inlineButtons.length > 0 && (
              <div className="tc-message__buttons">
                {msg.inlineButtons.map((row, ri) => (
                  <div key={ri} className="tc-message__btn-row">
                    {(Array.isArray(row) ? row : [row]).map((btn, bi) => (
                      <button
                        key={bi}
                        className="tc-message__inline-btn"
                        onClick={() => onCallbackClick?.(btn.callback_data || btn.text, msg.text)}
                      >
                        {btn.text}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
            {/* Attachments */}
            {msg.attachments && msg.attachments.length > 0 && (
              <div className="tc-message__attachments">
                {msg.attachments.map((att, i) => (
                  <div key={i} className="tc-message__attachment">
                    {att.type === "photo" ? (
                      <div className="tc-message__photo-placeholder">📷 Фото</div>
                    ) : (
                      <div className="tc-message__doc-placeholder">📎 {att.name || "Документ"}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        <span className="tc-message__time">{time}</span>
      </div>
    </div>
  );
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function TestChat({ panelsState, botId, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [replyKeyboard, setReplyKeyboard] = useState(null); // current reply keyboard
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const chatIdRef = useRef(TEST_CHAT_ID);

  // Drag state
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef(null);
  const panelRef = useRef(null);

  // Block wheel from reaching workspace's native useZoom listener
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const stop = (e) => e.stopPropagation();
    el.addEventListener("wheel", stop, { passive: false });
    return () => el.removeEventListener("wheel", stop);
  }, []);

  // scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // focus input when opened
  useEffect(() => {
    if (!isMinimized) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isMinimized]);

  // ── Serialize current scenario for the test endpoint ──
  const scenarioPayload = useMemo(() => {
    const { byId = {}, allIds = [], connections = [] } = panelsState || {};
    const safeById = {};
    for (const k of Object.keys(byId)) {
      const p = byId[k] || {};
      safeById[String(k)] = {
        ...p,
        id: String(p.id ?? k),
        x: Number(p.x) || 0,
        y: Number(p.y) || 0,
        data: p?.data ?? {},
      };
    }
    const safeConnections = Array.isArray(connections)
      ? connections
          .map((c) => {
            if (!c?.from || !c?.to) return null;
            return {
              ...c,
              from: { ...c.from, panelId: String(c.from.panelId) },
              to: { ...c.to, panelId: String(c.to.panelId) },
              type: c.type ?? null,
            };
          })
          .filter(Boolean)
      : [];
    return { byId: safeById, allIds: allIds.map(String), connections: safeConnections };
  }, [panelsState]);

  // ── Send test message to backend ──
  const sendMessage = useCallback(
    async (text, callbackData = null) => {
      if (!text?.trim() && callbackData === null) return;

      const userMsg = {
        id: Date.now(),
        role: "user",
        text: callbackData ? `[Кнопка: ${callbackData}]` : text,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setLoading(true);

      try {
        const fakeUpdate = buildFakeUpdate(
          callbackData ? null : text,
          callbackData
        );

        const res = await fetch(`${API}/api/bot/test`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scenario: scenarioPayload,
            update: fakeUpdate,
            chatId: chatIdRef.current,
            botId: botId || null,
          }),
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody?.error || `Ошибка сервера (${res.status})`);
        }

        const data = await res.json();
        const responses = data.responses || [];

        // FIX: if no responses, just stay silent — don't show placeholder
        if (responses.length > 0) {
          const botMessages = responses.map((r, i) => {
            const { inline: inlineButtons, reply: replyKb } = extractButtons(r.reply_markup);
            const attachments = extractAttachments(r);

            // Update reply keyboard state from the latest bot response
            if (replyKb !== undefined) {
              // replyKb is null when remove_keyboard, or an array of rows
              setReplyKeyboard(replyKb);
            }

            return {
              id: Date.now() + i + 1,
              role: "bot",
              text: r.text || r.caption || "",
              timestamp: Date.now(),
              inlineButtons,
              attachments,
            };
          });
          setMessages((prev) => [...prev, ...botMessages]);
        }
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: "bot",
            text: err?.message || "Ошибка тестирования",
            timestamp: Date.now(),
            type: "error",
          },
        ]);
      } finally {
        setLoading(false);
        setTimeout(() => inputRef.current?.focus(), 0);
      }
    },
    [scenarioPayload, botId]
  );

  const handleCallbackClick = useCallback(
    (callbackData, messageText) => {
      sendMessage(messageText, callbackData);
    },
    [sendMessage]
  );

  // Reply keyboard button sends a regular text message (not callback)
  const handleReplyKeyboardClick = useCallback(
    (buttonText) => {
      sendMessage(buttonText);
    },
    [sendMessage]
  );

  const handleSubmit = useCallback(
    (e) => {
      e?.preventDefault();
      if (!input.trim() || loading) return;
      sendMessage(input.trim());
    },
    [input, loading, sendMessage]
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit]
  );

  const clearChat = useCallback(() => {
    setMessages([]);
    setReplyKeyboard(null);
    updateIdCounter = 100;
  }, []);

  // ── Drag logic ──
  const onDragStart = useCallback((e) => {
    if (e.target.closest("button, input, textarea, .tc-messages")) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
    e.preventDefault();
  }, [position]);

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e) => {
      if (!dragStartRef.current) return;
      setPosition({
        x: e.clientX - dragStartRef.current.x,
        y: e.clientY - dragStartRef.current.y,
      });
    };
    const onUp = () => setIsDragging(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [isDragging]);

  return (
    <div
      ref={panelRef}
      className={`test-chat ${isMinimized ? "test-chat--minimized" : ""} ${isDragging ? "test-chat--dragging" : ""}`}
      style={{
        transform: `translate(${position.x}px, ${position.y}px)`,
      }}
    >
      {/* ── Header ── */}
      <div
        className="tc-header"
        onMouseDown={onDragStart}
      >
        <div className="tc-header__info">
          <div className="tc-header__avatar">
            <IconBot />
          </div>
          <div className="tc-header__text">
            <span className="tc-header__name">Тест сценария</span>
            <span className="tc-header__status">
              {loading ? "печатает..." : "онлайн"}
            </span>
          </div>
        </div>
        <div className="tc-header__actions">
          <button
            className="tc-header__btn"
            onClick={clearChat}
            title="Очистить чат"
          >
            <IconTrash />
          </button>
          <button
            className="tc-header__btn"
            onClick={() => {
              clearChat();
              updateIdCounter = 100;
            }}
            title="Перезапуск"
          >
            <IconRestart />
          </button>
          <button
            className="tc-header__btn"
            onClick={() => setIsMinimized((v) => !v)}
            title={isMinimized ? "Развернуть" : "Свернуть"}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {isMinimized ? <polyline points="17 11 12 6 7 11" /> : <polyline points="7 13 12 18 17 13" />}
            </svg>
          </button>
          <button className="tc-header__btn tc-header__btn--close" onClick={onClose} title="Закрыть">
            <IconClose />
          </button>
        </div>
      </div>

      {/* ── Messages ── */}
      {!isMinimized && (
        <>
          <div className="tc-messages">
            {messages.length === 0 && (
              <div className="tc-messages__empty">
                <div className="tc-messages__empty-icon">
                  <IconBot />
                </div>
                <p>Отправьте сообщение, чтобы протестировать сценарий</p>
                <p className="tc-messages__empty-hint">
                  Попробуйте <code>/start</code> или введите текст
                </p>
              </div>
            )}
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                msg={msg}
                onCallbackClick={handleCallbackClick}
              />
            ))}
            {loading && (
              <div className="tc-message tc-message--bot">
                <div className="tc-message__avatar">
                  <IconBot />
                </div>
                <div className="tc-message__bubble tc-message__typing">
                  <span /><span /><span />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* ── Reply keyboard (Telegram-style, above input) ── */}
          {replyKeyboard && replyKeyboard.length > 0 && (
            <div className="tc-reply-keyboard">
              {replyKeyboard.map((row, ri) => (
                <div key={ri} className="tc-reply-keyboard__row">
                  {(Array.isArray(row) ? row : [row]).map((btn, bi) => {
                    const btnText = typeof btn === "string" ? btn : btn?.text || "";
                    return (
                      <button
                        key={bi}
                        className="tc-reply-keyboard__btn"
                        onClick={() => handleReplyKeyboardClick(btnText)}
                        disabled={loading}
                      >
                        {btnText}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          {/* ── Input ── */}
          <div className="tc-input-area">
            <input
              ref={inputRef}
              className="tc-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Введите сообщение..."
            />
            <button
              className="tc-send-btn"
              onClick={handleSubmit}
              disabled={!input.trim() || loading}
            >
              <IconSend />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ── Helpers ── */

/**
 * Separate inline keyboard from reply keyboard.
 * Returns { inline: rows[] | null, reply: rows[] | null | undefined }
 * reply=undefined means "no change to current keyboard"
 * reply=null means "remove keyboard" (remove_keyboard)
 */
function extractButtons(replyMarkup) {
  if (!replyMarkup) return { inline: null, reply: undefined };

  // Explicit remove_keyboard
  if (replyMarkup.remove_keyboard) {
    return { inline: null, reply: null };
  }

  // Inline keyboard
  if (Array.isArray(replyMarkup.inline_keyboard) && replyMarkup.inline_keyboard.length > 0) {
    return { inline: replyMarkup.inline_keyboard, reply: undefined };
  }

  // Reply keyboard
  if (Array.isArray(replyMarkup.keyboard) && replyMarkup.keyboard.length > 0) {
    return { inline: null, reply: replyMarkup.keyboard };
  }

  return { inline: null, reply: undefined };
}

function extractAttachments(response) {
  const atts = [];
  if (response.photo) atts.push({ type: "photo", url: response.photo });
  if (response.document) atts.push({ type: "document", name: response.document_name || "file" });
  if (response.media && Array.isArray(response.media)) {
    for (const m of response.media) {
      atts.push({ type: m.type || "document", url: m.media });
    }
  }
  return atts.length > 0 ? atts : null;
}