---
name: verify
description: Run and verify Guandan Academy from a fresh state like a real user before opening a PR.
---

# Verify

1. Run the deterministic check entrypoint:
   ```bash
   bash scripts/check.sh
   ```
2. Start the built app locally without a GUI screen:
   ```bash
   npx vite preview --host 127.0.0.1 --port 4173
   ```
3. Verify the real rendered entry and at least one negative/invalid path:
   - Load `http://127.0.0.1:4173/`, confirm HTTP 200, zero console/page errors, and visible 5-tab navigation.
   - Exercise an interactive lesson sandbox, a trainer drill (including wrong-selection feedback), and a live AI match turn + illegal-play rejection toast.
4. Stop the preview server cleanly and report exact commands run and observed output.
