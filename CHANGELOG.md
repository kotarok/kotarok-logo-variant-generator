# Changelog

## Unreleased

- Fixed fillet collapse caused by short boundary/intersection stub edges (e.g. a 60° cut passing just shy of a square corner or another cut, leaving a tiny stub edge that crushed adjacent fillets even on large faces). Subsumed convex stub edges now resolve to a single exact tangent arc whenever that arc remains strictly inside the original contour, reverting safely if global/local scaling shrinks it.
- Added regression tests covering crushed 60° boundary-corner stubs and mismatched opposing 30° tips across a diagonal gap, and verified visually in a real browser.

## 0.10.0-restored.1 — migration baseline

- Recovered the conversational v8–v10 code into an independent web project; no exact previous file survived the workspace cleanup.
- Separated geometry, generation, UI and CSS into modules while retaining v10's intended behavior.
- Added optional seeded RNG for fixture replay, 35 regression/smoke tests and a fixed geometry review sheet.
- Marked the user-reported right-angle rounding bug unresolved. Basic numeric and SVG path tests pass, but the original browser reproduction is not available.
- No actual browser visual test in the migration environment. Do not treat the restored baseline as proof of a fix.
