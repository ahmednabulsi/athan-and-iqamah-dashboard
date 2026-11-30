import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { mockApi } from './dev/mockApi.js'

// This page is served ONLY by the frame's own embedded NanoHTTPD (SetupHttpServer.kt),
// over the LAN, to a phone that may have no other route to the internet - see
// docs/onboarding-wizard-and-setup-vue-plan.md §4.1. Unlike portal/tv-app there is no
// public web deploy to keep in sync, and no legacy-WebView CSS target to hit: the
// installer's own phone browser is a current iOS Safari / Android Chrome.
export default defineConfig({
  // Relative base so the build's own HTML references "./app/..." - the same shape the
  // frame's wildcard static route (SetupHttpServer.STATIC_ASSET_PREFIX) expects,
  // whichever path this page itself is served at.
  base: './',
  plugins: [vue(), mockApi()],
  publicDir: false,
  build: {
    outDir: '../public/setup-app',
    emptyOutDir: true,
    assetsDir: 'app',
    rollupOptions: {
      input: { setup: './index.html' }
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5174
  }
})
