import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.fenceplanner.pro',
  appName: 'Fence Planner',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    // Android 15 draws apps edge to edge, so keep the WebView clear of
    // system status and navigation bars.
    adjustMarginsForEdgeToEdge: 'force',
  },
}

export default config
