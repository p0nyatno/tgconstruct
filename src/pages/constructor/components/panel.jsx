// FILE: src/pages/constructor/panel.jsx
// Production-ready version with icon support in header.
// Exec ports are absolutely positioned at panel edges (like data-port dots).
//
// Changelog (latest):
// - Fixed: plain click on header was selecting the panel via onSetSelected([id]).
//   Now only Ctrl/Shift+click toggles selection. Plain click is drag-only.

import React, {
  useRef,
  useEffect,
  useState,
  createContext,
  useMemo,
  forwardRef,
  useLayoutEffect,
  useCallback,
} from "react";
import { useSelector, useDispatch } from "react-redux";
import { setPanelPosition, setPanelSize } from "../slices/panelsSlice";
import { PanelIcon } from "./panelIcons";
import "../styles/panel.scss";

export const PanelContext = createContext(null);

const Panel = forwardRef(
  (
    {
      id,
      name,
      panelType,
      parentRef,
      scale,
      offset,
      openContextMenu,
      children,
      onClose = null,
      isSelected = false,
      selectedCount = 0,
      onToggleSelect = null,
      onSetSelected = null,
      onGroupDragStart = null,
    },
    forwardedRef
  ) => {
    const dispatch = useDispatch();
    const panel = useSelector((state) => state.panels.byId[id]);

    const panelRef = useRef(null);
    const mouseOffset = useRef({ x: 0, y: 0 });
    const isDragging = useRef(false);
    const suppressClickRef = useRef(false);

    const posRef = useRef({ x: panel?.x || 0, y: panel?.y || 0 });
    const [currentPos, setCurrentPos] = useState({
      x: panel?.x || 0,
      y: panel?.y || 0,
    });

    const resolvedType = panelType || panel?.type || "";

    // Sync from store when NOT dragging
    useEffect(() => {
      if (panel && !isDragging.current) {
        const newPos = { x: panel.x, y: panel.y };
        posRef.current = newPos;
        setCurrentPos(newPos);
      }
    }, [panel?.x, panel?.y]);

    // ── Panel size tracking with ResizeObserver ──
    useLayoutEffect(() => {
      const el = panelRef.current;
      if (!el) return;

      const reportSize = () => {
        dispatch(setPanelSize({ id, w: el.offsetWidth, h: el.offsetHeight }));
      };

      reportSize();

      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(reportSize);
        ro.observe(el);
        return () => ro.disconnect();
      }
    }, [dispatch, id]);

    // ── Stable refs for values used in drag handlers ──
    const scaleRef = useRef(scale);
    const offsetRef = useRef(offset);
    useEffect(() => { scaleRef.current = scale; }, [scale]);
    useEffect(() => { offsetRef.current = offset; }, [offset]);

    // ── DRAG ──
    const onMouseDown = useCallback(
      (e) => {
        if (e.button !== 0) return;
        e.preventDefault();

        if (e.ctrlKey || e.shiftKey) return;

        if (isSelected && selectedCount > 1 && typeof onGroupDragStart === "function") {
          suppressClickRef.current = true;
          onGroupDragStart(id, e);
          return;
        }

        isDragging.current = true;
        suppressClickRef.current = false;

		const parentRect = parentRef.current?.getBoundingClientRect();
		if (!parentRect) return;
		const s = scaleRef.current;
		const off = offsetRef.current;
		const mouseWorldX = (e.clientX - parentRect.left - off.x) / s;
		const mouseWorldY = (e.clientY - parentRect.top - off.y) / s;
		mouseOffset.current = {
			x: mouseWorldX - posRef.current.x,
			y: mouseWorldY - posRef.current.y,
		};
        document.body.style.cursor = "grabbing";
      },
      [id, isSelected, selectedCount, onGroupDragStart]
    );

    useEffect(() => {
      const onMouseMove = (e) => {
        if (!isDragging.current) return;

        const parentRect = parentRef.current?.getBoundingClientRect();
        if (!parentRect) return;

		const s = scaleRef.current;
		const off = offsetRef.current;
		const x = (e.clientX - parentRect.left - off.x) / s - mouseOffset.current.x;
		const y = (e.clientY - parentRect.top - off.y) / s - mouseOffset.current.y;

        posRef.current = { x, y };

        const el = panelRef.current;
        if (el) {
          el.style.transform = `translate(${x}px, ${y}px)`;
        }
      };

      const onMouseUp = (e) => {
        if (e.button !== 0) return;   // ← только ЛКМ завершает драг
  		if (!isDragging.current) return;
        isDragging.current = false;
        document.body.style.cursor = "";

        const pos = posRef.current;
        setCurrentPos(pos);
        dispatch(setPanelPosition({ id, x: pos.x, y: pos.y }));
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);

      return () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        if (isDragging.current) {
          isDragging.current = false;
          document.body.style.cursor = "";
        }
      };
    }, [id, dispatch, parentRef]);

    // ── CLICK: toggle selection (Ctrl/Shift only) ──
    const onHeaderClick = useCallback(
      (e) => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        // FIX: Only handle selection with modifier keys.
        // Plain click is for drag only — no selection change.
        if (typeof onToggleSelect === "function" && (e.ctrlKey || e.shiftKey)) {
          onToggleSelect(id);
        }
      },
      [id, onToggleSelect]
    );

    // ── PORT INJECTION ──
    const childrenWithPorts = useMemo(() => {
      let inputIndex = 0;
      let outputIndex = 0;

      return React.Children.map(children, (child) => {
        if (!React.isValidElement(child)) return child;

        const typeName = child.type?.displayName || child.type?.name || "";

        if (typeName === "NodeInput") {
          const portId = child.props.port || `in-${inputIndex}`;
          inputIndex++;
          return React.cloneElement(child, { portId, panelId: id });
        }
        if (typeName === "NodeOutput") {
          const portId = child.props.port || `out-${outputIndex}`;
          outputIndex++;
          return React.cloneElement(child, { portId, panelId: id });
        }
        if (typeName === "ExecInput") {
          return React.cloneElement(child, { portId: "exec-in", panelId: id });
        }
        if (typeName === "ExecOutput") {
          return React.cloneElement(child, { portId: "exec-out", panelId: id });
        }
        if (typeof child.type === "string") return child;
        return React.cloneElement(child, { panelId: id });
      });
    }, [children, id]);

    // Separate exec ports from content
    const { execInputs, execOutputs, contentChildren } = useMemo(() => {
      const ei = [];
      const eo = [];
      const cc = [];
      React.Children.forEach(childrenWithPorts, (child) => {
        if (!React.isValidElement(child)) { cc.push(child); return; }
        const tn = child.type?.displayName || child.type?.name || "";
        if (tn === "ExecInput") ei.push(child);
        else if (tn === "ExecOutput") eo.push(child);
        else cc.push(child);
      });
      return { execInputs: ei, execOutputs: eo, contentChildren: cc };
    }, [childrenWithPorts]);

    return (
      <PanelContext.Provider value={{ panelRef, id }}>
        <div
          className={`constructor_panel${isSelected ? " selected" : ""}`}
          ref={(node) => {
            panelRef.current = node;
            if (typeof forwardedRef === "function") forwardedRef(node);
            else if (forwardedRef) forwardedRef.current = node;
          }}
          data-panel-id={id}
          onContextMenu={(e) =>
            openContextMenu?.(e, { type: "panel", target: { id } })
          }
          style={{
            transform: `translate(${currentPos.x}px, ${currentPos.y}px)`,
          }}
        >
          {/* ── Exec ports — absolutely positioned at panel edges ── */}
          {execInputs.length > 0 && (
            <div className="cpanel__exec cpanel__exec--in">
              {execInputs}
            </div>
          )}
          {execOutputs.length > 0 && (
            <div className="cpanel__exec cpanel__exec--out">
              {execOutputs}
            </div>
          )}

          {/* ── Header ── */}
          <div
            className="cpanel__header"
            onMouseDown={onMouseDown}
            onClick={onHeaderClick}
            role="button"
            tabIndex={0}
            aria-label={`Panel header ${name}`}
          >
            <div className="cpanel__header-left">
              {resolvedType && (
                <span className="cpanel__header-icon">
                  <PanelIcon type={resolvedType} size={14} />
                </span>
              )}
              <span className="cpanel__header-title">{name}</span>
            </div>
          </div>

          {/* ── Body ── */}
          <div className="cpanel__body">
            {contentChildren}
          </div>
        </div>
      </PanelContext.Provider>
    );
  }
);

Panel.displayName = "Panel";

export default Panel;