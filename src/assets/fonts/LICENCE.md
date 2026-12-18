# Self-Hosted Font Licences

WordGlimpse self-hosts all fonts from the same origin with zero external CDN requests:

- **Fraunces** (700): Packaged via `@fontsource/fraunces` (WOFF2). Licence: SIL Open Font License 1.1 (OFL-1.1). Fallback: `Georgia, serif`.
- **DM Sans** (400, 700): Packaged via `@fontsource/dm-sans` (WOFF2). Licence: SIL Open Font License 1.1 (OFL-1.1). Fallback: `system-ui, -apple-system, sans-serif`.
- **IPA Glyph Coverage**: British English phonetic symbols (such as `ə`, `ʃ`, `θ`, `ŋ`, `ɒ`, `ɔː`, `ɑː`, `ɜː`, `ˈ`) fall back cleanly to the platform Unicode sans-serif font when not present in DM Sans Latin/Latin-Ext subsets, verified in Playwright across Chromium, Firefox, and WebKit.
