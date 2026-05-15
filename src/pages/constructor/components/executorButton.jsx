// src/pages/constructor/executorButton.jsx
import React, { useMemo, useState, useCallback } from "react";
import { useSelector, useStore } from "react-redux";
import "../styles/executorButton.scss";

export default function ExecutorButton({ panels = null }) {
  const panelsState = useSelector((state) => state.panels || { byId: {}, allIds: [], connections: [] });
  const { byId = {}, allIds = [], connections = [] } = panelsState;

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  const store = useStore();

  const currentBotIdFromStore = useSelector((state) => state.bots?.currentBotId ?? null);

  const fallbackBotFromLocal = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("currentBot") || "null");
    } catch {
      return null;
    }
  }, []);

  const currentBotId = currentBotIdFromStore ?? (fallbackBotFromLocal?.id ?? null);

  // scenarioToSend kept for preview/export, but real save uses store.flushSave(..., 'scenario')
  const scenarioToSend = useMemo(() => {
    const safeById = {};
    for (const k of Object.keys(byId || {})) {
      const p = byId[k] || {};
      safeById[String(k)] = {
        ...p,
        id: String(p.id ?? k),
        x: Number.isFinite(Number(p.x)) ? Number(p.x) : (p.x ?? 0),
        y: Number.isFinite(Number(p.y)) ? Number(p.y) : (p.y ?? 0),
        data: p?.data ?? {}
      };
    }

    const safeAllIds = Array.isArray(allIds) && allIds.length > 0
      ? allIds.map(String)
      : Object.keys(safeById);

    const safeConnections = Array.isArray(connections)
      ? connections.map(c => {
          if (!c || !c.from || !c.to) return null;
          return {
            ...c,
            from: { ...c.from, panelId: String(c.from.panelId), portId: c.from.portId },
            to: { ...c.to, panelId: String(c.to.panelId), portId: c.to.portId },
            type: c.type ?? (c.from?.portType ?? c.to?.portType ?? null)
          };
        }).filter(Boolean)
      : [];

    return { byId: safeById, allIds: safeAllIds, connections: safeConnections };
  }, [byId, allIds, connections]);

  const exportScenario = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      if (!currentBotId) {
        throw new Error("Бот не выбран — выберите бота в списке слева.");
      }

      if (!store || typeof store.flushSave !== "function") {
        throw new Error("Save API unavailable (store.flushSave missing).");
      }

      // IMPORTANT: save scenario only (mode = 'scenario')
      await store.flushSave(currentBotId, 'scenario');

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error("Ошибка отправки сценария:", err);
      setError(err?.message ?? "Неизвестная ошибка");
      setTimeout(() => setError(null), 5000);
    } finally {
      setLoading(false);
    }
  }, [currentBotId, store]);

  const hasBot = !!currentBotId;

  // subtitle: show scenario unsaved state when possible
  let subtitle = "Выберите бота";
  let isSaved = false;
  try {
    if (hasBot && store && typeof store.hasUnsavedScenario === 'function') {
      // hasUnsavedScenario -> true means there ARE unsaved changes
      isSaved = !store.hasUnsavedScenario();
      subtitle = isSaved ? "Сохранено" : "Изменения не сохранены";
    } else if (hasBot) {
      subtitle = "Сохранить сценарий";
      isSaved = false;
    }
  } catch (e) {
    subtitle = "Сохранить сценарий";
    isSaved = false;
  }

  return (
    <div className="executor-wrap">
      <button
        onClick={exportScenario}
        disabled={loading || !hasBot}
        className={`executor-button ${success ? "success" : ""} ${error ? "error" : ""} ${isSaved ? "saved" : ""}`}
        title={hasBot ? "Сохранить сценарий (отправить на сервер)" : "Сначала выберите бота"}
      >
        <div className="executor-button__icon">
          {loading ? (
            <svg className="spinner" viewBox="0 0 50 50" width="24" height="24">
              <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="80" strokeLinecap="round" />
            </svg>
          ) : success ? (
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>

        <div className="executor-button__text">
          <span className="executor-button__main">
            {loading ? "Сохранение..." : success ? "Успешно!" : "Сохранить сценарий"}
          </span>
          <span className="executor-button__sub">
            {hasBot ? subtitle : "Выберите бота"}
          </span>
        </div>
      </button>

      {error && (
        <div className="executor-error">
          {error}
        </div>
      )}
    </div>
  );
}
