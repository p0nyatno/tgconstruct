import React from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'

import App from './App.jsx'
import './main.scss'
import { configureAppStore } from './pages/constructor/slices/store.js'

const container = document.getElementById('root')
const root = createRoot(container)

async function bootstrap() {
  const store = await configureAppStore()

  root.render(
    <Provider store={store}>
      <App />
    </Provider>
  )
}

bootstrap().catch(e => {
  console.error("Bootstrap failed", e)
  root.render(
    <div style={{ padding: 20 }}>
      <h2>App failed to start</h2>
      <pre>{String(e)}</pre>
    </div>
  )
})