import { sentryVitePlugin } from "@sentry/bundler-plugins/vite";
/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react-swc'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
  envPrefix: ['VITE_', 'GOOGLE_'],
  build: {
    sourcemap: true,
  },
  plugins: [react(), tailwindcss(), sentryVitePlugin({
    org: "sendbycloud",
    project: "sbc-frontend",
    authToken: env.SENTRY_AUTH_TOKEN,
  })],
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
    css: true,
  },
  }
})