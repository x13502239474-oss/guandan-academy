# Review instructions

Failure in this repo means: a Guandan rule violation (especially 逢人配 / Straight Flush vs 5-bomb / 6-bomb / tribute / anti-tribute), AI reading hidden cards or making illegal plays, a broken GitHub Pages subpath (`./` asset 404 or blank page), lost local learning/match data, or weakened verification checks. Those are always Important.

- Every claim about behavior must cite a `file:line` reference as evidence.
- If a bug is part of a repeated pattern, call out the pattern so every instance gets fixed.
- When `vite.config.ts`, `manifest.webmanifest`, `sw.js`, or asset paths change, verify subpath hosting still resolves every asset cleanly.
- Skip lockfiles and anything `scripts/check.sh` / CI already verifies.
- Style and naming suggestions are a Nit. Report at most 5 Nits per review.
