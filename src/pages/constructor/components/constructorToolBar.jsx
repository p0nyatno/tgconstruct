// FILE: src/pages/constructor/constructorToolbar.jsx
// Toolbar with: undo, redo, zoom-in, zoom-out, save scenario, test scenario, deploy to bot.

import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { useDispatch, useSelector, useStore } from "react-redux";
import { undo as historyUndo, redo as historyRedo } from "../slices/historySlice";
import TestChat from "./testChat";
import "../styles/constructorToolbar.scss";

/* ── Icons (inline SVGs for zero deps) ── */
const IconUndo = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 14L4 9l5-5" /><path d="M20 20v-7a4 4 0 0 0-4-4H4" />
  </svg>
);
const IconRedo = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 14l5-5-5-5" /><path d="M4 20v-7a4 4 0 0 1 4-4h12" />
  </svg>
);
const IconZoomIn = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" />
  </svg>
);
const IconZoomOut = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </svg>
);
const IconSave = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
    <polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" />
  </svg>
);
const IconTest = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);
const IconDeploy = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 2L11 13" /><path d="M22 2L15 22L11 13L2 9L22 2Z" />
  </svg>
);
const IconCheck = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6L9 17l-5-5" />
  </svg>
);
const IconSpinner = () => (
  <svg className="toolbar-spinner" viewBox="0 0 50 50" width="18" height="18">
    <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="80" strokeLinecap="round" />
  </svg>
);

export default function ConstructorToolbar({
  panels = null,
  onZoomIn,
  onZoomOut,
  currentScale = 1,
}) {
  const dispatch = useDispatch();
  const store = useStore();

  const currentBotIdFromStore = useSelector((s) => s.bots?.currentBotId ?? null);
  const panelsState = useSelector((s) => s.panels || { byId: {}, allIds: [], connections: [] });

  const fallbackBotFromLocal = useMemo(() => {
    try { return JSON.parse(localStorage.getItem("currentBot") || "null"); } catch { return null; }
  }, []);
  const currentBotId = currentBotIdFromStore ?? (fallbackBotFromLocal?.id ?? null);
  const hasBot = !!currentBotId;

  // ── Save scenario state ──
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // ── Deploy state ──
  const [deployLoading, setDeployLoading] = useState(false);
  const [deploySuccess, setDeploySuccess] = useState(false);
  const [deployError, setDeployError] = useState(null);

  // ── Test chat ──
  const [testChatOpen, setTestChatOpen] = useState(false);

  // ── Tooltip state ──
  const [tooltip, setTooltip] = useState(null);
  const tooltipTimeout = useRef(null);

  const showTooltip = useCallback((text, e) => {
    if (tooltipTimeout.current) clearTimeout(tooltipTimeout.current);
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({ text, x: rect.left + rect.width / 2, y: rect.top - 8 });
  }, []);

  const hideTooltip = useCallback(() => {
    if (tooltipTimeout.current) clearTimeout(tooltipTimeout.current);
    tooltipTimeout.current = setTimeout(() => setTooltip(null), 100);
  }, []);

  // ── Unsaved indicator ──
  let isSaved = false;
  try {
    if (hasBot && store && typeof store.hasUnsavedScenario === "function") {
      isSaved = !store.hasUnsavedScenario();
    }
  } catch { isSaved = false; }

  // ── Save scenario (without deploying) ──
  const handleSaveScenario = useCallback(async () => {
    if (!hasBot || saveLoading) return;
    setSaveLoading(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      if (!store || typeof store.flushSave !== "function") {
        throw new Error("Save API unavailable");
      }
      await store.flushSave(currentBotId, "scenario");
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      setSaveError(err?.message ?? "Ошибка сохранения");
      setTimeout(() => setSaveError(null), 4000);
    } finally {
      setSaveLoading(false);
    }
  }, [hasBot, saveLoading, store, currentBotId]);

  // ── Deploy scenario to bot (save + restart) ──
  const handleDeploy = useCallback(async () => {
    if (!hasBot || deployLoading) return;
    setDeployLoading(true);
    setDeployError(null);
    setDeploySuccess(false);
    try {
      if (!store || typeof store.flushSave !== "function") {
        throw new Error("Save API unavailable");
      }
      // Save scenario first
      await store.flushSave(currentBotId, "scenario");

      // Then restart the bot with updated scenario
      const API = import.meta.env.VITE_API_URL ?? '';
      const res = await fetch(`${API}/api/bot/start`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || `Deploy failed (${res.status})`);
      }

      setDeploySuccess(true);
      setTimeout(() => setDeploySuccess(false), 3000);
    } catch (err) {
      setDeployError(err?.message ?? "Ошибка деплоя");
      setTimeout(() => setDeployError(null), 5000);
    } finally {
      setDeployLoading(false);
    }
  }, [hasBot, deployLoading, store, currentBotId]);

  const zoomPercent = Math.round(currentScale * 100);

  return (
    <>
      <div className="constructor-toolbar">
        {/* ── History group ── */}
        <div className="toolbar-group">
          <button
            className="toolbar-btn"
            onClick={() => dispatch(historyUndo())}
            onMouseEnter={(e) => showTooltip("Отменить (Ctrl+Z)", e)}
            onMouseLeave={hideTooltip}
            aria-label="Undo"
          >
            <IconUndo />
          </button>
          <button
            className="toolbar-btn"
            onClick={() => dispatch(historyRedo())}
            onMouseEnter={(e) => showTooltip("Повторить (Ctrl+Y)", e)}
            onMouseLeave={hideTooltip}
            aria-label="Redo"
          >
            <IconRedo />
          </button>
        </div>

        <div className="toolbar-divider" />

        {/* ── Zoom group ── */}
        <div className="toolbar-group">
          <button
            className="toolbar-btn"
            onClick={onZoomOut}
            onMouseEnter={(e) => showTooltip("Уменьшить", e)}
            onMouseLeave={hideTooltip}
            aria-label="Zoom out"
          >
            <IconZoomOut />
          </button>
          <span className="toolbar-zoom-label">{zoomPercent}%</span>
          <button
            className="toolbar-btn"
            onClick={onZoomIn}
            onMouseEnter={(e) => showTooltip("Увеличить", e)}
            onMouseLeave={hideTooltip}
            aria-label="Zoom in"
          >
            <IconZoomIn />
          </button>
        </div>

        <div className="toolbar-divider" />

        {/* ── Actions group ── */}
        <div className="toolbar-group">

          <button
            className={`toolbar-btn toolbar-btn--test ${testChatOpen ? "toolbar-btn--active" : ""}`}
            onClick={() => setTestChatOpen((v) => !v)}
            onMouseEnter={(e) => showTooltip("Тест сценария", e)}
            onMouseLeave={hideTooltip}
            aria-label="Test scenario"
          >
            <IconTest />
          </button>

          <button
            className={`toolbar-btn toolbar-btn--deploy ${deploySuccess ? "toolbar-btn--success" : ""} ${deployError ? "toolbar-btn--error" : ""}`}
            onClick={handleDeploy}
            disabled={deployLoading || !hasBot}
            onMouseEnter={(e) => showTooltip(hasBot ? "Загрузить в бота" : "Выберите бота", e)}
            onMouseLeave={hideTooltip}
            aria-label="Deploy to bot"
          >
            {deployLoading ? <IconSpinner /> : deploySuccess ? <IconCheck /> : <IconDeploy />}
          </button>
        </div>

        {/* ── Tooltip ── */}
        {tooltip && (
          <div
            className="toolbar-tooltip"
            style={{ left: tooltip.x, top: tooltip.y }}
          >
            {tooltip.text}
          </div>
        )}

        {/* ── Error banners ── */}
        {(saveError || deployError) && (
          <div className="toolbar-error-banner">
            {saveError || deployError}
          </div>
        )}
      </div>

      {/* ── Test Chat Panel ── */}
      {testChatOpen && (
        <TestChat
          panelsState={panelsState}
          botId={currentBotId}
          onClose={() => setTestChatOpen(false)}
        />
      )}
    </>
  );
}