# kotarok-logo-variant-generator — development instructions

## Project goal
A generative visual identity tool derived from Kotarok's own 大/K logo. Swiss, geometric, slightly technical. It is a working tool, not an exercise in rebuilding apps. Retain the user's visual choices.

## Development rules (important)
- Read README.md and docs/HANDOFF.md before editing. The initial project is reconstructed; do not claim it is the exact lost original source or that the reported defect is fixed.
- Git is the source of truth. Establish a baseline commit before changing anything. Work as a focused diff; do not rewrite unrelated portions or replace the stack without explicit direction.
- Preserve existing controls, labels, layout, spacing, color, grammar names, grid/range behavior, and export unless the user asks to change them.
- Reproduce a bug on the smallest known cut configuration first. Record exact cut endpoints, crop, gap, radius, angle influence, grid, strict scale, and generated pattern if relevant. Add a regression test before or with the fix. Do not make an issue disappear by shrinking all radii, clipping away incorrect arcs, silently dropping shapes or skipping tests.
- Run `npm run check` and `npm test` on every change to geometry, generator or UI. Test geometry AND serialized SVG paths: "valid SVG" or tangent accuracy alone is insufficient. Inspect actual local browser screenshots of fixed cases and at least Original, horizontal cut, vertical cut, cross, diagonal, circle and gallery after visual changes. Report any check not performed.
- A right-angle corner with sufficient edge length must be rounded at the requested radius; it is not acceptable merely because overall paths are valid. Distinguish unrounded collinear/tangent joins from true corners.
- Same turn angle and target radius should use the same fillet, except for explicit local feasibility constraints. If a constraint limits a corner, diagnose it. Do not compromise unrelated corners.
- Keep crop and cuts independent: round after applying crop. Square/circle changes the boundary, not the master cut graph. Preserve a through-line as a complete cut, including on the circle.
- Generated diagonals are multiples of 60°, with horizontal and vertical available. No 45°. Only interior lattice points can originate manual diagonal cuts, not arbitrary outer boundary anchors. Extend appropriate terminal cuts to the master square.
- Don't switch the UI to Japanese or English arbitrarily mid-project; restored v10 uses English UI labels, Japanese project notes. Continue existing language unless instructed.
- Export true straight and circular segments (SVG L/A), not a polyline approximation. Verify raw path geometry, not only the clip layer.
- Prefer deterministic fixture seeds for tests; generated candidate quality selection is a separate concern from geometry correctness.
- Commit verified incremental fixes. Keep changelog/known-issues notes current. Do not remove or silently regenerate established fixture baselines to make tests pass.

## Immediate task
The user reported a regression: right angles created when a line cuts all the way across the square sometimes have no corner rounding. Investigate and reproduce the exact case in a real browser; fix only that issue, with a regression test. The reconstructed basic fixture suite passing is NOT evidence that the previous browser defect was fixed. If the concrete reproduction is missing, ask for an example (cut placement, screenshot, SVG or selected candidate parameters) rather than inventing a cause. Do not begin a generator rewrite or unrelated visual redesign.
