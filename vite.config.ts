import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const policy = "default-src 'self'; connect-src 'self' https:; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https: http:; object-src 'none'; base-uri 'none'; form-action 'self'"
// Build only: the dev server needs inline scripts for hot reload.
const csp: Plugin = { name: 'csp', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' }] }

// A relative base works under any repository name on GitHub Pages.
export default defineConfig({ base: './', plugins: [react(), tailwindcss(), csp] })
