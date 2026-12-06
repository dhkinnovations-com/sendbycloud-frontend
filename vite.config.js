import { sentryVitePlugin } from "@sentry/bundler-plugins/vite";
/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react-swc'
import { CSP_REPORT_ONLY_HEADER, frontendCspFor } from './security/contentSecurityPolicy.js'
import { sentryPluginOptions } from './sentryBuildConfig.js'

function requiredEnvPlugin(env, mode) {
  return {
    name: 'required-env',
    buildStart() {
      // Only enforce in production mode; 'ci' and 'development' modes use stub/fallback values.
      if (mode !== 'production') return;
      const missing = [];
      if (!env.VITE_BASE_URL)             missing.push('VITE_BASE_URL');
      if (!env.VITE_FIREBASE_API_KEY)     missing.push('VITE_FIREBASE_API_KEY');
      if (!env.VITE_FIREBASE_AUTH_DOMAIN) missing.push('VITE_FIREBASE_AUTH_DOMAIN');
      if (!env.VITE_FIREBASE_PROJECT_ID)  missing.push('VITE_FIREBASE_PROJECT_ID');
      if (missing.length > 0) {
        throw new Error(
          `Production build is missing required environment variables:\n  ${missing.join('\n  ')}\n` +
          'Set them in your deployment platform (Vercel, CI) or in a local .env file.\n' +
          'See .env.example for the full list.'
        );
      }
    },
  };
}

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
  plugins: [react(), tailwindcss(), sentryVitePlugin(sentryPluginOptions(env)), requiredEnvPlugin(env, mode)],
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