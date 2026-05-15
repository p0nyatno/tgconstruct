import React, { createContext, useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  addConnection as addConnectionAction,
  removeConnection as removeConnectionAction
} from '../slices/panelsSlice';

export const GraphContext = createContext(null);

export function GraphProvider({ children }) {
  const dispatch = useDispatch();
  // DON'T return a new [] default inside selector — return the store value (or undefined)
  const connections = useSelector(state => state.panels?.connections);
  const [dragLink, setDragLink] = useState(null);

  const addConnection = useCallback(({ from, to }) => {
    dispatch(addConnectionAction({ from, to }));
  }, [dispatch]);

  const removeConnection = useCallback(({ from, to }) => {
    dispatch(removeConnectionAction({ from, to }));
  }, [dispatch]);

  const removeConnectionsByPanel = useCallback((panelId) => {
    (connections ?? []).forEach(c => {
      if (c.from.panelId === panelId || c.to.panelId === panelId) {
        dispatch(removeConnectionAction({ from: c.from, to: c.to }));
      }
    });
  }, [connections, dispatch]);

  const removeConnectionByPort = useCallback((panelId, portId) => {
    (connections ?? []).forEach(c => {
      if (
        (c.from.panelId === panelId && c.from.portId === portId) ||
        (c.to.panelId === panelId && c.to.portId === portId)
      ) {
        dispatch(removeConnectionAction({ from: c.from, to: c.to }));
      }
    });
  }, [connections, dispatch]);


useEffect(() => {
  const onMouseUp = (e) => {
    if (e.button !== 0) return;
    if (!dragLink) return;

    // Walk up DOM to find the port element
    let el = document.elementFromPoint(e.clientX, e.clientY);
    const portIdPattern = /^(exec-)?(input|output)-/;
    while (el && !portIdPattern.test(el.id || '')) {
      el = el.parentElement;
    }
    if (!el) {
      setDragLink(null);
      return;
    }

    // ── FIX: Get panelId from data attribute, not by splitting hyphens ──
    const panelEl = el.closest?.('[data-panel-id]');
    const panelId = panelEl?.getAttribute('data-panel-id');
    if (!panelId) {
      setDragLink(null);
      return;
    }

    // Determine prefix
    const elId = el.id;
    let prefix;
    if (elId.startsWith('exec-input-'))       prefix = 'exec-input-';
    else if (elId.startsWith('exec-output-')) prefix = 'exec-output-';
    else if (elId.startsWith('input-'))       prefix = 'input-';
    else if (elId.startsWith('output-'))      prefix = 'output-';
    else {
      setDragLink(null);
      return;
    }

    const isExec = prefix.startsWith('exec-');
    const kind = prefix.includes('input') ? 'input' : 'output';

    // ── FIX: Extract portId by stripping "prefix + panelId + -" ──
    const afterPrefix = elId.slice(prefix.length); // "panelId-portId"
    const portId = afterPrefix.startsWith(panelId + '-')
      ? afterPrefix.slice(panelId.length + 1)
      : afterPrefix;

    if (!portId) {
      setDragLink(null);
      return;
    }

    // Don't connect panel to itself
    if (dragLink.panelId === panelId) {
      setDragLink(null);
      return;
    }

    const dragged = {
      panelId: dragLink.panelId,
      portId: dragLink.portId,
    };

    const target = {
      panelId,
      portId,
    };

    const from = dragLink.direction === 'out' ? dragged : target;
    const to   = dragLink.direction === 'out' ? target : dragged;

    const connType = (dragLink.portType === 'exec' || isExec) ? 'exec' : null;

    dispatch(addConnectionAction({ from, to, type: connType }));
    setDragLink(null);
  };

  window.addEventListener('mouseup', onMouseUp);
  return () => window.removeEventListener('mouseup', onMouseUp);
}, [dragLink, dispatch]);

  return (
    <GraphContext.Provider value={{
      dragLink,
      setDragLink,
      connections,
      addConnection,
      removeConnection,
      removeConnectionsByPanel,
      removeConnectionByPort
    }}>
      {children}
    </GraphContext.Provider>
  );
}
