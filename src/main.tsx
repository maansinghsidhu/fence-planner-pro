import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import App from './App'
import { CalcProvider } from './state/CalcContext'
import { AuthProvider } from './auth/AuthContext'
import { EntitlementProvider } from './state/EntitlementContext'
import { PreferencesProvider } from './state/PreferencesContext'
import { syncNativeLocaleOnBoot } from './i18n'
import './index.css'

void syncNativeLocaleOnBoot()

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')

createRoot(root).render(
  <StrictMode>
    <PreferencesProvider>
      <EntitlementProvider>
        <AuthProvider>
          <CalcProvider>
            <App />
          </CalcProvider>
        </AuthProvider>
      </EntitlementProvider>
    </PreferencesProvider>
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  if (Capacitor.isNativePlatform()) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => void registration.unregister())
    })
    caches?.keys?.().then((keys) => keys.forEach((key) => void caches.delete(key)))
  } else {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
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
