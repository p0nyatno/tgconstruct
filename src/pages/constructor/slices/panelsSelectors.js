// panelsSelectors.js
import { createSelector } from 'reselect'

// базовые селекторы (простые, не создают новых объектов)
export const selectPanelsState = state => state.panels
export const selectPanelsById = state => state.panels.byId
export const selectPanelsAllIds = state => state.panels.allIds
export const selectPanelsConnections = state => state.panels.connections

// Мемоизированный селектор, который возвращает массив панелей.
// Если byId и allIds не поменялись — возвращается та же ссылка на массив.
export const selectPanelsArray = createSelector(
  [selectPanelsAllIds, selectPanelsById],
  (allIds = [], byId = {}) => {
    // Важно: не делать здесь фильтров/создавать глубокие копии.
    // Просто мапим в массив ссылок на объекты из byId (immer-объекты).
    return allIds.map(id => byId[id])
  }
)

// Удобный фабричный селектор для отдельной панели
export const makeSelectPanelById = (panelId) => createSelector(
  [selectPanelsById],
  (byId) => byId?.[panelId] ?? null
)
