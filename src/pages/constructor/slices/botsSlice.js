import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  list: [],         // [{ id, name, ... }]
  currentBotId: null
}

const botsSlice = createSlice({
  name: 'bots',
  initialState,
  reducers: {
    setBots(state, action) {
      const newList = action.payload || []
      state.list = newList

      // Если текущий бот есть в новом списке — оставляем его,
      // иначе очищаем выбор (не выбираем автоматически первый).
      const cur = state.currentBotId
      const exists = cur != null && newList.some(b => String(b.id) === String(cur))
      state.currentBotId = exists ? cur : null
    },

    setCurrentBotId(state, action) {
      state.currentBotId = action.payload
    },

    // upsert: если бот есть — обновляем, иначе добавляем
    upsertBot(state, action) {
      const bot = action.payload
      if (!bot || bot.id == null) return
      const idStr = String(bot.id)
      const idx = state.list.findIndex(x => String(x.id) === idStr)
      if (idx >= 0) {
        // merge to keep other fields from existing item
        state.list[idx] = { ...state.list[idx], ...bot }
      } else {
        state.list.push(bot)
      }
    },

    removeBot(state, action) {
      const id = String(action.payload)
      state.list = state.list.filter(b => String(b.id) !== id)
      if (state.currentBotId != null && String(state.currentBotId) === id) {
        state.currentBotId = null
      }
    },

    updateBotName(state, action) {
      const { id, name } = action.payload
      const b = state.list.find(x => String(x.id) === String(id))
      if (b) b.name = name
    }
  }
})

export const { setBots, setCurrentBotId, upsertBot, removeBot, updateBotName } = botsSlice.actions
export default botsSlice.reducer
