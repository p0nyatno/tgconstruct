import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDispatch, useSelector } from "react-redux";
import { updatePanelData } from "../slices/panelsSlice";
import "../styles/tgButtonBuilder.scss";

const MAX_PER_ROW = 8;
const MAX_CB_BYTES = 64;

// FIX: Stable empty array — avoids creating new [] on every selector call
const EMPTY_ROWS = [];

// ─── Subscription logic ───
const SUB_TIERS = ['free', 'pro', 'enterprise'];

function normalizeSubscription(sub = '') {
  return String(sub || '').split('-')[0] || 'free';
}
function tierRank(sub = '') {
  const n = normalizeSubscription(sub);
  const idx = SUB_TIERS.indexOf(n);
  return idx === -1 ? 0 : idx;
}

function byteLen(s) {
  return new TextEncoder().encode(s || "").length;
}

/** Determine inline button mode: 'url' if has url field, otherwise 'callback' */
function btnMode(btn) {
  if (btn?.url != null) return 'url';
  return 'callback';
}

/* ── Floating edit popup (rendered via portal) ── */
function BtnEditPopup({ btn, isInline, ri, ci, anchorRect, onUpdate, onRemove, onClose }) {
  const menuRef = useRef(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const [visible, setVisible] = useState(false);

  const mode = btnMode(btn);

  // Position the popup near the anchor button tile
  useEffect(() => {
    if (!anchorRect) return;

    const id = requestAnimationFrame(() => {
      const el = menuRef.current;
      if (!el) { setVisible(true); return; }

      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let left = anchorRect.left;
      let top = anchorRect.bottom + 4;

      if (left + rect.width > vw - 8) {
        left = Math.max(8, vw - rect.width - 8);
      }
      if (top + rect.height > vh - 8) {
        top = Math.max(8, anchorRect.top - rect.height - 4);
      }

      setPos({ left, top });
      setVisible(true);
    });

    return () => cancelAnimationFrame(id);
  }, [anchorRect]);


  useEffect(() => {
    const onPointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => window.removeEventListener("pointerdown", onPointerDown, true);
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const cbOver = isInline && mode === 'callback' && byteLen(btn.callback_data) > MAX_CB_BYTES;

  // Switch between callback and url modes
  const handleModeSwitch = (newMode) => {
    if (newMode === mode) return;
    if (newMode === 'url') {
      onUpdate(ri, ci, '__switch_to_url', true);
    } else {
      onUpdate(ri, ci, '__switch_to_callback', true);
    }
  };

  return createPortal(
    <div
      ref={menuRef}
      className="tgbb-popup"
      style={{
        left: pos.left,
        top: pos.top,
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? "auto" : "none",
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="tgbb-popup__section-label">Кнопка</div>

      <div className="tgbb-popup__field">
        <label className="tgbb-popup__label">Текст</label>
        <input
          className="tgbb-popup__input"
          type="text"
          value={btn.text}
          placeholder="Текст кнопки"
          autoFocus
          onChange={(e) => onUpdate(ri, ci, "text", e.target.value)}
        />
      </div>

      {isInline && (
        <>
          {/* Mode toggle: Callback / URL */}
          <div className="tgbb-popup__field">
            <label className="tgbb-popup__label">Тип</label>
            <div className="tgbb-popup__mode-toggle">
              <button
                type="button"
                className={`tgbb-popup__mode-btn ${mode === 'callback' ? 'tgbb-popup__mode-btn--active' : ''}`}
                onClick={() => handleModeSwitch('callback')}
              >
                Callback
              </button>
              <button
                type="button"
                className={`tgbb-popup__mode-btn ${mode === 'url' ? 'tgbb-popup__mode-btn--active' : ''}`}
                onClick={() => handleModeSwitch('url')}
              >
                URL
              </button>
            </div>
          </div>

          {mode === 'callback' && (
            <div className="tgbb-popup__field">
              <label className="tgbb-popup__label">
                Callback
                {btn.callback_data && (
                  <span className={`tgbb-popup__bytes ${cbOver ? "tgbb-popup__bytes--err" : ""}`}>
                    {byteLen(btn.callback_data)}/{MAX_CB_BYTES}
                  </span>
                )}
              </label>
              <input
                className={`tgbb-popup__input tgbb-popup__input--mono ${cbOver ? "tgbb-popup__input--err" : ""}`}
                type="text"
                value={btn.callback_data || ""}
                placeholder="callback_data"
                onChange={(e) => onUpdate(ri, ci, "callback_data", e.target.value)}
              />
            </div>
          )}

          {mode === 'url' && (
            <div className="tgbb-popup__field">
              <label className="tgbb-popup__label">
                Ссылка
                {btn.url && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                    style={{ opacity: 0.4, marginLeft: 2 }}
                  >
                    <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                )}
              </label>
              <input
                className="tgbb-popup__input tgbb-popup__input--mono"
                type="text"
                value={btn.url || ""}
                placeholder="https://example.com"
                onChange={(e) => onUpdate(ri, ci, "url", e.target.value)}
              />
              <span className="tgbb-popup__hint">Telegram откроет ссылку при нажатии</span>
            </div>
          )}
        </>
      )}

      <div className="tgbb-popup__divider" />

      <button
        type="button"
        className="tgbb-popup__btn tgbb-popup__btn--done"
        onClick={onClose}
      >
        Готово
      </button>
      <button
        type="button"
        className="tgbb-popup__btn tgbb-popup__btn--danger"
        onClick={() => { onRemove(ri, ci); onClose(); }}
      >
        Удалить
      </button>
    </div>,
    document.body
  );
}

/* ── Locked overlay for insufficient subscription ── */
function LockedOverlay({ requiredTier }) {
  return (
    <div className="tgbb tgbb--locked" onMouseDown={(e) => e.stopPropagation()}>
      <div className="tgbb__locked-content">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
          style={{ opacity: 0.5 }}
        >
          <path d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zM7 11V7a5 5 0 0110 0v4" />
        </svg>
        <div className="tgbb__locked-text">
          <span className="tgbb__locked-title">Клавиатура</span>
          <span className="tgbb__locked-desc">
            Доступно с подписки <strong>{requiredTier === 'enterprise' ? 'Enterprise' : 'Pro'}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}

export default function TgButtonBuilder({ panelId, field = "buttons", subscription }) {
  const { user } = "";
  const dispatch = useDispatch();
  const [editingBtn, setEditingBtn] = useState(null); // "ri-ci"
  const [anchorRect, setAnchorRect] = useState(null);

  // ─── Subscription check ───
  const currentSubscription = subscription || user?.subscription || localStorage.getItem('user_subscription') || 'free';
  const isAllowed = true;

  const rows = useSelector(
    (s) => s.panels.byId[panelId]?.data?.[field] ?? EMPTY_ROWS
  );
  const kbType = useSelector(
    (s) => s.panels.byId[panelId]?.data?.buttons_type ?? "inline"
  );

  const isInline = kbType === "inline";

  const safeRows = useMemo(() => {
    if (!Array.isArray(rows)) return EMPTY_ROWS;
    return rows.map((r) => (Array.isArray(r) ? r : []));
  }, [rows]);

  const totalBtns = useMemo(
    () => safeRows.reduce((s, r) => s + r.length, 0),
    [safeRows]
  );

  const save = useCallback(
    (newRows) => {
      const cleaned = newRows.filter((r) => r.length > 0);
      dispatch(updatePanelData({ id: panelId, field, value: cleaned }));
    },
    [dispatch, panelId, field]
  );

  const setType = useCallback(
    (type) => {
      dispatch(updatePanelData({ id: panelId, field: "buttons_type", value: type }));
    },
    [dispatch, panelId]
  );

  const addFirst = useCallback(() => {
    const btn = isInline
      ? { text: "Кнопка", callback_data: "btn_1" }
      : { text: "Кнопка" };
    save([[btn]]);
  }, [save, isInline]);

  const addRight = useCallback(
    (ri, afterCi) => {
      if ((safeRows[ri]?.length ?? 0) >= MAX_PER_ROW) return;
      const nr = safeRows.map((r) => [...r]);
      const btn = isInline
        ? { text: "Кнопка", callback_data: `btn_${totalBtns + 1}` }
        : { text: "Кнопка" };
      nr[ri].splice(afterCi + 1, 0, btn);
      save(nr);
    },
    [safeRows, save, totalBtns, isInline]
  );

  const addBelow = useCallback(
    (afterRi) => {
      const nr = safeRows.map((r) => [...r]);
      const btn = isInline
        ? { text: "Кнопка", callback_data: `btn_${totalBtns + 1}` }
        : { text: "Кнопка" };
      nr.splice(afterRi + 1, 0, [btn]);
      save(nr);
    },
    [safeRows, save, totalBtns, isInline]
  );

  const removeBtn = useCallback(
    (ri, ci) => {
      const nr = safeRows.map((r) => [...r]);
      nr[ri].splice(ci, 1);
      save(nr);
      if (editingBtn === `${ri}-${ci}`) setEditingBtn(null);
    },
    [safeRows, save, editingBtn]
  );

  const updateBtn = useCallback(
    (ri, ci, key, val) => {
      const nr = safeRows.map((r) => r.map((b) => ({ ...b })));
      if (!nr[ri]?.[ci]) return;

      // Handle mode switches
      if (key === '__switch_to_url') {
        delete nr[ri][ci].callback_data;
        if (nr[ri][ci].url == null) nr[ri][ci].url = '';
        save(nr);
        return;
      }
      if (key === '__switch_to_callback') {
        delete nr[ri][ci].url;
        if (!nr[ri][ci].callback_data) nr[ri][ci].callback_data = nr[ri][ci].text || `btn_${totalBtns}`;
        save(nr);
        return;
      }

      if (key === "callback_data" && byteLen(val) > MAX_CB_BYTES) return;
      nr[ri][ci][key] = val;
      save(nr);
    },
    [safeRows, save, totalBtns]
  );

  // Open floating edit popup on tile click
  const openEdit = useCallback((ri, ci, e) => {
    const tileEl = e.currentTarget;
    const rect = tileEl.getBoundingClientRect();
    setAnchorRect(rect);
    setEditingBtn(`${ri}-${ci}`);
  }, []);

  const closeEdit = useCallback(() => {
    setEditingBtn(null);
    setAnchorRect(null);
  }, []);

  // ─── Gate: show locked overlay if not Pro+ ───
  if (!isAllowed) {
    return <LockedOverlay requiredTier="pro" />;
  }

  const isEmpty = safeRows.length === 0;

  // Resolve editing button data
  let editingRi = null, editingCi = null, editingBtnData = null;
  if (editingBtn) {
    const parts = editingBtn.split("-");
    editingRi = parseInt(parts[0], 10);
    editingCi = parseInt(parts[1], 10);
    editingBtnData = safeRows[editingRi]?.[editingCi] ?? null;
  }

  return (
    <div className="tgbb" onMouseDown={(e) => e.stopPropagation()}>
      {/* Header with type toggle */}
      <div className="tgbb__head">
        <span className="tgbb__title">Клавиатура</span>
        {totalBtns > 0 && <span className="tgbb__badge">{totalBtns}</span>}
        <div className="tgbb__toggle">
          <button
            type="button"
            className={`tgbb__toggle-btn ${isInline ? "tgbb__toggle-btn--active" : ""}`}
            onClick={() => setType("inline")}
          >
            Inline
          </button>
          <button
            type="button"
            className={`tgbb__toggle-btn ${!isInline ? "tgbb__toggle-btn--active" : ""}`}
            onClick={() => setType("reply")}
          >
            Reply
          </button>
        </div>
      </div>

      {/* Empty state */}
      {isEmpty && (
        <button type="button" className="tgbb__add-first" onClick={addFirst}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Добавить кнопку
        </button>
      )}

      {/* Grid */}
      {!isEmpty && (
        <div className={`tgbb__grid ${!isInline ? "tgbb__grid--reply" : ""}`}>
          {safeRows.map((row, ri) => (
            <div key={ri} className="tgbb__row-wrap">
              <div className="tgbb__row">
                {row.map((btn, ci) => {
                  const isEditing = editingBtn === `${ri}-${ci}`;
                  const canRight = row.length < MAX_PER_ROW;
                  const isUrlBtn = isInline && btnMode(btn) === 'url';

                  return (
                    <div key={ci} className="tgbb__cell">
                      <div className={`tgbb__tile ${isEditing ? "tgbb__tile--editing" : ""}`}>
                        <div
                          className={`tgbb__face ${!isInline ? "tgbb__face--reply" : ""} ${isUrlBtn ? "tgbb__face--url" : ""}`}
                          onClick={(e) => openEdit(ri, ci, e)}
                        >
                          {/* URL indicator icon */}
                          {isUrlBtn && (
                            <svg className="tgbb__face-url-icon" width="11" height="11" viewBox="0 0 24 24"
                              fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                            >
                              <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
                              <polyline points="15 3 21 3 21 9" />
                              <line x1="10" y1="14" x2="21" y2="3" />
                            </svg>
                          )}
                          <span className="tgbb__face-text">{btn.text || "…"}</span>
                          <button
                            type="button"
                            className="tgbb__face-x"
                            onClick={(e) => { e.stopPropagation(); removeBtn(ri, ci); }}
                            title="Удалить"
                          >
                            ×
                          </button>
                        </div>
                      </div>

                      {/* "+" right */}
                      {canRight && (
                        <button type="button" className="tgbb__plus tgbb__plus--right" onClick={() => addRight(ri, ci)}>+</button>
                      )}
                    </div>
                  );
                })}
              </div>
              {/* "+" below */}
              <button type="button" className="tgbb__plus tgbb__plus--below" onClick={() => addBelow(ri)}>+</button>
            </div>
          ))}
        </div>
      )}

      {/* Floating edit popup (portal) */}
      {editingBtnData && anchorRect && (
        <BtnEditPopup
          btn={editingBtnData}
          isInline={isInline}
          ri={editingRi}
          ci={editingCi}
          anchorRect={anchorRect}
          onUpdate={updateBtn}
          onRemove={removeBtn}
          onClose={closeEdit}
        />
      )}
    </div>
  );
}

TgButtonBuilder.displayName = "TgButtonBuilder";