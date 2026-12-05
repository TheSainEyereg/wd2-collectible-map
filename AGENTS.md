# Project instructions

- Use English for progress updates, code, comments, documentation, and generated files; answer users in their language.
- Keep one Node.js ESM application entry point (`collectibles.mjs`); reusable code belongs in `helpers/`, standalone utilities in `tools/`. Avoid unrelated refactors and dependencies.
- Never alter live saves; separate user and reference copies. Do not commit saves or third-party assets without publication rights.
- Catalog IDs and positions come from game-derived data; statuses come from the selected save, never a completed-save comparison. `PickupEntities` does not prove remote research completion. Include game-qualified unknowns by internal name; leave uncertain states, cash amounts, and bag sizes unknown. See [collectibles](docs/collectibles.md) and [save signals](docs/save-format.md#collectible-status-signals).
- Recheck map alignment against independent game landmarks after changing the background, crop, or projection; see [calibration](docs/collectibles.md#position-conversion).
- Comment only on non-obvious logic and game formats.

## Context and evidence

- Read `CONTINUE.md` when resuming unfinished research. For other tasks, open only the relevant documentation and code.
- Locate files and text with `rg`; read only needed excerpts and filter large command output.
- Batch independent read-only checks. Reuse documented findings instead of repeating checks without new evidence or a concrete reason.
- Inspect cropped or reduced images first; use full resolution when needed for accuracy.
- Keep progress updates concise. Write stable technical findings in `docs/` as source-grounded facts and limitations; keep per-save counts, personal save paths, experiments, bugs, and development history in `CONTINUE.md`.
- Save context without skipping necessary checks or leaving work unfinished.

## Verification

- After JavaScript changes, run `pnpm lint`. For map/status changes, exercise affected CLI modes, validate SVG with `xmllint --huge --noout`, and check statuses against a copied save. Report unverified behavior and unresolved evidence.
