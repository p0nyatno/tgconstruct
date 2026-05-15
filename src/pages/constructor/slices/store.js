import { configureStore, combineReducers } from '@reduxjs/toolkit'
import panelsReducer, { loadState as loadPanelsState } from './panelsSlice'
import botsReducer, { setBots, setCurrentBotId } from './botsSlice'
import cameraReducer, { loadCameraState } from './cameraSlice'
import historyReducer, { undo as historyUndo, redo as historyRedo, clear as historyClear } from "./historySlice";
import historyMiddleware from "./historyMiddleware";

const rootReducer = combineReducers({
  panels: panelsReducer,
  bots: botsReducer,
  camera: cameraReducer,
  history: historyReducer
})

// ── Empty panels state (reused reference to avoid unnecessary renders) ──
const EMPTY_PANELS = Object.freeze({ byId: {}, allIds: [], connections: [] });
const DEMO_MODE = true;
// Простая debounce-функция: сохраняет последние вызовы, вызывает fn через wait(ms).
function debounce(fn, wait = 800) {
  let timer = null;
  let lastArgs = null;
  let running = null; // Promise текущего выполнения

  return {
    schedule(...args) {
      lastArgs = args;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        running = Promise.resolve().then(() => fn(...lastArgs)).finally(() => { running = null; });
      }, wait);
    },
    // flush возвращает промис который резолвится когда fn выполнится
    async flush() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
        running = Promise.resolve().then(() => fn(...(lastArgs || []))).finally(() => { running = null; });
      }
      if (running) {
        try { await running } catch (e) { /* swallow: fn handles its errors */ }
      }
    }
  }
}

const API = import.meta.env.VITE_API_URL ?? '';
const AUTO_SAVE = (import.meta && import.meta.env && import.meta.env.VITE_AUTO_SAVE === 'true') || false;

function hasPanels(serialized) {
  if (!serialized || typeof serialized !== 'object') return false;
  if (serialized.byId && typeof serialized.byId === 'object' && Object.keys(serialized.byId).length > 0) return true;
  if (Array.isArray(serialized.allIds) && serialized.allIds.length > 0) return true;
  if (Array.isArray(serialized.connections) && serialized.connections.length > 0) return true;
  return false;
}

// Нормализатор сценария/панелей для сохранения
function serializeScenarioForSave(panelsState) {
  const byId = {}
  for (const [k, v] of Object.entries(panelsState.byId || {})) {
    byId[String(k)] = {
      ...v,
      id: String(v.id ?? k),
      x: Number.isFinite(Number(v.x)) ? Number(v.x) : (v.x ?? 0),
      y: Number.isFinite(Number(v.y)) ? Number(v.y) : (v.y ?? 0),
      data: v?.data ?? {}
    }
  }
  const allIds = Array.isArray(panelsState.allIds) ? panelsState.allIds.map(String) : Object.keys(byId)
  const connections = Array.isArray(panelsState.connections) ? panelsState.connections.map(c => {
    if (!c || !c.from || !c.to) return null
    return {
      ...c,
      from: { ...c.from, panelId: String(c.from.panelId), portId: c.from.portId },
      to: { ...c.to, panelId: String(c.to.panelId), portId: c.to.portId },
      type: c.type ?? (c.from?.portType ?? c.to?.portType ?? null)
    }
  }).filter(Boolean) : []

  return { byId, allIds, connections }
}

// stable stringify — простая детерминированная сериализация
function stableStringify(obj) {
  if (obj == null) return JSON.stringify(obj)
  if (typeof obj !== 'object') return JSON.stringify(obj)
  if (Array.isArray(obj)) return '[' + obj.map(stableStringify).join(',') + ']'
  const keys = Object.keys(obj).sort()
  return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(obj[k])).join(',') + '}'
}

export async function configureAppStore() {
  const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(historyMiddleware())
  })

  // persist last selected bot id locally
  store.subscribe(() => {
    try {
      const cur = store.getState().bots.currentBotId
      if (cur) localStorage.setItem('lastBotId', String(cur))
    } catch (e) {}
  })

  // helper для безопасного чтения текста ответа (в логах)
  async function safeText(res) {
    try { return await res.text(); } catch { return '<unreadable>'; }
  }

  // ── FIX: Helper to clear workspace (panels + history + camera) ──
  function clearWorkspace() {
    store.dispatch(loadPanelsState(EMPTY_PANELS));
    store.dispatch(historyClear());
    store.dispatch(loadCameraState({ x: 0, y: 0, scale: 1 }));
  }

  // helper: load bots list + set currentBotId if none
  async function loadBotsList() {
	if (DEMO_MODE) {
		store.dispatch(setBots([{ id: 'demo', name: 'Demo' }]));
		store.dispatch(setCurrentBotId('demo'));
		return 'demo';
	}
    try {
      const resBots = await fetch(`${API}/api/bots`, { credentials: 'include' })
      console.debug('[loadBotsList] status', resBots.status);

      if (!resBots.ok) {
        const text = await (resBots.text().catch(() => '<no-body>'))
        console.warn('[loadBotsList] not ok', resBots.status, text)
        store.dispatch(setBots([]))
        return null
      }

      const json = await resBots.json()
      console.debug('[loadBotsList] body', json)

      const bots = json.bots || []
      store.dispatch(setBots(bots))

      // try to restore last selected bot from localStorage
      const saved = localStorage.getItem('lastBotId')
      if (saved && bots.some(b => String(b.id) === String(saved))) {
        store.dispatch(setCurrentBotId(saved))
        return saved
      }

      // if no saved and exactly one bot available — auto-select it
      if (!store.getState().bots.currentBotId && bots.length === 1) {
        store.dispatch(setCurrentBotId(bots[0].id))
        return String(bots[0].id)
      }

      // otherwise, return whatever current is (could be null)
      const s = store.getState()
      return s.bots.currentBotId
    } catch (e) {
      console.warn('Failed to load bots list', e)
      store.dispatch(setBots([]))
      return null
    }
  }

  // ---------- Workspace loader (applies panels + camera) ----------
  async function loadWorkspaceForBot(botId) {
    if (!botId) {
      console.info('loadWorkspaceForBot: no botId provided — clearing workspace');
      clearWorkspace();
      return;
    }

	if (DEMO_MODE) {
		const mod = await import('./demoWorkspace.json');
		const demo = mod.default ?? mod;
		store.dispatch(loadPanelsState(demo.panels));
		if (demo.camera) store.dispatch(loadCameraState(demo.camera));
		return;
	}
	
    try {
      const resState = await fetch(`${API}/api/state?botId=${encodeURIComponent(botId)}`, { credentials: 'include' });

      if (String(store.getState().bots.currentBotId) !== String(botId)) {
        console.info('[loadWorkspaceForBot] botId changed during fetch — discarding response for', botId);
        return;
      }

      if (!resState.ok) {
        if (resState.status === 404) {
          console.info('No saved workspace on server for bot', botId, '(404) — clearing panels');
          store.dispatch(loadPanelsState(EMPTY_PANELS));
          return;
        } else {
          console.warn('Failed to load workspace (transient):', resState.status, await safeText(resState));
          return;
        }
      }

      const js = await resState.json();

      // FIX: Second stale guard after json parse
      if (String(store.getState().bots.currentBotId) !== String(botId)) {
        console.info('[loadWorkspaceForBot] botId changed during parse — discarding response for', botId);
        return;
      }

      const raw = js.state ?? {};

      const incomingPanels = raw.panels ?? raw;
      const hasIncomingPanels =
        incomingPanels &&
        typeof incomingPanels === 'object' &&
        (
          (incomingPanels.byId && Object.keys(incomingPanels.byId).length > 0) ||
          (Array.isArray(incomingPanels.allIds) && incomingPanels.allIds.length > 0) ||
          (Array.isArray(incomingPanels.connections) && incomingPanels.connections.length > 0)
        );

      if (hasIncomingPanels) {
        store.dispatch(loadPanelsState(incomingPanels));
      } else {
        // FIX: Explicitly clear panels when server has no panels for this bot
        // (was previously keeping stale panels: "not changing panels")
        console.info('[loadWorkspaceForBot] server workspace has no panels — clearing');
        store.dispatch(loadPanelsState(EMPTY_PANELS));
      }

      if (raw.camera) {
        store.dispatch(loadCameraState(raw.camera));
      }
    } catch (e) {
      console.warn('Failed to load workspace for bot (network/error) — keeping current panels:', botId, e);
    }
  }

  // ---------- Scenario loader (fetch, but DO NOT apply automatically) ----------
  async function loadScenarioForBot(botId) {
	if (DEMO_MODE) return;
    if (!botId) {
      console.info('loadScenarioForBot: no botId provided — skipping (won\'t clear panels)');
      return;
    }

    try {
      const res = await fetch(`${API}/api/state?botId=${encodeURIComponent(botId)}&mode=scenario`, { credentials: 'include' });

      // FIX: Stale guard
      if (String(store.getState().bots.currentBotId) !== String(botId)) {
        console.info('[loadScenarioForBot] botId changed during fetch — discarding for', botId);
        return;
      }

      if (!res.ok) {
        if (res.status === 404) {
          console.info('No saved scenario on server for bot', botId, '(404) — nothing to import');
          return;
        } else {
          console.warn('Failed to load scenario (transient):', res.status, await safeText(res));
          return;
        }
      }
      const js = await res.json();
      const rawScenario = js.state ?? {};

      const incomingPanels = rawScenario.panels ?? rawScenario;
      const hasIncomingPanels =
        incomingPanels &&
        typeof incomingPanels === 'object' &&
        (
          (incomingPanels.byId && Object.keys(incomingPanels.byId).length > 0) ||
          (Array.isArray(incomingPanels.allIds) && incomingPanels.allIds.length > 0) ||
          (Array.isArray(incomingPanels.connections) && incomingPanels.connections.length > 0)
        );

      // НЕ ПРИМЕНЯЕМ сцену автоматически. Сохраняем копию локально для ручного применения/импорта пользователем.
      try {
        const serverKey = `server_scenario_${botId}`;
        if (hasIncomingPanels) {
          localStorage.setItem(serverKey, JSON.stringify(rawScenario));
          console.info('[loadScenarioForBot] saved server scenario locally (not applied) for bot', botId);
        } else {
          console.info('[loadScenarioForBot] server scenario empty — not stored');
        }
      } catch (e) {
        console.warn('[loadScenarioForBot] failed to persist server scenario locally', e);
      }
    } catch (e) {
      console.warn('Failed to load scenario for bot (network/error):', botId, e);
    }
  }

  // Implement store.refresh() so AuthProvider or other code can re-init (call after login/logout)
  store.refresh = async function refresh() {
    // FIX: Clear workspace immediately on refresh (account switch)
    // This prevents stale panels from previous account being visible
    clearWorkspace();

    const cur = await loadBotsList()
    if (cur) {
      // load workspace (applied) and scenario (cached, not applied)
      await loadWorkspaceForBot(cur)
      await loadScenarioForBot(cur)
    }
    // FIX: if cur is null, panels are already cleared by clearWorkspace() above
  }

  // Initial attempt to load bots + workspace (no throw)
  ;(async () => {
    try {
      const cur = await loadBotsList()
      if (cur) {
        await loadWorkspaceForBot(cur)
        await loadScenarioForBot(cur)
      } else {
        console.info('Initial store bootstrap: no current bot — clearing panels')
        clearWorkspace();
      }
    } catch (e) {
      console.warn('Initial store bootstrap failed', e)
    }
  })()

  // SAVE: надёжный дебаунс + flush при смене бота
  let lastSerializedWorkspace = '' // last saved snapshot for workspace (stable string)
  let lastSerializedScenario = ''  // last saved snapshot for scenario
  let inflightSave = null

  // Unified save now — mode = 'workspace' | 'scenario'
  async function doSaveNow(serializedObj, botId, mode = 'workspace') {
    if (DEMO_MODE) {
		try { localStorage.setItem(`demo_${mode}_${botId}`, JSON.stringify(payload)); } catch {}
		return;
	}
	if (!botId) return;

    const normalizedPanels = (serializedObj && serializedObj.panels) ? serializedObj.panels : serializedObj;
    const hasAnyPanels = hasPanels(normalizedPanels);
    const hasCameraOnly = Boolean(serializedObj && serializedObj.camera);

    if (mode === 'workspace') {
      if (!hasAnyPanels && !serializedObj?.camera) {
        console.warn('[doSaveNow] skipping empty workspace save for bot', botId);
        return;
      }
    } else { // scenario
      if (!hasAnyPanels) {
        console.warn('[doSaveNow] skipping empty scenario save for bot', botId);
        return;
      }
    }

    const payload = (mode === 'workspace') ? {
      panels: normalizedPanels || { byId: {}, allIds: [], connections: [] },
      camera: (serializedObj && serializedObj.camera) ? serializedObj.camera : undefined
    } : {
      panels: normalizedPanels || { byId: {}, allIds: [], connections: [] }
    };

    const url = `${API}/api/state?botId=${encodeURIComponent(botId)}${mode === 'scenario' ? '&mode=scenario' : ''}`;

    try {
      inflightSave = fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(async res => {
        console.info('[doSaveNow] saved', mode, 'for bot', botId, 'len', (JSON.stringify(payload).length));
        if (!res.ok) {
          console.warn('Save returned not ok', res.status, await safeText(res));
        } else {
          const snapshot = stableStringify(payload);
          if (mode === 'workspace') lastSerializedWorkspace = snapshot;
          else lastSerializedScenario = snapshot;
        }
      }).catch(e => {
        console.warn('Failed to save state', e);
      }).finally(() => {
        inflightSave = null;
      });
      await inflightSave;
    } catch (e) {
      console.warn('Unexpected save error', e);
    }
  }

  // debounced saver ONLY for workspace
  const debouncedSaver = debounce(async () => {
    const s = store.getState()
    const botId = s.bots.currentBotId
    if (!botId) return
    const scenarioToSave = serializeScenarioForSave(s.panels)
    const payload = {
      panels: scenarioToSave,
      camera: s.camera || { x: 0, y: 0, scale: 1 }
    }
    await doSaveNow(payload, botId, 'workspace')
  }, 800)

  // flushSave — supports modes; when saving scenario we don't wait for debouncedSaver
  async function flushSave(botIdToSave, mode = 'workspace') {
    const s = store.getState()
    const botId = botIdToSave ?? s.bots.currentBotId
    if (!botId) return

    if (mode === 'workspace') {
      // ensure debounced workspace save completes first
      await debouncedSaver.flush()
      const scenarioToSave = serializeScenarioForSave(s.panels)
      const payload = {
        panels: scenarioToSave,
        camera: s.camera || { x: 0, y: 0, scale: 1 }
      }
      await doSaveNow(payload, botId, 'workspace')
    } else { // scenario
      // do not flush debouncedSaver (it's for workspace). Build scenario payload and send.
      const scenarioToSave = serializeScenarioForSave(s.panels)
      const payload = {
        panels: scenarioToSave
      }
      await doSaveNow(payload, botId, 'scenario')
    }
  }

  // Expose flushSave and convenience flushScenario
  store.flushSave = flushSave;
  store.flushScenario = (botId) => flushSave(botId, 'scenario');

  // Helpers for UI to check unsaved state
  store.getLastSavedWorkspaceSnapshot = () => lastSerializedWorkspace;
  store.getLastSavedScenarioSnapshot = () => lastSerializedScenario;

  store.hasUnsavedWorkspace = () => {
    try {
      const s = store.getState();
      const snap = stableStringify({
        panels: serializeScenarioForSave(s.panels),
        camera: s.camera || { x: 0, y: 0, scale: 1 }
      });
      return snap !== lastSerializedWorkspace;
    } catch (e) { return true; }
  };

  store.hasUnsavedScenario = () => {
    try {
      const s = store.getState();
      const snap = stableStringify({
        panels: serializeScenarioForSave(s.panels)
      });
      return snap !== lastSerializedScenario;
    } catch (e) { return true; }
  };

  // watch panels + camera changes by serialized snapshot (only schedule workspace saves)
  function makeSnapshot(state) {
    return stableStringify({
      panels: serializeScenarioForSave(state.panels),
      camera: state.camera || { x: 0, y: 0, scale: 1 }
    });
  }

  let lastSnapshot = makeSnapshot(store.getState());
  let lastCameraSnapshot = stableStringify(store.getState().camera || { x: 0, y: 0, scale: 1 })
  let lastBotId = store.getState().bots.currentBotId

  // FIX: Generation counter to detect stale async loads
  let botSwitchGeneration = 0;

  store.subscribe(() => {
    try {
      const s = store.getState()
      // watch bot change
      const curBot = s.bots.currentBotId
      if (curBot !== lastBotId) {
        // ═══ FIX: Update lastBotId SYNCHRONOUSLY ═══
        // Previously it was inside the async IIFE which caused:
        //   1. Subscribe fires for bot A→B
        //   2. flushSave starts (awaiting network)
        //   3. Any dispatch during save triggers subscribe again
        //   4. lastBotId is still A → duplicate switch detected → double load
        const prevBotId = lastBotId;
        lastBotId = curBot;

        // ═══ FIX: Increment generation to invalidate any in-flight loads ═══
        const thisGeneration = ++botSwitchGeneration;

        // ═══ FIX: Clear workspace IMMEDIATELY (synchronous) ═══
        // Previously panels from old bot stayed visible until async fetch completed.
        // If new bot has no workspace, they stayed forever.
        clearWorkspace();

        // Reset saved snapshots (old bot's snapshots are irrelevant now)
        lastSerializedWorkspace = '';
        lastSerializedScenario = '';
        lastSnapshot = makeSnapshot(store.getState());
        lastCameraSnapshot = stableStringify(store.getState().camera || { x: 0, y: 0, scale: 1 });

        ;(async () => {
          try {
            if (AUTO_SAVE && prevBotId) {
              await flushSave(prevBotId, 'workspace');
            }
          } catch (e) {
            console.warn('Flush before bot switch failed', e);
          }

          // ═══ FIX: Stale guard — if another switch happened while we were saving, abort ═══
          if (botSwitchGeneration !== thisGeneration) {
            console.info('[subscribe] bot switch superseded — aborting load for', curBot);
            return;
          }

          // Load workspace for new bot (or clear if null)
          await loadWorkspaceForBot(curBot);

          // Second stale guard after workspace load
          if (botSwitchGeneration !== thisGeneration) return;
          await loadScenarioForBot(curBot);

          // Update snapshots after successful load
          if (botSwitchGeneration === thisGeneration) {
            lastSnapshot = makeSnapshot(store.getState());
            lastCameraSnapshot = stableStringify(store.getState().camera || { x: 0, y: 0, scale: 1 });
          }
        })();
        return;
      }

      // watch panels/camera change
      const currentSnapshot = makeSnapshot(s);
      const cameraSnapshot = stableStringify(s.camera || { x: 0, y: 0, scale: 1 })

      if (currentSnapshot !== lastSnapshot || cameraSnapshot !== lastCameraSnapshot) {
        lastSnapshot = currentSnapshot
        lastCameraSnapshot = cameraSnapshot
        // schedule save (debounced) — только workspace
        if (AUTO_SAVE) {
          debouncedSaver.schedule()
        } else {
          // autosave disabled -> leave as unsaved; UI can use store.hasUnsavedWorkspace()
        }
      }
    } catch (e) {
      console.warn('store.subscribe handler error', e)
    }
  })

  // HMR cleanup: try to flush pending workspace saves
  if (import.meta && import.meta.hot && import.meta.hot.dispose) {
    import.meta.hot.dispose(() => {
      (async () => {
        try { await flushSave() } catch (e) { /* ignore */ }
      })()
    })
  }

  // beforeunload: sendBeacon ONLY for workspace (if AUTO_SAVE true). Otherwise show prompt if workspace unsaved.
  window.addEventListener('beforeunload', (e) => {
    const s = store.getState();
    const botId = s.bots.currentBotId;
    if (!botId) return;

    if (AUTO_SAVE) {
      const scenarioToSave = serializeScenarioForSave(s.panels);
      const payload = {
        panels: scenarioToSave,
        camera: s.camera || { x: 0, y: 0, scale: 1 }
      };

      const currentSnapshot = stableStringify(payload);
      if (currentSnapshot === lastSerializedWorkspace) return; // no changes to save

      const url = `${API}/api/state?botId=${encodeURIComponent(botId)}`;
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      navigator.sendBeacon(url, blob);
      return;
    }

    // AUTO_SAVE == false -> НЕ отправляем scenario/workspace. Только предупреждение пользователю, если есть несохранённые workspace изменения.
    try {
      const snapshot = stableStringify({
        panels: serializeScenarioForSave(s.panels),
        camera: s.camera || { x: 0, y: 0, scale: 1 }
      });
      if (snapshot !== lastSerializedWorkspace) {
        e.preventDefault();
        e.returnValue = '';
      }
    } catch (err) {
      // noop
    }

	
  });

  if (DEMO_MODE || import.meta.env.DEV) {
  window.__exportDemo = () => {
    const s = store.getState();
    const out = JSON.stringify({
      panels: {
        byId: s.panels.byId,
        allIds: s.panels.allIds,
        connections: s.panels.connections
      },
      camera: s.camera
    }, null, 2);
    navigator.clipboard.writeText(out).then(() => console.log('Copied'));
    return out;
  };
}

  return store
}