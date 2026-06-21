import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { useMonitorStore } from './store/useMonitorStore'

declare global {
  interface Window {
    __store?: typeof useMonitorStore;
  }
}

if (import.meta.env.DEV) {
  window.__store = useMonitorStore;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
