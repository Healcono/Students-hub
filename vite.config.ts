import { cpSync } from 'node:fs';
import { defineConfig } from 'vite';

// The app is plain HTML, CSS and JS. The build only copies the files as they are.
const FILES = ['app.css', 'app.js', 'sw.js', 'manifest.webmanifest', 'privacy.html', 'icons', 'fonts', 'files'];

export default defineConfig({
  server: { port: 3000, host: '0.0.0.0' },
  plugins: [{
    name: 'copy-app-files',
    apply: 'build',
    closeBundle() {
      for (const f of FILES) cpSync(f, `dist/${f}`, { recursive: true });
    },
  }],
});
