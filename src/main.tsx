import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

if (new URLSearchParams(window.location.hash.slice(1)).has('google_auth_popup')) {
  void import('./lib/storeAuth').then(({ finishGoogle }) => finishGoogle())
}

const root = document.getElementById('nardoon-interactions') || document.getElementById('root')
if (root) createRoot(root).render(<StrictMode><App /></StrictMode>)
