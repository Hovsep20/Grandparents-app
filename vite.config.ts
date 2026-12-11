import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { execSync } from 'node:child_process'

// Shown in Settings → Voice so we can tell which copy of the app is running ("no-git" means a ZIP download).
function appVersion() {
  try {
    return execSync('git log -1 --format=%h·%cs', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return 'no-git'
  }
}

export default defineConfig({
  root: 'app',
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
  preview: { proxy: { '/api': 'http://127.0.0.1:8787' } }
})
