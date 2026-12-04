import { sentryVitePlugin } from "@sentry/bundler-plugins/vite";
/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react-swc'
import { CSP_REPORT_ONLY_HEADER, frontendCspFor } from './security/contentSecurityPolicy.js'
import { sentryPluginOptions } from './sentryBuildConfig.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
  // SEC-13: GOOGLE_ prefix removed — only VITE_* vars are bundled into the browser.
  // Any GOOGLE_* credential added to .env in future will NOT be silently exposed.
  // Google Picker and OAuth values are read via VITE_GOOGLE_* names (see src/app/constant.js).
  envPrefix: ['VITE_'],
  build: {
    // SEC-09: generate maps for Sentry without a public sourceMappingURL reference.
    // sentryBuildConfig.js deletes them from dist; check-no-public-sourcemaps guards it.
    sourcemap: 'hidden',
  },
  plugins: [react(), tailwindcss(), sentryVitePlugin(sentryPluginOptions(env))],
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
  },
  // SEC-08 Phase B: observe the Report-Only CSP on a local production build.
  // Not applied to `vite dev`, whose HMR/React Refresh inline scripts would only add noise.
  preview: {
    headers: {
      [CSP_REPORT_ONLY_HEADER]: frontendCspFor('local'),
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