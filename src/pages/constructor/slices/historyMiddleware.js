// src/middleware/historyMiddleware.js
import { push, pushToPast, pushToFuture, popPast, popFuture, undo, redo } from "../slices/historySlice";
import { loadState as loadPanelsState } from "../slices/panelsSlice";

export default function historyMiddleware() {
  return ({ getState, dispatch }) => (next) => (action) => {
    // === UNDO ===
    if (action && action.type === undo.type) {
      const state = getState();
      const past = state.history?.past ?? [];
      if (past.length === 0) return; // nothing to undo

      const prevSnapshot = past[past.length - 1];
      const currentSnapshot = JSON.parse(JSON.stringify(state.panels || {}));

      // move current into future and remove last past entry
      dispatch(pushToFuture(currentSnapshot));
      dispatch(popPast());

      // apply previous snapshot (skip recording)
      dispatch({ ...loadPanelsState(prevSnapshot), meta: { skipHistory: true } });
      return;
    }

    // === REDO ===
    if (action && action.type === redo.type) {
      const state = getState();
      const future = state.history?.future ?? [];
      if (future.length === 0) return; // nothing to redo

      const nextSnapshot = future[0];
      const currentSnapshot = JSON.parse(JSON.stringify(state.panels || {}));

      // FIX: use pushToPast instead of push — push clears future[], breaking multi-step redo
      dispatch(pushToPast(currentSnapshot));
      dispatch(popFuture());

      // apply next snapshot (skip recording)
      dispatch({ ...loadPanelsState(nextSnapshot), meta: { skipHistory: true } });
      return;
    }

    // === RECORD SNAPSHOT BEFORE panels-affecting actions ===
    try {
      const skip = action?.meta?.skipHistory;
      const isPanelsAction = typeof action?.type === "string" && action.type.startsWith("panels/");
      const isLoadStateAction = action?.type === loadPanelsState.type;

      // FIX: Also check batching flag — when active, suppress auto-recording
      const isBatching = (getState().history?.batching ?? 0) > 0;

      if (!skip && !isBatching && isPanelsAction && !isLoadStateAction) {
        const snapshot = JSON.parse(JSON.stringify(getState().panels || {}));
        dispatch(push(snapshot));
      }
    } catch (err) {
      // never break the app due to snapshot errors
      console.warn("historyMiddleware snapshot failed", err);
    }

    return next(action);
  };
}