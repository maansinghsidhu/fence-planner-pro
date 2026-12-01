import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import App from './App'
import { CalcProvider } from './state/CalcContext'
import { AuthProvider } from './auth/AuthContext'
import { EntitlementProvider } from './state/EntitlementContext'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')

createRoot(root).render(
  <StrictMode>
    <EntitlementProvider>
      <AuthProvider>
        <CalcProvider>
          <App />
        </CalcProvider>
      </AuthProvider>
    </EntitlementProvider>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  if (Capacitor.isNativePlatform()) {
    // The native Capacitor shell already bundles the app assets, so any
    // previously installed service worker would keep serving an older build.
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => void registration.unregister())
    })
    caches?.keys?.().then((keys) => keys.forEach((key) => void caches.delete(key)))
  } else {
    // Register the service worker so the web app installs and works offline.
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Offline support is a bonus, never a blocker.
      })
    })

    const hadController = Boolean(navigator.serviceWorker.controller)
    let reloading = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return
      reloading = true
      window.location.reload()
    })
  }
}
