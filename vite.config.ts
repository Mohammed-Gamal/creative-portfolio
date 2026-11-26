import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `SINGLE_FILE=1 vite build` produces one self-contained index.html (handy for
// previews, email attachments or dropping on any host). The default build is a
// normal hashed-asset static site.
const single = process.env.SINGLE_FILE === '1';

export default defineConfig({
  // Relative base keeps the build portable: works at a domain root (Vercel,
  // Netlify, a custom domain) and under /<repo>/ on GitHub Pages with no change.
  base: './',
  plugins: [react(), tailwindcss(), ...(single ? [viteSingleFile()] : [])],
  build: {
    target: 'es2022',
    cssCodeSplit: !single,
    assetsInlineLimit: 4096,
    reportCompressedSize: false,
    // The bundler's own splitting is better than anything hand-written at this
    // size, and one request beats a waterfall on a slow connection.
  },
});
