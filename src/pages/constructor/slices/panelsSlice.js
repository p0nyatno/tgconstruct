// src/pages/constructor/slices/panelsSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  byId: {},
  allIds: [],
  connections: []
};

const panelsSlice = createSlice({
  name: 'panels',
  initialState,
  reducers: {
    addPanel(state, action) {
      const panel = action.payload;
      if (!panel || panel.id == null) return;
      const id = String(panel.id);
      state.byId[id] = {
        ...panel,
        id,
        data: panel.data ?? {}
      };
      if (!state.allIds.includes(id)) state.allIds.push(id);
    },

    setPanelPosition(state, action) {
      const { id, x, y } = action.payload;
      const pid = String(id);
      if (state.byId[pid]) {
        state.byId[pid].x = x;
        state.byId[pid].y = y;
      }
    },

	setPanelSize(state, action) {
		const { id, w, h } = action.payload;
		const pid = String(id);
		if (state.byId[pid]) {
			state.byId[pid].w = w;
			state.byId[pid].h = h;
		}
	},

	setPanelTitle(state, action) {
      const { id, title } = action.payload;
      const pid = String(id);
      if (state.byId[pid]) {
        state.byId[pid].title = title;
      }
    },


    updatePanelData(state, action) {
      const { id, field, value } = action.payload;
      const pid = String(id);
      const panel = state.byId[pid];
      if (!panel) return;
      if (!panel.data || typeof panel.data !== 'object') panel.data = {};
      panel.data[field] = value;
    },

    removePanel(state, action) {
      const id = String(action.payload);
      delete state.byId[id];
      state.allIds = state.allIds.filter(pid => String(pid) !== id);
      state.connections = state.connections.filter(
        c => !(c?.from?.panelId === id || c?.to?.panelId === id)
      );
    },

    addConnection(state, action) {
      const { from, to } = action.payload;
      if (!from || !to) return;
      const exists = state.connections.some(c =>
        c.from.panelId === from.panelId &&
        c.from.portId === from.portId &&
        c.to.panelId === to.panelId &&
        c.to.portId === to.portId
      );
      if (!exists) {
        state.connections.push({
          type: action.payload.type ?? from.portType ?? to.portType ?? null,
          from,
          to
        });
      }
    },

    removeConnection(state, action) {
      const { from, to } = action.payload;
      state.connections = state.connections.filter(c =>
        !(c.from.panelId === from.panelId &&
          c.from.portId === from.portId &&
          c.to.panelId === to.panelId &&
          c.to.portId === to.portId)
      );
    },

    // Load raw saved state (normalizes types, defends against bad input)
    loadState(state, action) {
      const s = action.payload ?? {};

      state.byId = {};
      state.allIds = Array.isArray(s.allIds) ? s.allIds.map(String) : [];
      state.connections = Array.isArray(s.connections) ? s.connections.slice() : [];

      if (s.byId && typeof s.byId === 'object') {
        for (const k of Object.keys(s.byId)) {
          const id = String(k);
          const panel = s.byId[k] || {};
          state.byId[id] = {
            ...panel,
            id,
            x: Number.isFinite(Number(panel.x)) ? Number(panel.x) : (panel.x ?? 0),
            y: Number.isFinite(Number(panel.y)) ? Number(panel.y) : (panel.y ?? 0),
            data: panel.data ?? {}
          };
        }
      }

      // fallback: if allIds empty — fill from byId keys
      if (state.allIds.length === 0) {
        state.allIds = Object.keys(state.byId);
      }

      // restore from connections if still empty
      if (state.allIds.length === 0 && Array.isArray(state.connections) && state.connections.length > 0) {
        const ids = new Set();
        for (const c of state.connections) {
          if (c?.from?.panelId) ids.add(String(c.from.panelId));
          if (c?.to?.panelId) ids.add(String(c.to.panelId));
        }
        for (const id of ids) {
          state.allIds.push(String(id));
          if (!state.byId[String(id)]) {
            state.byId[String(id)] = { id: String(id), name: `Restored ${id}`, type: 'unknown', x: 0, y: 0, data: {} };
          }
        }
      }

      // final cleanup: keep only connections that reference existing panels
      state.connections = state.connections.filter(c =>
        c && c.from && c.to &&
        state.byId[String(c.from.panelId)] && state.byId[String(c.to.panelId)]
      );
    }
  }
});

// Export actions (including loadState) and default reducer
export const {
  addPanel,
  setPanelPosition,
  setPanelSize,
  setPanelTitle,
  updatePanelData,
  removePanel,
  addConnection,
  removeConnection,
  loadState
} = panelsSlice.actions;


export default panelsSlice.reducer;
