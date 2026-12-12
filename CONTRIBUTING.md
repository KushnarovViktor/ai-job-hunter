# Contributing

Thanks for helping! Small, focused changes are the easiest to review.

1. Fork the repo and create a branch.
2. Change the workflow in n8n, export it (Download) and replace the file in `workflows/`.
   - Remove credentials IDs, keys, chat IDs and personal data. Keys belong in `~/.n8n-keys`, read with `$env`.
3. If you change a Code node, add or update a check in `tests/run.js` and run `node tests/run.js`.
4. Update the docs if behaviour or settings change, and add a line to `CHANGELOG.md`.
5. Open a pull request describing what and why.

Rules of the project: only public feeds and APIs (no bypassing bot protection), the AI must never invent candidate experience, and everything must stay free to run.
