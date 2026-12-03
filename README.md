# ToolShark

ToolShark is a privacy-first collection of everyday browser-based utilities across finance, math, health, conversions, developer tools, images, and PDFs. Everything runs locally in your browser—no file uploads, no backend, and no external runtime requests.

## Requirements

- **Node.js 24 LTS** (minimum `22.23.4`, see `.nvmrc` and `docs/DECISIONS.md`)
- **npm** (comes with Node.js)

## Commands

```bash
# Install dependencies
npm ci

# Start local development server (http://localhost:4321)
npm run dev

# Run Astro & TypeScript checks
npm run check

# Run unit tests (Vitest)
npm test

# Build static output into dist/
npm run build

# Serve built dist/ on localhost and your local Wi-Fi network
npm run serve
```
