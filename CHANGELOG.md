# Changelog

All notable changes to ToolShark are documented in this file.

## 1.0.0 (2026-12-04)

Initial public release of ToolShark — **44 privacy-first, 100% client-side tools** across **7 categories** (`54` static pages total).

### Highlights & Tool Categories
- **Finance (6):** EMI Calculator, Mortgage Calculator, Compound Interest Calculator, Salary to Hourly Converter, Margin & Markup Calculator, ROI Calculator (multi-currency with CSV export & interactive charts).
- **Math & Statistics (6):** Percentage Calculator, Grade Calculator, P-Value Calculator, Confidence Interval Calculator, Significant Figures Calculator, Standard Deviation Calculator.
- **Health & Fitness (5):** BMI Calculator, BMR Calculator, Calorie Calculator, Body Fat Calculator, Due Date Calculator.
- **Everyday, Time & DIY (6):** Age Calculator, Date Difference Calculator, Square Footage Calculator, Paint Calculator, Tile Calculator, Cooking Converter.
- **Developer & Text (9):** JSON Formatter & Validator (64-bit integer safe, 1,000-level nesting guard), CSV to JSON Converter (formula-injection protected), QR Code Generator (Text/URL, Wi-Fi, Contact, UPI), Word Counter, Text Diff Checker, Password Generator (CSPRNG rejection sampling), Base64 Encoder & Decoder, Color Converter (HEX/RGB/HSL/OKLCH + WCAG contrast), PX to REM Converter.
- **Image (5):** Image Compressor, Image Resizer, HEIC to JPG Converter (`heic-to/csp` lazy chunk), Image Converter, EXIF & GPS Metadata Remover (strips trailing data and normalizes EXIF orientation).
- **PDF (7):** Compress PDF (AGPL-free image re-compression + level/target modes), Merge PDF, JPG to PDF, PDF to JPG / PNG, Split PDF, Rotate PDF, Sign PDF (draw, type with local OFL fonts, or upload with background removal).

### Security, Accessibility & Release Hardening
- Strict Astro `security.csp` (`default-src 'self'`, `'wasm-unsafe-eval'`, no `'unsafe-eval'`, no `upgrade-insecure-requests` for LAN HTTP compatibility) plus `Cross-Origin-Opener-Policy`, `Cross-Origin-Embedder-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, and restrictive `Permissions-Policy`.
- Shared `ToolErrorBoundary` wrapping every interactive tool island so unexpected runtime errors fail safely with a one-click reload notice.
- Full WCAG 2.1 AA accessibility pass (`@axe-core/playwright`), internal link integrity crawler, unique page titles/descriptions, Open Graph metadata, favicons (`favicon.svg`, `favicon.ico`), `robots.txt`, `/licenses/` attribution page (`third-party-notices.txt` + GPL/OFL texts), and <= 350 KB direct script budget per tool page.
- Verified with Vitest (`62` files, `219` tests) and Playwright E2E across Chromium Desktop, Chromium Mobile (`360×800`), Firefox, and WebKit.
- Added `npm run start:lan` and Windows local Wi-Fi hosting instructions in `README.md`.
