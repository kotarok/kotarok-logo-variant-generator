# Changelog

## 0.10.0-restored.1 — migration baseline

- Recovered the conversational v8–v10 code into an independent web project; no exact previous file survived the workspace cleanup.
- Separated geometry, generation, UI and CSS into modules while retaining v10's intended behavior.
- Added optional seeded RNG for fixture replay, 35 regression/smoke tests and a fixed geometry review sheet.
- Marked the user-reported right-angle rounding bug unresolved. Basic numeric and SVG path tests pass, but the original browser reproduction is not available.
- No actual browser visual test in the migration environment. Do not treat the restored baseline as proof of a fix.
