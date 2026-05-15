
import React, {
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useLayoutEffect,
} from "react";
import { useStore, useDispatch, useSelector } from "react-redux";
import "../styles/constructorApp.scss";
import CanvasConnections from "./canvasConnections";
import ContextMenu from "./contextMenu";
import { GraphProvider } from "./graphcontext";
import {
  addPanel as addPanelAction,
  setPanelPosition,
  removePanel as removePanelAction,
  addConnection as addConnectionAction,
  loadState as loadPanelsState,
  setPanelTitle,
} from "../slices/panelsSlice";
import { PanelRegistry } from "../panels";
import ConstructorToolbar from "./constructorToolBar";
import Panel from "./panel";
import { setCamera } from "../slices/cameraSlice";
import { selectPanelsArray, selectPanelsById } from "../slices/panelsSelectors";
import PanelPalette from "./panelPalette";
import { undo as historyUndo, redo as historyRedo, push as historyPush, startBatch, endBatch } from "../slices/historySlice";

const PANEL_MIN_TIER = {

};

const SUB_TIERS = ["free", "pro", "enterprise"];
function tierRank(sub) {
  const tier = String(sub || "").split("-")[0].trim().toLowerCase();
  const idx = SUB_TIERS.indexOf(tier);
  return idx === -1 ? 0 : idx;
}

/** Fallback for crypto.randomUUID (unavailable in HTTP / older browsers) */
function generateId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    try { return crypto.randomUUID(); } catch { /* fallback below */ }
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// ── Clipboard format identifier ──
const CLIPBOARD_TYPE = "tg-construct-panels";
const PASTE_OFFSET = 30;

// ── Internal clipboard fallback (used when browser Clipboard API is unavailable) ──
let _internalClipboard = null;

// ── Clipboard helpers ──
async function writeToClipboard(text) {
  // Always store internally as fallback
  try { _internalClipboard = JSON.parse(text); } catch { _internalClipboard = null; }

  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch { /* fallback */ }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;left:-9999px";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch { /* ignore */ }
  document.body.removeChild(ta);
}

async function readFromClipboard() {
  // Try native clipboard first
  try {
    const text = await navigator.clipboard.readText();
    if (text) {
      const parsed = JSON.parse(text);
      if (parsed?.type === CLIPBOARD_TYPE) return parsed;
    }
  } catch { /* fallback to internal */ }

  // Fallback: use internal clipboard buffer
  if (_internalClipboard?.type === CLIPBOARD_TYPE) return _internalClipboard;
  return null;
}

// ───────────────────────────────────────
// Hook: stabilize panels/panelsById in refs
// ───────────────────────────────────────
function usePanelsStableRefs(panels, panelsById) {
  const panelsRef = useRef(panels);
  const panelsByIdRef = useRef(panelsById);
  useEffect(() => {
    panelsRef.current = panels;
    panelsByIdRef.current = panelsById;
  }, [panels, panelsById]);
  return { panelsRef, panelsByIdRef };
}

// ───────────────────────────────────────
// useSmoothTransform
// ───────────────────────────────────────
function useSmoothTransform(onAnimationEndRef) {
  const offsetRef = useRef({ x: 0, y: 0 });
  const scaleRef = useRef(1);
  const targetOffsetRef = useRef({ x: 0, y: 0 });
  const targetScaleRef = useRef(1);
  const animRef = useRef(null);

  const [offset, setOffset] = useState(offsetRef.current);
  const [scale, setScale] = useState(scaleRef.current);

  const SMOOTH_ALPHA = 0.18;

  const animateStep = useCallback(() => {
    const curScale = scaleRef.current;
    const curOffset = offsetRef.current;
    const tgtScale = targetScaleRef.current;
    const tgtOffset = targetOffsetRef.current;

    const newScale = curScale + (tgtScale - curScale) * SMOOTH_ALPHA;
    const newOffset = {
      x: curOffset.x + (tgtOffset.x - curOffset.x) * SMOOTH_ALPHA,
      y: curOffset.y + (tgtOffset.y - curOffset.y) * SMOOTH_ALPHA,
    };

    scaleRef.current = newScale;
    offsetRef.current = newOffset;
    setScale(newScale);
    setOffset(newOffset);

    const scaleClose = Math.abs(newScale - tgtScale) < 0.0005;
    const offsetClose = Math.hypot(newOffset.x - tgtOffset.x, newOffset.y - tgtOffset.y) < 0.5;

    if (!scaleClose || !offsetClose) {
      animRef.current = requestAnimationFrame(animateStep);
    } else {
      scaleRef.current = tgtScale;
      offsetRef.current = tgtOffset;
      setScale(tgtScale);
      setOffset(tgtOffset);
      animRef.current = null;
      onAnimationEndRef.current?.();
    }
  }, [onAnimationEndRef]);

  const startSmoothAnimation = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    animRef.current = requestAnimationFrame(animateStep);
  }, [animateStep]);

  /** Cancel in-flight animation and snap refs to current interpolated values. */
  const cancelAnimation = useCallback(() => {
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    // Snap targets to wherever the animation currently is so there's no residual drift
    targetOffsetRef.current = { ...offsetRef.current };
    targetScaleRef.current = scaleRef.current;
  }, []);

  useEffect(() => {
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, []);

  return {
    offset, scale, setOffset, setScale,
    offsetRef, scaleRef, targetOffsetRef, targetScaleRef,
    animRef, startSmoothAnimation, cancelAnimation,
  };
}

// ───────────────────────────────────────
// useZoom
// ───────────────────────────────────────
function useZoom(workspaceRef, isPanningRef, targetScaleRef, targetOffsetRef, startSmoothAnimation) {
  useEffect(() => {
    const node = workspaceRef.current;
    if (!node) return;

    const onWheel = (e) => {
      e.preventDefault();
      if (isPanningRef.current) return;

      const rect = node.getBoundingClientRect();
      const scale0 = targetScaleRef.current;
      const offset0 = targetOffsetRef.current;

      const direction = e.deltaY > 0 ? -1 : 1;
      let newScale = Math.max(0.2, Math.min(4, scale0 * (1 + direction * 0.12)));
      if (newScale === scale0) return;

      const worldX = (e.clientX - rect.left - offset0.x) / scale0;
      const worldY = (e.clientY - rect.top - offset0.y) / scale0;

      targetScaleRef.current = newScale;
      targetOffsetRef.current = {
        x: e.clientX - rect.left - worldX * newScale,
        y: e.clientY - rect.top - worldY * newScale,
      };
      startSmoothAnimation();
    };

    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [workspaceRef, isPanningRef, targetScaleRef, targetOffsetRef, startSmoothAnimation]);
}

// ───────────────────────────────────────
// usePan (MMB panning)
// ───────────────────────────────────────
function usePan(workspaceRef, offsetRef, targetOffsetRef, setOffset, isPanningRef, setIsPanning, onPanEndRef, cancelAnimation) {
  const panStartRef = useRef(null);
  const lastMouseRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    const node = workspaceRef.current;
    if (!node) return;

    const step = () => {
      if (!isPanningRef.current || !panStartRef.current) { rafRef.current = null; return; }
      const lm = lastMouseRef.current;
      if (!lm) { rafRef.current = requestAnimationFrame(step); return; }

      const newOffset = {
        x: panStartRef.current.offX + (lm.x - panStartRef.current.x),
        y: panStartRef.current.offY + (lm.y - panStartRef.current.y),
      };
      offsetRef.current = newOffset;
      targetOffsetRef.current = newOffset;
      setOffset(newOffset);
      rafRef.current = requestAnimationFrame(step);
    };

    const onMouseDown = (e) => {
      if (e.button !== 1) return;
      if (e.target.closest?.(".panel-palette")) return;

      // ── FIX: stop any in-flight zoom/smooth animation before panning ──
      cancelAnimation();

      isPanningRef.current = true;
      setIsPanning(true);
      panStartRef.current = { x: e.clientX, y: e.clientY, offX: offsetRef.current.x, offY: offsetRef.current.y };
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      document.body.classList.add("panning");
      if (!rafRef.current) rafRef.current = requestAnimationFrame(step);
      e.preventDefault();
    };

    const onMouseMove = (e) => {
      if (!isPanningRef.current) return;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isPanningRef.current = false;
      setIsPanning(false);
      panStartRef.current = null;
      lastMouseRef.current = null;
      if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
      document.body.classList.remove("panning");
      onPanEndRef.current?.();
    };

    node.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      node.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      document.body.classList.remove("panning");
    };
  }, [workspaceRef, offsetRef, targetOffsetRef, setOffset, isPanningRef, setIsPanning, onPanEndRef, cancelAnimation]);
}

// ───────────────────────────────────────
// useContextMenu
// ───────────────────────────────────────
function useContextMenu() {
  const [contextMenu, setContextMenu] = useState({ visible: false });
  const contextMenuRef = useRef(null);

  const openContextMenu = useCallback((e, payload) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ visible: true, x: e.clientX, y: e.clientY, ...payload });
  }, []);

  const closeLocal = useCallback(() => {
    setContextMenu((p) => ({ ...p, visible: false }));
  }, []);

  useEffect(() => {
    if (!contextMenu.visible) return;

    function handlePointerDown(ev) {
      if (ev.button === 2) return;
      const el = contextMenuRef.current;
      if (!el) { closeLocal(); return; }

      const path = ev.composedPath?.() ?? [];
      if (Array.isArray(path) ? !path.includes(el) : !el.contains(ev.target)) {
        closeLocal();
      }
    }

    function handleKeyDown(ev) {
      if (ev.key === "Escape") closeLocal();
    }

    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [contextMenu.visible, closeLocal]);

  return { contextMenu, setContextMenu, openContextMenu, contextMenuRef, closeLocal };
}

// ───────────────────────────────────────
// useSearch
// ───────────────────────────────────────
function useSearch({ panelsRef, panelsByIdRef, workspaceRef, startSmoothAnimation, scaleRef, targetOffsetRef, targetScaleRef }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [matches, setMatches] = useState([]);
  const [currentMatch, setCurrentMatch] = useState(-1);
  const searchInputRef = useRef(null);
  const searchOpenRef = useRef(searchOpen);
  useEffect(() => { searchOpenRef.current = searchOpen; }, [searchOpen]);

  const centerOnPanel = useCallback((panelId) => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const p = panelsByIdRef.current[String(panelId)];
    if (!p) return;

    const curScale = scaleRef.current;
    const wsRect = ws.getBoundingClientRect();
    const worldCenterX = p.x + (p.w ?? 200) / 2;
    const worldCenterY = p.y + (p.h ?? 100) / 2;

    targetOffsetRef.current = {
      x: window.innerWidth / 2 - wsRect.left - worldCenterX * curScale,
      y: window.innerHeight / 2 - wsRect.top - worldCenterY * curScale,
    };
    targetScaleRef.current = curScale;
    startSmoothAnimation();
  }, [workspaceRef, panelsByIdRef, scaleRef, startSmoothAnimation, targetOffsetRef, targetScaleRef]);

  useEffect(() => {
    if (!searchOpen) return;
    const query = (searchQuery || "").trim().toLowerCase();
    if (!query) { setMatches([]); setCurrentMatch(-1); return; }

    const found = (panelsRef.current || [])
      .map((p) => String(p.id))
      .filter((id) => {
        const p = panelsByIdRef.current[id];
        if (!p) return false;
        const userName = String(p.title ?? "").toLowerCase();
        const type = String(p.type || "").toLowerCase();
        const registryName = (PanelRegistry[p.type]?.displayName || "").toLowerCase();
        return userName.includes(query) || type.includes(query) || registryName.includes(query);
      });

    setMatches(found);
    setCurrentMatch(found.length ? 0 : -1);
    if (found.length) centerOnPanel(found[0]);
  }, [searchQuery, searchOpen, panelsRef, panelsByIdRef, centerOnPanel]);

  const goToMatch = useCallback((index) => {
    if (!matches?.length) return;
    const clamped = ((index % matches.length) + matches.length) % matches.length;
    setCurrentMatch(clamped);
    centerOnPanel(matches[clamped]);
  }, [matches, centerOnPanel]);

  useEffect(() => {
    const onKey = (e) => {
      if (!searchOpenRef.current || e.key !== "Enter") return;
      e.preventDefault();
      goToMatch((currentMatch === -1 ? 0 : currentMatch) + (e.shiftKey ? -1 : 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentMatch, goToMatch]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (searchOpenRef.current) return;
      if (e.code !== "KeyF" || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const tag = e.target?.tagName?.toUpperCase() || "";
      if (e.target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      e.preventDefault();
      setSearchOpen(true);
      setTimeout(() => searchInputRef.current?.focus(), 0);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return { searchOpen, setSearchOpen, searchQuery, setSearchQuery, matches, currentMatch, setCurrentMatch, searchInputRef, goToMatch };
}

// ───────────────────────────────────────
// useSelection
// ───────────────────────────────────────
function useSelection(panelsByIdRef, dispatch, scaleRef, offsetRef, workspaceRef, onGroupDragEndRef) {
  const store = useStore();
  const [selected, setSelected] = useState([]);
  const selectedSet = useMemo(() => new Set((selected || []).map(String)), [selected]);

  const toggleSelect = useCallback((id) => {
    setSelected((prev) => {
      const s = new Set(prev || []);
      if (s.has(String(id))) s.delete(String(id));
      else s.add(String(id));
      return Array.from(s);
    });
  }, []);

  const onGroupDragStart = useCallback((startId, e) => {
    if (!selected?.length || selected.length <= 1) return;

    try {
      dispatch(historyPush(JSON.parse(JSON.stringify(store.getState().panels || {}))));
    } catch (err) {
      console.warn("[history] snapshot failed:", err?.message);
    }

    const initial = {};
    for (const id of selected) {
      const p = panelsByIdRef.current?.[String(id)];
      initial[id] = { x: p?.x ?? 0, y: p?.y ?? 0 };
    }

    const wsRect0 = workspaceRef.current?.getBoundingClientRect();
	const off0 = offsetRef.current;
	const s0 = scaleRef.current || 1;
	// Начальная мировая позиция курсора
	const startWorldX = (e.clientX - (wsRect0?.left || 0) - off0.x) / s0;
	const startWorldY = (e.clientY - (wsRect0?.top || 0) - off0.y) / s0;

	let raf = null;
	let last = { x: e.clientX, y: e.clientY };
	let alive = true;

	const flush = () => {
	raf = null;
	if (!alive) return;
	const s = scaleRef.current || 1;
	const off = offsetRef.current;
	const wsR = workspaceRef.current?.getBoundingClientRect();
	// Текущая мировая позиция курсора (учитывает сдвиг камеры)
	const curWorldX = (last.x - (wsR?.left || 0) - off.x) / s;
	const curWorldY = (last.y - (wsR?.top || 0) - off.y) / s;
	const dx = curWorldX - startWorldX;
	const dy = curWorldY - startWorldY;
	for (const id of selected) {
		dispatch({ ...setPanelPosition({ id, x: initial[id].x + dx, y: initial[id].y + dy }), meta: { skipHistory: true } });
	}
	};

    const onMove = (ev) => {
      last = { x: ev.clientX, y: ev.clientY };
      if (!raf) raf = requestAnimationFrame(flush);
    };

	const onUp = (e) => {
		if (e.button !== 0) return;
		alive = false;
		if (raf) cancelAnimationFrame(raf);
		window.removeEventListener("mousemove", onMove);
		window.removeEventListener("mouseup", onUp);
		onGroupDragEndRef.current?.();
	};

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, [selected, dispatch, panelsByIdRef, scaleRef, onGroupDragEndRef, store]);

  const removeSelected = useCallback((id) => {
    const ids = id ? [id] : selected;
    if (!ids.length) return;

    try {
      dispatch(historyPush(JSON.parse(JSON.stringify(store.getState().panels || {}))));
    } catch (err) {
      console.warn("[history] snapshot failed:", err?.message);
    }

    ids.forEach((pid) => {
      dispatch({ ...removePanelAction(pid), meta: { skipHistory: true } });
    });

    setSelected((prev) => (prev || []).filter((p) => !ids.includes(p)));
  }, [dispatch, selected, store]);

  return { selected, setSelected, selectedSet, toggleSelect, onGroupDragStart, removeSelected };
}

// ───────────────────────────────────────
// useLassoSelection
// ───────────────────────────────────────
function useLassoSelection({ workspaceRef, panelRefs, setSelected, toggleSelect }) {
  const [selectionRect, setSelectionRect] = useState(null);
  const isSelectingRef = useRef(false);
  const startRef = useRef(null);
  const rectRef = useRef(null);
  const pointerIdRef = useRef(null);

  useEffect(() => {
    const node = workspaceRef.current;
    if (!node) return;

    const interactiveSelector =
      "button, a[href], input, textarea, select, [role='button'], " +
      "[contenteditable='true'], [tabindex]:not([tabindex='-1']), " +
      ".panel-palette, .panel-search-overlay, .context-menu, " +
      ".constructor_panel, .executor-button, .open-palette-btn, " +
      ".constructor-toolbar, .test-chat";

    const onPointerDown = (e) => {
      if (e.button && e.button !== 0) return;
      if (window.__isPointerOverConnection) return;

      const wsRect = node.getBoundingClientRect();
      if (e.clientX < wsRect.left || e.clientX > wsRect.right || e.clientY < wsRect.top || e.clientY > wsRect.bottom) return;
      if (e.target?.closest?.(interactiveSelector)) return;

      const sx = e.clientX - wsRect.left;
      const sy = e.clientY - wsRect.top;

      isSelectingRef.current = true;
      startRef.current = { sx, sy };
      rectRef.current = { startX: sx, startY: sy, endX: sx, endY: sy };
      setSelectionRect({ ...rectRef.current });

      pointerIdRef.current = e.pointerId;
      try { node.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      e.preventDefault();
    };

    const onPointerMove = (e) => {
      if (!isSelectingRef.current || !startRef.current) return;
      const wsRect = node.getBoundingClientRect();
      rectRef.current.endX = e.clientX - wsRect.left;
      rectRef.current.endY = e.clientY - wsRect.top;
      setSelectionRect({ ...rectRef.current });
      e.preventDefault();
    };

    const finishSelection = (e) => {
      if (!isSelectingRef.current || !startRef.current) return;
      isSelectingRef.current = false;

      if (pointerIdRef.current != null) {
        try { node.releasePointerCapture(pointerIdRef.current); } catch { /* ignore */ }
        pointerIdRef.current = null;
      }

      const sr = rectRef.current || { startX: 0, startY: 0, endX: 0, endY: 0 };
      rectRef.current = null;
      startRef.current = null;
      setSelectionRect(null);

      if (Math.abs(sr.endX - sr.startX) < 8 || Math.abs(sr.endY - sr.startY) < 8) {
        setSelected([]);
        return;
      }

      const wsRect = node.getBoundingClientRect();
      const selLeft = wsRect.left + Math.min(sr.startX, sr.endX);
      const selTop = wsRect.top + Math.min(sr.startY, sr.endY);
      const selRight = wsRect.left + Math.max(sr.startX, sr.endX);
      const selBottom = wsRect.top + Math.max(sr.startY, sr.endY);

      const selectedIds = [];

      try {
        for (const [id, el] of (panelRefs?.current || new Map()).entries()) {
          if (!el) continue;
          const pr = el.getBoundingClientRect();
          if (!(pr.right < selLeft || pr.left > selRight || pr.bottom < selTop || pr.top > selBottom)) {
            selectedIds.push(String(id));
          }
        }
      } catch { /* ignore */ }

      if (selectedIds.length === 0) {
        node.querySelectorAll(".constructor_panel[data-panel-id]").forEach((el) => {
          const pr = el.getBoundingClientRect();
          if (!(pr.right < selLeft || pr.left > selRight || pr.bottom < selTop || pr.top > selBottom)) {
            const pid = el.getAttribute("data-panel-id");
            if (pid) selectedIds.push(String(pid));
          }
        });
      }

      if (e?.shiftKey || e?.ctrlKey || e?.metaKey) {
        selectedIds.forEach((id) => toggleSelect(id));
      } else {
        setSelected(selectedIds);
      }
    };

    node.addEventListener("pointerdown", onPointerDown, { passive: false });
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", finishSelection, { passive: false });
    window.addEventListener("pointercancel", finishSelection, { passive: false });

    return () => {
      if (pointerIdRef.current != null) {
        try { node.releasePointerCapture(pointerIdRef.current); } catch { /* ignore */ }
        pointerIdRef.current = null;
      }
      node.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishSelection);
      window.removeEventListener("pointercancel", finishSelection);
    };
  }, [workspaceRef, panelRefs, setSelected, toggleSelect]);

  return { selectionRect };
}

// ───────────────────────────────────────
// SmartPanelRenderer
// ───────────────────────────────────────
function SmartPanelRenderer({
  ContentComponent,
  panel,
  id,
  displayName,
  panelRefs,
  workspaceRef,
  scale,
  offset,
  openContextMenu,
  selection,
  Panel: PanelComponent,
}) {
  const probeDivRef = useRef(null);
  const [isPanelComponent, setIsPanelComponent] = useState(null);

  const commonProps = useMemo(
    () => ({
      id,
      name: displayName,
      panelType: panel.type,
      parentRef: workspaceRef,
      scale,
      offset,
      openContextMenu,
      isSelected: selection.selectedSet?.has(id),
      selectedCount: selection.selected?.length,
      onToggleSelect: () => selection.toggleSelect(id),
      onSetSelected: (arr) => selection.setSelected((arr || []).map(String)),
      onGroupDragStart: selection.onGroupDragStart,
      panelData: panel.data,
      panelId: id,
    }),
    [id, displayName, workspaceRef, scale, offset, openContextMenu,
     selection.selectedSet, selection.selected?.length, selection.toggleSelect,
     selection.setSelected, selection.onGroupDragStart, panel.data]
  );

  useLayoutEffect(() => {
    const node = probeDivRef.current;
    if (!node) { setIsPanelComponent(false); return; }
    const found = node.querySelector(".constructor_panel");
    setIsPanelComponent(Boolean(found));
  }, [ContentComponent, id]);

  useEffect(() => {
    if (isPanelComponent === null) return;
    const node = probeDivRef.current;
    if (!node) return;

    if (isPanelComponent) {
      const el = node.querySelector(".constructor_panel");
      if (el) {
        try { el.setAttribute("data-panel-id", id); } catch { /* ignore */ }
        panelRefs.current.set(id, el);
        el.classList.toggle("selected", !!selection.selectedSet?.has(id));
      }
      return () => { panelRefs.current.delete(id); };
    } else {
      panelRefs.current.delete(id);
    }
  }, [isPanelComponent, id, panelRefs, selection.selectedSet]);

  if (isPanelComponent === null || isPanelComponent) {
    return (
      <div key={id} ref={probeDivRef} style={{ display: "contents" }}>
        <ContentComponent {...commonProps} />
      </div>
    );
  }

  return (
    <PanelComponent
      key={id}
      ref={(el) => {
        if (el) panelRefs.current.set(id, el);
        else panelRefs.current.delete(id);
      }}
      id={id}
      name={displayName}
      parentRef={workspaceRef}
      panelType={panel.type}
      scale={scale}
      offset={offset}
      openContextMenu={openContextMenu}
      isSelected={selection.selectedSet?.has(id)}
      selectedCount={selection.selected?.length}
      onToggleSelect={() => selection.toggleSelect(id)}
      onSetSelected={(arr) => selection.setSelected((arr || []).map(String))}
      onGroupDragStart={selection.onGroupDragStart}
    >
      <ContentComponent {...commonProps} />
    </PanelComponent>
  );
}

// ───────────────────────────────────────
// Main Component
// ───────────────────────────────────────
function ConstructorApp() {
  const workspaceRef = useRef(null);
  return (
    <GraphProvider>
      <InnerConstructorApp workspaceRef={workspaceRef} />
    </GraphProvider>
  );
}

function InnerConstructorApp({ workspaceRef }) {
  const dispatch = useDispatch();
  const store = useStore();
  const { user } = ""

  const panels = useSelector(selectPanelsArray);
  const panelsById = useSelector(selectPanelsById);
  const userSubscription = user?.subscription || localStorage.getItem("user_subscription") || "free";

  const { panelsRef, panelsByIdRef } = usePanelsStableRefs(panels, panelsById);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  const flushSaveRef = useRef(null);
  flushSaveRef.current = async () => { if (store.flushSave) await store.flushSave(); };

  const {
    offset, scale, setOffset, setScale,
    offsetRef, scaleRef, targetOffsetRef, targetScaleRef,
    animRef, startSmoothAnimation, cancelAnimation,
  } = useSmoothTransform(flushSaveRef);

  // Camera sync with guard to prevent ping-pong
  const isSyncingFromStoreRef = useRef(false);
  const cameraFromStore = useSelector((s) => s.camera || { x: 0, y: 0, scale: 1 });

  useEffect(() => {
    const cx = typeof cameraFromStore.x === "number" ? cameraFromStore.x : 0;
    const cy = typeof cameraFromStore.y === "number" ? cameraFromStore.y : 0;
    const cs = typeof cameraFromStore.scale === "number" ? cameraFromStore.scale : 1;

    const posDiff = Math.hypot(offsetRef.current.x - cx, offsetRef.current.y - cy);
    const scaleDiff = Math.abs(scaleRef.current - cs);

    if (posDiff > 1 || scaleDiff > 0.001) {
      isSyncingFromStoreRef.current = true;
      offsetRef.current = { x: cx, y: cy };
      scaleRef.current = cs;
      targetOffsetRef.current = { x: cx, y: cy };
      targetScaleRef.current = cs;
      setOffset({ x: cx, y: cy });
      setScale(cs);
      requestAnimationFrame(() => { isSyncingFromStoreRef.current = false; });
    }
  }, [cameraFromStore.x, cameraFromStore.y, cameraFromStore.scale, offsetRef, scaleRef, targetOffsetRef, targetScaleRef, setOffset, setScale]);

  useEffect(() => {
    if (isSyncingFromStoreRef.current) return;
    const t = setTimeout(() => {
      dispatch(setCamera({ x: offset.x, y: offset.y, scale }));
    }, 120);
    return () => clearTimeout(t);
  }, [offset.x, offset.y, scale, dispatch]);

  // Undo/Redo
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const tag = e.target?.tagName?.toUpperCase() || "";
      if (e.target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      if (e.code === "KeyZ") { e.preventDefault(); dispatch(e.shiftKey ? historyRedo() : historyUndo()); }
      else if (e.code === "KeyY") { e.preventDefault(); dispatch(historyRedo()); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);

  const isPanningRef = useRef(false);
  const [isPanning, setIsPanning] = useState(false);

  useZoom(workspaceRef, isPanningRef, targetScaleRef, targetOffsetRef, startSmoothAnimation);
  usePan(workspaceRef, offsetRef, targetOffsetRef, setOffset, isPanningRef, setIsPanning, flushSaveRef, cancelAnimation);

  // ── Zoom in/out for toolbar ──
  const handleZoomIn = useCallback(() => {
    const newScale = Math.min(4, targetScaleRef.current * 1.25);
    if (newScale === targetScaleRef.current) return;
    const ws = workspaceRef.current;
    if (!ws) return;
    const rect = ws.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const worldX = (cx - targetOffsetRef.current.x) / targetScaleRef.current;
    const worldY = (cy - targetOffsetRef.current.y) / targetScaleRef.current;
    targetScaleRef.current = newScale;
    targetOffsetRef.current = {
      x: cx - worldX * newScale,
      y: cy - worldY * newScale,
    };
    startSmoothAnimation();
  }, [targetScaleRef, targetOffsetRef, workspaceRef, startSmoothAnimation]);

  const handleZoomOut = useCallback(() => {
    const newScale = Math.max(0.2, targetScaleRef.current * 0.8);
    if (newScale === targetScaleRef.current) return;
    const ws = workspaceRef.current;
    if (!ws) return;
    const rect = ws.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const worldX = (cx - targetOffsetRef.current.x) / targetScaleRef.current;
    const worldY = (cy - targetOffsetRef.current.y) / targetScaleRef.current;
    targetScaleRef.current = newScale;
    targetOffsetRef.current = {
      x: cx - worldX * newScale,
      y: cy - worldY * newScale,
    };
    startSmoothAnimation();
  }, [targetScaleRef, targetOffsetRef, workspaceRef, startSmoothAnimation]);

  const { contextMenu, setContextMenu, openContextMenu, contextMenuRef, closeLocal } = useContextMenu();
  const searchApi = useSearch({ panelsRef, panelsByIdRef, workspaceRef, startSmoothAnimation, scaleRef, targetOffsetRef, targetScaleRef });
  const selection = useSelection(panelsByIdRef, dispatch, scaleRef, offsetRef, workspaceRef, flushSaveRef);

  const selectionDataRef = useRef({ selectedSet: new Set(), selectedLength: 0, onGroupDragStart: () => {} });
  useEffect(() => {
    selectionDataRef.current.selectedSet = selection.selectedSet ?? new Set();
    selectionDataRef.current.selectedLength = selection.selected?.length ?? 0;
    selectionDataRef.current.onGroupDragStart = selection.onGroupDragStart;
  }, [selection.selectedSet, selection.selected, selection.onGroupDragStart]);

  const panelRefs = useRef(new Map());

  // ── Track mouse position in client coords for paste-at-cursor ──
  const mouseClientRef = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e) => {
      mouseClientRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // ── Clear stale text selection on any canvas/panel click ──
  useEffect(() => {
    const onPointerDown = (e) => {
      const tag = e.target?.tagName?.toUpperCase() || "";
      if (e.target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
        sel.removeAllRanges();
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => window.removeEventListener("pointerdown", onPointerDown, true);
  }, []);

  // Group drag delegation via capture
  const onHeaderMouseDownCapture = useCallback((e) => {
    if (e.button !== 0) return;
    const header = e.target?.closest?.(".constructor_panel__header, .cpanel__header");
    if (!header) return;
    const panelEl = header.closest(".constructor_panel");
    const pid = panelEl?.getAttribute("data-panel-id");
    if (!pid) return;

    const data = selectionDataRef.current;
    if (!data.selectedSet.has(String(pid)) || data.selectedLength <= 1) return;

    e.preventDefault();
    e.stopPropagation();
    try { data.onGroupDragStart(String(pid), e); } catch (err) { console.error("[group-drag]", err); }
  }, []);

  useEffect(() => {
    window.addEventListener("mousedown", onHeaderMouseDownCapture, true);
    return () => window.removeEventListener("mousedown", onHeaderMouseDownCapture, true);
  }, [onHeaderMouseDownCapture]);

  const { selectionRect } = useLassoSelection({
    workspaceRef, panelRefs,
    setSelected: selection.setSelected,
    toggleSelect: selection.toggleSelect,
  });

  const handleRenamePanel = useCallback((id) => {
    const panel = panelsByIdRef.current?.[String(id)];
    const current = panel?.title || panel?.type || "";
    const newName = window.prompt("Название панели:", current);
    if (newName !== null && newName.trim()) {
      dispatch(setPanelTitle({ id, title: newName.trim() }));
    }
  }, [dispatch, panelsByIdRef]);

  // ── Copy/Paste handlers ──
  const handleCopyPanels = useCallback((ids) => {
    const idList = ids && ids.length ? ids : selection.selected;
    if (!idList?.length) return;

    const idSet = new Set(idList.map(String));
    const currentPanelsById = panelsByIdRef.current || {};
    const copiedPanels = [];

    for (const id of idList) {
      const p = currentPanelsById[String(id)];
      if (p) {
        copiedPanels.push(JSON.parse(JSON.stringify(p)));
      }
    }

    if (!copiedPanels.length) return;

    const allConnections = store.getState().panels?.connections || [];
    const copiedConnections = allConnections.filter((c) =>
      c && c.from && c.to &&
      idSet.has(String(c.from.panelId)) &&
      idSet.has(String(c.to.panelId))
    ).map((c) => JSON.parse(JSON.stringify(c)));

    const payload = JSON.stringify({
      type: CLIPBOARD_TYPE,
      panels: copiedPanels,
      connections: copiedConnections,
    });

    writeToClipboard(payload);
  }, [selection.selected, panelsByIdRef, store]);

  const handlePastePanels = useCallback(async () => {
    const data = await readFromClipboard();
    if (!data || !Array.isArray(data.panels) || data.panels.length === 0) return;

    // Snapshot current state for undo (single entry)
    const currentPanels = store.getState().panels || {};
    try {
      dispatch(historyPush(JSON.parse(JSON.stringify(currentPanels))));
    } catch (err) {
      console.warn("[history] paste snapshot failed:", err?.message);
    }

    // ── Suppress auto-recording: panel mount effects may dispatch updatePanelData ──
    dispatch(startBatch());

    // Compute paste position (center of pasted group → mouse cursor)
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of data.panels) {
      const px = p.x || 0;
      const py = p.y || 0;
      const pw = p.w || 200;
      const ph = p.h || 100;
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px + pw > maxX) maxX = px + pw;
      if (py + ph > maxY) maxY = py + ph;
    }
    const groupCenterX = (minX + maxX) / 2;
    const groupCenterY = (minY + maxY) / 2;

    const wsRect = workspaceRef.current?.getBoundingClientRect();
    const mouse = mouseClientRef.current;
    const curScale = scaleRef.current || 1;
    const curOffset = offsetRef.current || { x: 0, y: 0 };

    const worldMouseX = wsRect
      ? (mouse.x - wsRect.left - curOffset.x) / curScale
      : groupCenterX + PASTE_OFFSET;
    const worldMouseY = wsRect
      ? (mouse.y - wsRect.top - curOffset.y) / curScale
      : groupCenterY + PASTE_OFFSET;

    const dx = worldMouseX - groupCenterX;
    const dy = worldMouseY - groupCenterY;

    // Build id mapping (old → new)
    const idMap = {};
    for (const panel of data.panels) {
      idMap[String(panel.id)] = generateId();
    }

    // ── Build merged state atomically (existing + pasted) ──
    const merged = JSON.parse(JSON.stringify(currentPanels));
    if (!merged.byId) merged.byId = {};
    if (!Array.isArray(merged.allIds)) merged.allIds = [];
    if (!Array.isArray(merged.connections)) merged.connections = [];

    for (const panel of data.panels) {
      const newId = idMap[String(panel.id)];
      merged.byId[newId] = {
        ...panel,
        id: newId,
        x: (panel.x || 0) + dx,
        y: (panel.y || 0) + dy,
        data: panel.data ?? {},
      };
      merged.allIds.push(newId);
    }

    for (const conn of (data.connections || [])) {
      const fromId = idMap[String(conn.from?.panelId)];
      const toId = idMap[String(conn.to?.panelId)];
      if (fromId && toId) {
        merged.connections.push({
          from: { ...conn.from, panelId: fromId },
          to: { ...conn.to, panelId: toId },
          type: conn.type ?? null,
        });
      }
    }

    // Single atomic dispatch — no intermediate states, one undo to revert
    dispatch({ ...loadPanelsState(merged), meta: { skipHistory: true } });

    selection.setSelected(Object.values(idMap));

    // ── End batch after panel mount effects have settled ──
    // useEffect runs after paint, so we wait: rAF (next frame) → setTimeout (after effects)
    requestAnimationFrame(() => {
      setTimeout(() => { dispatch(endBatch()); }, 80);
    });
  }, [dispatch, store, selection, workspaceRef, scaleRef, offsetRef]);

  // ── Keyboard shortcuts: Ctrl+C, Ctrl+V, Delete ──
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName?.toUpperCase() || "";
      if (e.target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;

      if ((e.ctrlKey || e.metaKey) && e.code === "KeyC" && !e.shiftKey && !e.altKey) {
        if (selection.selected?.length) {
          e.preventDefault();
          handleCopyPanels(selection.selected);
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.code === "KeyV" && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        handlePastePanels();
        return;
      }

      if ((e.code === "Delete" || e.code === "Backspace") && !e.ctrlKey && !e.metaKey) {
        if (selection.selected?.length) {
          e.preventDefault();
          selection.removeSelected();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selection, handleCopyPanels, handlePastePanels]);

  // ── Drop handler ──
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData("panel-type");
    if (!type) return;

    const required = PANEL_MIN_TIER[type] || "free";
    if (tierRank(userSubscription) < tierRank(required)) {
      window.alert(`Cannot add panel "${type}". Required: ${required}. Your plan: ${userSubscription}`);
      return;
    }

    const rect = workspaceRef.current.getBoundingClientRect();
    const defaultW = 200;
    const defaultH = 100;
    const worldX = (e.clientX - rect.left - offset.x) / scale - defaultW / 2;
    const worldY = (e.clientY - rect.top - offset.y) / scale - defaultH / 2;

    const dtDisplayName = e.dataTransfer.getData("panel-display-name");
    const displayName = dtDisplayName || PanelRegistry[type]?.displayName || type;

    dispatch(addPanelAction({
      id: generateId(),
      type,
      title: displayName,
      x: worldX, y: worldY,
      w: defaultW, h: defaultH,
    }));
  }, [dispatch, offset.x, offset.y, scale, workspaceRef, userSubscription]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  }, []);

  const innerStyle = useMemo(
    () => ({
      transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
      transformOrigin: "0 0",
      position: "relative",
    }),
    [offset.x, offset.y, scale]
  );

  const cameraText = `x: ${Math.round(offset.x)}, y: ${Math.round(offset.y)} • zoom: ${scale.toFixed(2)}`;

  return (
    <div className="constructor_app" style={{ display: "flex", height: "100%", position: "relative" }}>
      <PanelPalette
        PanelRegistry={PanelRegistry}
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        subscription={userSubscription}
      />

      <div
        ref={workspaceRef}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onContextMenu={(e) => {
          if (e.target.closest?.(".panel-palette")) return;
          openContextMenu(e, { type: "workspace" });
        }}
        style={{ flex: 1, overflow: "hidden", position: "relative" }}
      >
        {!isPaletteOpen && (
          <button className="open-palette-btn" onClick={() => setIsPaletteOpen(true)}>+</button>
        )}

        {/* ── NEW: Toolbar replaces ExecutorButton ── */}
        <ConstructorToolbar
          panels={panels}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          currentScale={scale}
        />

        <CanvasConnections workspaceRef={workspaceRef} scale={scale} offset={offset} />

        <div className="constructor_inner" style={innerStyle}>
          {panels.map((panel) => {
            const ContentComponent = PanelRegistry[panel.type];
            if (!ContentComponent) return null;
            const id = String(panel.id);
            const displayName = panel.title ?? (PanelRegistry[panel.type]?.displayName ?? panel.type);

            return (
              <SmartPanelRenderer
                key={id}
                ContentComponent={ContentComponent}
                panel={panel}
                id={id}
                displayName={displayName}
                panelRefs={panelRefs}
                workspaceRef={workspaceRef}
                scale={scale}
                offset={offset}
                openContextMenu={openContextMenu}
                selection={selection}
                Panel={Panel}
              />
            );
          })}
        </div>

        <div ref={contextMenuRef} style={{ position: "absolute", left: 0, top: 0 }}>
          <ContextMenu
            data={{ ...contextMenu }}
            onClose={() => { setContextMenu((p) => ({ ...p, visible: false })); closeLocal(); }}
            selectedPanels={selection.selected}
            onRemoveSelected={selection.removeSelected}
            onCopyPanels={handleCopyPanels}
            onPastePanels={handlePastePanels}
			onRenamePanel={handleRenamePanel}
          />
        </div>

        {searchApi.searchOpen && (
          <div
            className="panel-search-overlay panel-search-overlay--frost"
            style={{
              position: "absolute", right: 18, top: 18, zIndex: 1200,
              minWidth: 320, maxWidth: 520,
              display: "flex", alignItems: "center", gap: 10,
              padding: "10px 12px", borderRadius: 12,
              backdropFilter: "blur(6px)", background: "rgba(255,255,255,0.06)",
              color: "#fff", boxShadow: "0 8px 28px rgba(0,0,0,0.45)",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <input
              ref={searchApi.searchInputRef}
              value={searchApi.searchQuery}
              onChange={(e) => searchApi.setSearchQuery(e.target.value)}
              placeholder="Search panels (name, type)..."
              style={{
                flex: 1, padding: "8px 10px", borderRadius: 8,
                border: "none", background: "transparent",
                color: "white", outline: "none", fontSize: 14,
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") searchApi.setSearchOpen(false);
                else if (e.key === "Enter") e.preventDefault();
              }}
            />
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <div style={{ fontSize: 13, opacity: 0.85, minWidth: 64, textAlign: "center" }}>
                {searchApi.matches.length === 0 ? "0/0" : `${searchApi.currentMatch + 1}/${searchApi.matches.length}`}
              </div>
              <button
                onClick={() => searchApi.goToMatch((searchApi.currentMatch === -1 ? 0 : searchApi.currentMatch) - 1)}
                style={{ width: 34, height: 34, borderRadius: 8, display: "inline-flex", alignItems: "center", justifyContent: "center", border: "none", background: "rgba(255,255,255,0.04)", cursor: "pointer" }}
                title="Previous (Shift+Enter)"
              >◀</button>
              <button
                onClick={() => searchApi.goToMatch((searchApi.currentMatch === -1 ? 0 : searchApi.currentMatch) + 1)}
                style={{ width: 34, height: 34, borderRadius: 8, display: "inline-flex", alignItems: "center", justifyContent: "center", border: "none", background: "rgba(255,255,255,0.04)", cursor: "pointer" }}
                title="Next (Enter)"
              >▶</button>
              <button
                onClick={() => { searchApi.setSearchOpen(false); searchApi.setSearchQuery(""); }}
                style={{ width: 34, height: 34, borderRadius: 8, display: "inline-flex", alignItems: "center", justifyContent: "center", border: "none", background: "transparent", color: "rgba(255,255,255,0.6)", cursor: "pointer" }}
                title="Close"
              >✕</button>
            </div>
          </div>
        )}

        {selectionRect && (
          <div
            className="selection-rect"
            style={{
              position: "absolute",
              left: Math.min(selectionRect.startX, selectionRect.endX),
              top: Math.min(selectionRect.startY, selectionRect.endY),
              width: Math.abs(selectionRect.endX - selectionRect.startX),
              height: Math.abs(selectionRect.endY - selectionRect.startY),
              border: "1px dashed #ffffff",
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              pointerEvents: "none", zIndex: 1000,
            }}
          />
        )}

      </div>
    </div>
  );
}

export default ConstructorApp;