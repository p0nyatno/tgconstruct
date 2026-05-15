// src/slices/historySlice.js
import { createSlice } from "@reduxjs/toolkit";

const HISTORY_LIMIT = 200;

const historySlice = createSlice({
  name: "history",
  initialState: {
    past: [],     // older snapshots
    future: [],   // for redo
    batching: 0   // counter: >0 means auto-recording is suppressed
  },
  reducers: {
    // push a snapshot to past and clear future (used for new user actions)
    push(state, action) {
      state.past.push(action.payload);
      if (state.past.length > HISTORY_LIMIT) {
        state.past.shift();
      }
      state.future = [];
    },
    // FIX: push to past WITHOUT clearing future (used by redo)
    pushToPast(state, action) {
      state.past.push(action.payload);
      if (state.past.length > HISTORY_LIMIT) {
        state.past.shift();
      }
    },
    // push an item to the beginning of future (used for undo)
    pushToFuture(state, action) {
      state.future.unshift(action.payload);
    },
    // remove last from past (used after moving it to future)
    popPast(state) {
      state.past.pop();
    },
    // remove first from future (used after moving it to past)
    popFuture(state) {
      state.future.shift();
    },
    // clear everything
    clear(state) {
      state.past = [];
      state.future = [];
      state.batching = 0;
    },

    // ── Batch suppression: while batching > 0 middleware won't auto-record ──
    startBatch(state) {
      state.batching += 1;
    },
    endBatch(state) {
      state.batching = Math.max(0, state.batching - 1);
    },

    // trigger actions; actual handling is implemented in middleware
    undo() { /* noop: middleware handles */ },
    redo() { /* noop: middleware handles */ }
  }
});

export const {
  push,
  pushToPast,
  pushToFuture,
  popPast,
  popFuture,
  clear,
  startBatch,
  endBatch,
  undo,
  redo
} = historySlice.actions;

export default historySlice.reducer;