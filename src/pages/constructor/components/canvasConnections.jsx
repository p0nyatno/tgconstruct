import React, { useRef, useEffect, useContext, useState, useMemo, useCallback } from "react";
import { useSelector } from "react-redux";
import { GraphContext } from "./graphcontext";

// FIX: Stable empty references to avoid new object/array on every selector call
const EMPTY_CONNECTIONS = [];
const EMPTY_PANELS_MAP = {};

export default function CanvasConnections({
  workspaceRef,
  scale = 1,
  offset = { x: 0, y: 0 },
  gridColor = "#2b2b3b69",
  gridLineWidth = 1,
  gridSize = 20,
  minCpWorld = 50,
  maxCpWorld = 300,
  cpFactor = 0.25,
  execConnectionColor = "#57c4e5",
  execConnectionWidth = 3,
  dataConnectionColor = "#1759d9",
  dataConnectionWidth = 2,
  arrowSize = 10,
  previewOpacity = 0.8,
  arrowGap = 8,
}) {
  const canvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const rafRef = useRef(null);
  const hoveredRef = useRef(null);
  const mousePosRef = useRef({ x: 0, y: 0 }); // FIX: ref instead of state
  const needsResizeRef = useRef(true);

  const { dragLink, setDragLink, removeConnection } = useContext(GraphContext);
  const connections = useSelector((state) => state.panels?.connections);

  // FIX: Stable reference — avoid creating `[]` on every render when null
  const safeConnections = useMemo(
    () => connections ?? EMPTY_CONNECTIONS,
    [connections]
  );

  // FIX: Use stable EMPTY_PANELS_MAP instead of `?? {}` which creates new object every render.
  // Also simplified: your state shape is always `state.panels.byId`, no need for fallback chain.
  const panelsMapRaw = useSelector(
    (state) => state.panels?.byId ?? EMPTY_PANELS_MAP
  );

  // FIX: Caches persisted across renders via refs (cleared when connections change)
  const panelNameCacheRef = useRef(Object.create(null));
  const portNameCacheRef = useRef(Object.create(null));

  // Clear caches when panel data changes
  useEffect(() => {
    panelNameCacheRef.current = Object.create(null);
    portNameCacheRef.current = Object.create(null);
  }, [panelsMapRaw]);

  // State only for external consumers (e.g., cursor style)
  const [hoveredConnection, setHoveredConnection] = useState(null);

  // ── Mouse tracking via ref (no re-renders) ──
  useEffect(() => {
    const handler = (e) => {
      mousePosRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);

  // ── Resize via ResizeObserver (not per-frame) ──
  useEffect(() => {
    const node = workspaceRef.current;
    if (!node) return;

    needsResizeRef.current = true;

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      needsResizeRef.current = true;
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, [workspaceRef]);

  // ── Connection click/drag handler ──
  useEffect(() => {
    const onMouseDown = (e) => {
      if (e.button !== 0) return;
      const c = hoveredRef.current;
      if (!c) return;

      // Don't intercept clicks on interactive elements
      try {
        const topEl = document.elementFromPoint(e.clientX, e.clientY);
        if (topEl) {
          const interactiveSelector =
            "button, a[href], input, textarea, select, [role='button'], " +
            "[tabindex]:not([tabindex='-1']), .executor-button";
          if (topEl.closest?.(interactiveSelector)) return;
        }
      } catch {
        return; // safety: don't block clicks on error
      }

      try {
        e.preventDefault();
        e.stopImmediatePropagation();
      } catch { /* ignore */ }

      removeConnection?.({ from: c.from, to: c.to });
      setDragLink?.({
        panelId: c.from.panelId,
        portId: c.from.portId,
        portType: c.type === "exec" ? "exec" : "data",
        direction: "out",
      });
    };

    window.addEventListener("mousedown", onMouseDown);
    return () => window.removeEventListener("mousedown", onMouseDown);
  }, [removeConnection, setDragLink]);

  // ── Helper: get panel by id ──
  const getPanelById = useCallback(
    (panelId) => {
      if (!panelsMapRaw) return null;
      // panelsMapRaw is always state.panels.byId — a plain object keyed by panel id
      return panelsMapRaw[panelId] ?? null;
    },
    [panelsMapRaw]
  );

  // ── Main render loop ──
  useEffect(() => {
    const canvas = canvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!canvas || !overlayCanvas) return;

    const ctx = canvas.getContext("2d");
    const overlayCtx = overlayCanvas.getContext("2d");
    let mounted = true;

    // ── Local helpers (closured over props) ──

    function resizeCanvasIfNeeded() {
      if (!needsResizeRef.current) return;
      needsResizeRef.current = false;

      const rect = workspaceRef.current?.getBoundingClientRect();
      if (!rect) return;
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      const cssW = `${rect.width}px`;
      const cssH = `${rect.height}px`;

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        canvas.style.width = cssW;
        canvas.style.height = cssH;
      }
      if (overlayCanvas.width !== w || overlayCanvas.height !== h) {
        overlayCanvas.width = w;
        overlayCanvas.height = h;
        overlayCanvas.style.width = cssW;
        overlayCanvas.style.height = cssH;
      }
    }

    function drawGrid(ctx, dpr) {
      ctx.save();
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = gridLineWidth * dpr;
      const effectiveGridSize = gridSize * scale * dpr;
      if (effectiveGridSize < 2) { ctx.restore(); return; } // skip if grid too small
      const offsetX = ((-offset.x * dpr) % effectiveGridSize + effectiveGridSize) % effectiveGridSize;
      const offsetY = ((-offset.y * dpr) % effectiveGridSize + effectiveGridSize) % effectiveGridSize;
      for (let x = -offsetX; x <= canvas.width; x += effectiveGridSize) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, canvas.height);
        ctx.stroke();
      }
      for (let y = -offsetY; y <= canvas.height; y += effectiveGridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(canvas.width, y + 0.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawFlatRightArrow(ctx, tipX, tipY, size) {
      const half = size / 2;
      const baseX = tipX - size;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(baseX, tipY - half);
      ctx.lineTo(baseX, tipY + half);
      ctx.closePath();
      ctx.fill();
    }

    function getBezierParams(c, rect, dpr) {
      const fromEl =
        c.type === "exec"
          ? document.getElementById(`exec-output-${c.from.panelId}-${c.from.portId}`)
          : document.getElementById(`output-${c.from.panelId}-${c.from.portId}`);
      const toEl =
        c.type === "exec"
          ? document.getElementById(`exec-input-${c.to.panelId}-${c.to.portId}`)
          : document.getElementById(`input-${c.to.panelId}-${c.to.portId}`);
      if (!fromEl || !toEl) return null;

      const fromRect = fromEl.getBoundingClientRect();
      const toRect = toEl.getBoundingClientRect();

      const fx = (fromRect.left + fromRect.width / 2 - rect.left) * dpr;
      const fy = (fromRect.top + fromRect.height / 2 - rect.top) * dpr;
      const tx = (toRect.left + toRect.width / 2 - rect.left) * dpr;
      const ty = (toRect.top + toRect.height / 2 - rect.top) * dpr;

      const distDevice = Math.hypot(tx - fx, ty - fy);
      if (distDevice === 0) return null;

      const distWorld = distDevice / (dpr * Math.max(0.0001, scale));
      const cpWorldClamped = Math.min(Math.max(distWorld * cpFactor, minCpWorld), maxCpWorld);
      let absCpDevice = Math.min(cpWorldClamped * scale * dpr, distDevice / 2);

      const gapDevice = Math.min(arrowGap * scale * dpr, Math.max(0, distDevice - 4));
      const tipX = tx - gapDevice;
      const tipY = ty;

      const insetFromTip = Math.min(arrowSize * dpr * 0.7, Math.max(1, gapDevice - 1), distDevice * 0.4);
      const dirSign = Math.sign(tx - fx) || 1;
      let strokeEndX = tipX - insetFromTip * dirSign;
      strokeEndX = Math.max(Math.min(fx, tipX) + 1, Math.min(strokeEndX, Math.max(fx, tipX) - 1));

      const lineWidth = (c.type === "exec" ? execConnectionWidth : dataConnectionWidth) * dpr;
      const color = c.type === "exec" ? execConnectionColor : dataConnectionColor;

      return {
        fx, fy, tx, ty, tipX, tipY, strokeEndX,
        signedCp: absCpDevice, lineWidth, color,
        effectiveArrowSize: arrowSize * dpr, dirSign,
      };
    }

    function drawConnections(ctx, dpr, rect) {
      for (const c of safeConnections) {
        const p = getBezierParams(c, rect, dpr);
        if (!p) continue;
        const { fx, fy, tipY, strokeEndX, signedCp, lineWidth, color, effectiveArrowSize, tipX } = p;
        const isHovered = hoveredRef.current === c;

        ctx.save();
        ctx.lineCap = "butt";

        if (isHovered) {
          ctx.strokeStyle = color;
          ctx.lineWidth = lineWidth + 6 * dpr;
          ctx.globalAlpha = 0.15;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.bezierCurveTo(fx + signedCp, fy, strokeEndX - signedCp, tipY, strokeEndX, tipY);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.bezierCurveTo(fx + signedCp, fy, strokeEndX - signedCp, tipY, strokeEndX, tipY);
        ctx.stroke();
        drawFlatRightArrow(ctx, tipX, tipY, effectiveArrowSize);

        if (isHovered) {
          ctx.save();
          ctx.lineWidth = Math.max(1.5 * dpr, 2);
          ctx.strokeStyle = "rgba(255,255,255,0.9)";
          const base = tipX - effectiveArrowSize;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(base, tipY - effectiveArrowSize / 2);
          ctx.lineTo(base, tipY + effectiveArrowSize / 2);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      }
    }

    function drawDragPreview(ctx, dpr, rect) {
      if (!dragLink) return;
      const fromEl =
        dragLink.portType === "exec"
          ? document.getElementById(`exec-output-${dragLink.panelId}-${dragLink.portId}`)
          : document.getElementById(`output-${dragLink.panelId}-${dragLink.portId}`);
      if (!fromEl) return;

      const mp = mousePosRef.current;
      const fromRect = fromEl.getBoundingClientRect();
      const fx = (fromRect.left + fromRect.width / 2 - rect.left) * dpr;
      const fy = (fromRect.top + fromRect.height / 2 - rect.top) * dpr;
      const mx = (mp.x - rect.left) * dpr;
      const my = (mp.y - rect.top) * dpr;

      const distDevice = Math.hypot(mx - fx, my - fy);
      if (distDevice === 0) return;

      const distWorld = distDevice / (dpr * Math.max(0.0001, scale));
      const cpWorldClamped = Math.min(Math.max(distWorld * cpFactor, minCpWorld), maxCpWorld);
      let absCpDevice = Math.min(cpWorldClamped * scale * dpr, distDevice / 2);

      const gapDevice = Math.min(arrowGap * scale * dpr, Math.max(0, distDevice - 4));
      const tipX = mx - gapDevice;
      const tipY = my;
      const insetFromTip = Math.min(arrowSize * dpr * 0.7, Math.max(1, gapDevice - 1), distDevice * 0.4);
      const dirSign = Math.sign(mx - fx) || 1;
      let strokeEndX = tipX - insetFromTip * dirSign;
      strokeEndX = Math.max(Math.min(fx, tipX) + 1, Math.min(strokeEndX, Math.max(fx, tipX) - 1));

      const previewColor = dragLink.portType === "exec"
        ? execConnectionColor
        : `rgba(23,89,217,${previewOpacity})`;

      ctx.save();
      ctx.lineCap = "butt";
      ctx.strokeStyle = previewColor;
      ctx.fillStyle = previewColor;
      ctx.lineWidth = (dragLink.portType === "exec" ? execConnectionWidth : dataConnectionWidth) * dpr;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.bezierCurveTo(fx + absCpDevice, fy, strokeEndX - absCpDevice, tipY, strokeEndX, tipY);
      ctx.stroke();
      drawFlatRightArrow(ctx, tipX, tipY, arrowSize * dpr);
      ctx.restore();
    }

    function checkHover(mx, my, rect, dpr) {
      for (const c of safeConnections) {
        const p = getBezierParams(c, rect, dpr);
        if (!p) continue;
        const { fx, fy, tipY, strokeEndX, signedCp, lineWidth, effectiveArrowSize, tipX } = p;

        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.bezierCurveTo(fx + signedCp, fy, strokeEndX - signedCp, tipY, strokeEndX, tipY);
        ctx.lineWidth = Math.max(lineWidth * 6, 12);
        if (ctx.isPointInStroke(mx, my)) return c;

        ctx.beginPath();
        const half = effectiveArrowSize / 2 + 4 * dpr;
        const baseX = tipX - effectiveArrowSize - 2 * dpr;
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(baseX, tipY - half);
        ctx.lineTo(baseX, tipY + half);
        ctx.closePath();
        if (ctx.isPointInPath(mx, my)) return c;
      }
      return null;
    }

    function getPanelName(panelId) {
      const cache = panelNameCacheRef.current;
      if (cache[panelId]) return cache[panelId];
      const p = getPanelById(panelId);
      const name = (p && (p.title || p.data?.title || p.name || p.label)) ?? String(panelId);
      cache[panelId] = name;
      return name;
    }

    function getPortName(panelId, portId) {
      const cacheKey = `${panelId}::${portId}`;
      const cache = portNameCacheRef.current;
      if (cache[cacheKey]) return cache[cacheKey];

      if (String(portId).startsWith("exec")) {
        const label = String(portId).includes("in") ? "Exec In" : "Exec Out";
        cache[cacheKey] = label;
        return label;
      }

      const panel = getPanelById(panelId);
      if (panel) {
        const data = panel.data ?? panel;
        const idxMatch = String(portId).match(/^(in|out)-(\d+)$/);
        if (idxMatch) {
          const side = idxMatch[1];
          const idx = Number(idxMatch[2]);
          const arr = side === "in" ? (data.inputs ?? data.in) : (data.outputs ?? data.out);
          if (Array.isArray(arr) && arr[idx]) {
            const lbl = arr[idx].label ?? arr[idx].title ?? arr[idx].name ?? arr[idx].text;
            if (lbl) { cache[cacheKey] = String(lbl); return String(lbl); }
          }
        }
      }

      // Fallback: DOM lookup (only once, then cached)
      if (typeof document !== "undefined") {
        const prefixes = ["input-", "output-", "exec-input-", "exec-output-", "port-"];
        for (const prefix of prefixes) {
          try {
            const el = document.getElementById(`${prefix}${panelId}-${portId}`);
            if (!el) continue;
            const attr = el.getAttribute("data-port-label") || el.getAttribute("aria-label") || el.getAttribute("title");
            if (attr?.trim()) { cache[cacheKey] = attr.trim(); return attr.trim(); }
          } catch { /* ignore */ }
        }
      }

      cache[cacheKey] = String(portId);
      return String(portId);
    }

    function drawTooltip(overlayCtx, rect, dpr) {
      overlayCtx.setTransform(1, 0, 0, 1, 0, 0);
      overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

      const c = hoveredRef.current;
      if (!c) return;

      const mp = mousePosRef.current;
      const mx = (mp.x - rect.left) * dpr;
      const my = (mp.y - rect.top) * dpr;

      const line1 = `${getPanelName(c.from.panelId)} → ${getPanelName(c.to.panelId)}`;
      const line2 = `${getPortName(c.from.panelId, c.from.portId)} → ${getPortName(c.to.panelId, c.to.portId)}`;

      const padding = 6 * dpr;
      const gap = 10 * dpr;
      const fontLarge = Math.max(10, 12 * dpr);
      const fontSmall = Math.max(9, 10 * dpr);

      overlayCtx.save();
      overlayCtx.font = `bold ${fontLarge}px sans-serif`;
      const w1 = overlayCtx.measureText(line1).width;
      overlayCtx.font = `${fontSmall}px sans-serif`;
      const w2 = overlayCtx.measureText(line2).width;
      const width = Math.max(w1, w2) + padding * 2;
      const height = fontLarge + fontSmall + padding * 2 - 2 * dpr;

      let x = mx + 12 * dpr;
      let y = my - gap - height;
      x = Math.max(4 * dpr, Math.min(x, overlayCanvas.width - width - 4 * dpr));
      y = Math.max(4 * dpr, Math.min(y, overlayCanvas.height - height - 4 * dpr));

      const r = 6 * dpr;
      overlayCtx.fillStyle = "rgba(0,0,0,0.75)";
      overlayCtx.beginPath();
      overlayCtx.moveTo(x + r, y);
      overlayCtx.arcTo(x + width, y, x + width, y + height, r);
      overlayCtx.arcTo(x + width, y + height, x, y + height, r);
      overlayCtx.arcTo(x, y + height, x, y, r);
      overlayCtx.arcTo(x, y, x + width, y, r);
      overlayCtx.closePath();
      overlayCtx.fill();

      overlayCtx.fillStyle = "#fff";
      overlayCtx.textBaseline = "top";
      overlayCtx.font = `bold ${fontLarge}px sans-serif`;
      overlayCtx.fillText(line1, x + padding, y + padding - dpr);
      overlayCtx.font = `${fontSmall}px sans-serif`;
      overlayCtx.fillText(line2, x + padding, y + padding - dpr + fontLarge);
      overlayCtx.restore();
    }

    // ── Render loop ──
    function render() {
      if (!mounted) return;

      const rect = workspaceRef.current?.getBoundingClientRect();
      if (!rect) {
        rafRef.current = requestAnimationFrame(render);
        return;
      }

      const dpr = window.devicePixelRatio || 1;

      // FIX: Only resize when flagged by ResizeObserver
      resizeCanvasIfNeeded();

      // Main layer: grid + connections + preview
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawGrid(ctx, dpr);
      drawConnections(ctx, dpr, rect);
      drawDragPreview(ctx, dpr, rect);

      // Hover detection
      const mp = mousePosRef.current;
      const mx = (mp.x - rect.left) * dpr;
      const my = (mp.y - rect.top) * dpr;
      const found = checkHover(mx, my, rect, dpr);

      if (found !== hoveredRef.current) {
        hoveredRef.current = found;
        // FIX: Batch state update — only when hover actually changes
        setHoveredConnection(found);
      }

      try { window.__isPointerOverConnection = !!found; } catch { /* ignore */ }

      // Overlay: tooltip
      drawTooltip(overlayCtx, rect, dpr);

      rafRef.current = requestAnimationFrame(render);
    }

    render();

    return () => {
      mounted = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      try { window.__isPointerOverConnection = false; } catch { /* ignore */ }
    };
    // FIX: mousePos is NOT in deps — read via ref inside RAF.
    // This prevents effect teardown+setup on every mouse move.
  }, [
    safeConnections,
    dragLink,
    scale,
    offset,
    gridColor, gridLineWidth, gridSize,
    minCpWorld, maxCpWorld, cpFactor,
    execConnectionColor, execConnectionWidth,
    dataConnectionColor, dataConnectionWidth,
    arrowSize, previewOpacity, arrowGap,
    getPanelById, workspaceRef,
  ]);

  return (
    <>
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          top: 0, left: 0,
          width: "100%", height: "100%",
          pointerEvents: "none",
        }}
      />
      <canvas
        ref={overlayCanvasRef}
        style={{
          position: "absolute",
          top: 0, left: 0,
          width: "100%", height: "100%",
          pointerEvents: "none",
          zIndex: 1000,
        }}
      />
    </>
  );
}