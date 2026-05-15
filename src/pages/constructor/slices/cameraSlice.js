// src/pages/constructor/slices/cameraSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  x: 0,
  y: 0,
  scale: 1
};

const cameraSlice = createSlice({
  name: 'camera',
  initialState,
  reducers: {
    setCamera(state, action) {
      const { x, y, scale } = action.payload || {};
      if (typeof x === 'number') state.x = x;
      if (typeof y === 'number') state.y = y;
      if (typeof scale === 'number') state.scale = scale;
    },
    loadCameraState(state, action) {
      const payload = action.payload || {};
      state.x = typeof payload.x === 'number' ? payload.x : state.x;
      state.y = typeof payload.y === 'number' ? payload.y : state.y;
      state.scale = typeof payload.scale === 'number' ? payload.scale : state.scale;
    }
  }
});

export const { setCamera, loadCameraState } = cameraSlice.actions;
export default cameraSlice.reducer;
