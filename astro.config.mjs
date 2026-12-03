import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

const securityHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

export default defineConfig({
  output: 'static',
  integrations: [react()],
  server: {
    headers: securityHeaders,
  },
  vite: {
    plugins: [tailwindcss()],
    preview: {
      headers: securityHeaders,
    },
  },
});
