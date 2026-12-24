# Project Rules

Run `bash scripts/check.sh` to verify changes. CI runs the exact same script on every PR.

## What you cannot see from the code

- This app deploys to GitHub Pages under `/guandan-academy/` using Vite `base: './'`. Keep all asset, icon, manifest, and Service Worker URLs relative (`./...`), never root-absolute `/assets/...`.
- `src/engine/` must remain 100% pure, deterministic, and aligned with `docs/GUANDAN_RULES.md`. `src/ai/` must only read observable game state (`ObservableAIContext`) and never peek at other seats' hidden cards.
- Preserve backwards compatibility for `localStorage` keys (`guandan_academy_profile_v1`, `guandan_academy_matches_v1`, `guandan_academy_rule_config_v1`) because there is no backend database.
- Do not modify `scripts/check.sh`, `.claude/hooks/`, `.claude/settings.json`, or `tests/acceptance/` to make a failing check pass; report why if a check is wrong.
