import React, { useContext, useRef, useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { removePanel as removePanelAction } from "../slices/panelsSlice";
import { GraphContext } from "./graphcontext";
import "../styles/contextMenu.scss";
import { undo as historyUndo, redo as historyRedo } from "../slices/historySlice";

/* ── Icons ── */
function IconCopy() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="9" y="9" width="9" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="4" y="4" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
function IconPaste() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M19 7h-4.18A3 3 0 0 0 11 4H9a2 2 0 0 0-2 2v1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="7" y="9" width="10" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
function IconUndo() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M9 14L4 9l5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 20a9 9 0 0 0-11-11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconRedo() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M15 14l5-5-5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 20a9 9 0 0 1 11-11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconEdit() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M3 21l3-1 11-11 1-3-3 1L4 20z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconTrash() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <polyline points="3 6 5 6 21 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ContextMenu({
  data,
  onClose,
  onRemovePanel,
  onRenamePanel,
  selectedPanels = [],
  onRemoveSelected,
  onCopyPanels,
  onPastePanels,
}) {
  const dispatch = useDispatch();
  const { removeConnectionsByPanel } = useContext(GraphContext) || {};
  const menuRef = useRef(null);

  const [internalData, setInternalData] = useState(null);
  const resolvedData = data ?? internalData;
  const { x = 0, y = 0, type = "workspace", target } = resolvedData || {};

  const [pos, setPos] = useState({ left: x, top: y });
  const [visibleLocal, setVisibleLocal] = useState(false);
  const [focusIdx, setFocusIdx] = useState(-1);

  // ── Internal context menu (if no external `data` prop) ──
  useEffect(() => {
    if (data) return;

    const onContext = (e) => {
      e.preventDefault();
      setInternalData({ visible: true, x: e.clientX, y: e.clientY, type: "workspace" });
    };
    const onClick = (e) => {
      if (!menuRef.current?.contains(e.target)) setInternalData(null);
    };

    window.addEventListener("contextmenu", onContext);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("contextmenu", onContext);
      window.removeEventListener("click", onClick);
    };
  }, [data]);

  // ── Position & visibility ──
  useEffect(() => {
    if (!resolvedData?.visible) {
      setVisibleLocal(false);
      setFocusIdx(-1);
      return;
    }

    setPos({ left: x, top: y });
    setVisibleLocal(false);

    const id = requestAnimationFrame(() => {
      const el = menuRef.current;
      if (!el) { setVisibleLocal(true); return; }
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let left = x;
      let top = y;
      if (rect.right > vw) left = Math.max(8, vw - rect.width - 8);
      if (rect.bottom > vh) top = Math.max(8, vh - rect.height - 8);
      setPos({ left, top });
      setVisibleLocal(true);
    });

    return () => cancelAnimationFrame(id);
  }, [resolvedData, x, y]);

  // ── Keyboard navigation ──
  useEffect(() => {
    if (!resolvedData?.visible) return;

    const onKey = (e) => {
      const buttons = menuRef.current?.querySelectorAll("button[data-menu-item]") ?? [];
      if (e.key === "Escape") {
        onClose?.();
        setInternalData(null);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = Math.min(focusIdx + 1, buttons.length - 1);
        setFocusIdx(next);
        buttons[next]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = Math.max(focusIdx - 1, 0);
        setFocusIdx(prev);
        buttons[prev]?.focus();
      } else if (e.key === "Enter" && focusIdx >= 0) {
        buttons[focusIdx]?.click();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [resolvedData, focusIdx, onClose]);

  if (!resolvedData?.visible) return null;

  const menuStyle = {
    left: pos.left,
    top: pos.top,
    opacity: visibleLocal ? 1 : 0,
    pointerEvents: visibleLocal ? "auto" : "none",
    transition: "opacity 120ms ease",
  };

  // ── Panel menu ──
  if (type === "panel") {
    const selCount = selectedPanels.length;

    const handleCopy = () => {
      const ids = selCount > 1 ? selectedPanels : [target?.id].filter(Boolean);
      onCopyPanels?.(ids);
    };

	const handleRename = () => {
      const id = target?.id;
      if (!id) return;
      onRenamePanel?.(id);
    };

    const handlePaste = () => {
      onPastePanels?.();
    };

    const handleRemove = () => {
      const id = target?.id;
      if (!id) return;
      onRemovePanel ? onRemovePanel(id) : dispatch(removePanelAction(id));
      onClose?.();
    };

    const items = selCount > 1
      ? [
          { id: "copy", label: "Скопировать", icon: <IconCopy />, onClick: handleCopy },
          { id: "paste", label: "Вставить", icon: <IconPaste />, onClick: handlePaste },
          { id: "sep" },
          { id: "remove-many", label: `Удалить (${selCount})`, danger: true, onClick: onRemoveSelected },
        ]
      : [
		  { id: "rename", label: "Переименовать", icon: <IconEdit />, onClick: handleRename },
          { id: "copy", label: "Скопировать", icon: <IconCopy />, onClick: handleCopy },
          { id: "paste", label: "Вставить", icon: <IconPaste />, onClick: handlePaste },
          { id: "sep" },
          { id: "remove", label: "Удалить", icon: <IconTrash />, danger: true, onClick: handleRemove },
        ];

    return (
      <div
        ref={menuRef}
        className="context-menu notion minimal"
        style={menuStyle}
        role="menu"
        aria-label="Panel context menu"
      >
        <div className="cm-section-label">Панель</div>
        {items.map((it, idx) => {
          if (it.id === "sep") return <div key={idx} className="cm-divider" />;
          return (
            <button
              key={it.id}
              data-menu-item
              role="menuitem"
              tabIndex={0}
              className={`cm-btn ${it.danger ? "danger" : ""}`}
              onClick={() => { it.onClick?.(); onClose?.(); }}
              onMouseEnter={() => setFocusIdx(idx)}
            >
              <span className="cm-icon" aria-hidden>{it.icon ?? <IconEdit />}</span>
              <span className="cm-label">{it.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  // ── Workspace menu ──
  const workspaceItems = [
    { id: "paste", label: "Вставить", icon: <IconPaste />, onClick: () => onPastePanels?.() },
    { id: "sep" },
    { id: "undo", label: "Отменить", icon: <IconUndo />, onClick: () => dispatch(historyUndo()) },
    { id: "redo", label: "Повторить", icon: <IconRedo />, onClick: () => dispatch(historyRedo()) },
  ];

  return (
    <div
      ref={menuRef}
      className="context-menu notion minimal"
      style={menuStyle}
      role="menu"
      aria-label="Workspace context menu"
    >
      <div className="cm-section-label">Рабочая область</div>
      {workspaceItems.map((it, idx) => {
        if (it.id === "sep") return <div key={idx} className="cm-divider" />;
        return (
          <button
            key={it.id}
            data-menu-item
            role="menuitem"
            tabIndex={0}
            className="cm-btn"
            onClick={() => { it.onClick?.(); onClose?.(); }}
            onMouseEnter={() => setFocusIdx(idx)}
          >
            <span className="cm-icon" aria-hidden>{it.icon}</span>
            <span className="cm-label">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}