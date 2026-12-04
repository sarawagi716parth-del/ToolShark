# Prompt 09 — Video & Audio category (v1.1)

Read `AGENTS.md`, `docs/SPEC.md`, `docs/STATUS.md`, `docs/BACKLOG.md` and `tests/e2e/fixtures/media/README.md` fully before starting. Follow `AGENTS.md` for the whole task, especially "Testing in the browser": never upload files through the browser subagent; all browser checks are Playwright tests run with the npm scripts.

## Goal
Add category **Video & Audio** (`video`) with 6 client-side tools powered by `mediabunny`, `@mediabunny/mp3-encoder` (lazy LAME WASM), and `gifenc` (zero GPL/ffmpeg.wasm dependencies), bringing ToolShark to **8 categories and 50 tools** (`61` static pages):
1. `video-compressor`
2. `video-to-mp3`
3. `video-converter`
4. `video-trimmer`
5. `video-to-gif`
6. `audio-converter`

Include pure library modules with unit tests, shared media worker + client with cancellation and crash recovery, CSP `media-src 'self' blob:`, third-party notice extraction for nested `licenses/` files + `/licenses/` LAME disclosure, full Chromium Playwright media E2E tests (`tests/e2e/video.spec.ts`), updated docs (`SPEC.md`, `DECISIONS.md`, `BACKLOG.md`, `STATUS.md`, `CHANGELOG.md`), clean checks (`npm run check`, `npm test`, `npm run build`, `npm run test:e2e`, Chromium stress tests), commit(s), and `git push`.
