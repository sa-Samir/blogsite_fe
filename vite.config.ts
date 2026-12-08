/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // '' loads every variable, not only VITE_ ones, so the dev-server settings
  // below can stay out of the browser bundle.
  const env = loadEnv(mode, process.cwd(), '')

  const apiBase = (env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '')
  const proxyTarget = env.API_PROXY_TARGET || 'http://127.0.0.1:8000'
  const port = Number(env.DEV_PORT || 5173)
  const appName = env.VITE_APP_NAME || 'Blog'

  // The backend has no CORS, so in dev the browser only talks to Vite and Vite
  // forwards API paths to FastAPI. A full-URL API base needs no proxy.
  const proxy: Record<string, ProxyOptions> = apiBase.startsWith('/')
    ? { [apiBase]: { target: proxyTarget, changeOrigin: true } }
    : {}

  return { 
    plugins: [react(), tailwindcss(), htmlTitle(appName)],
    server: { port, strictPort: true, proxy },
    preview: { port, proxy },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
    },
  }
})

/** Puts the site name in index.html's <title> (the app updates it per page). */
function htmlTitle(name: string): Plugin {
  const escaped = name.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
  return {
    name: 'html-title',
    transformIndexHtml: (html) => html.replace(/<title>.*?<\/title>/, `<title>${escaped}</title>`),
  }
}
