// Re-export from src/routes so Node.js build scripts can import it without
// going through Vite, while the canonical definition stays inside src/.
export { LANDING_PAGE_PATHS, BLOG_PATHS } from './src/routes/routeManifest.js';
