# Contributing

Thanks for helping! Small, focused changes are the easiest to review.

1. Fork the repo and create a branch.
2. Change code in `src/`, presets in `presets/`. Never edit `workflows/*.json` by hand: they are generated.
3. `npm test` rebuilds the workflows and runs all tests. Add a test for new behaviour; a new source needs a fixture (a saved response without personal data).
4. Commit the sources together with the rebuilt `workflows/`. CI fails if they differ.
5. Update the docs if behaviour or settings change, and add a line to `CHANGELOG.md`. A design change gets an ADR in `docs/adr`.
6. Open a pull request describing what and why.

Good first contributions: a role preset, a market preset, a source adapter ([guide](docs/adding-a-source.md)), a translation in `src/i18n`.

Rules of the project: only public feeds and APIs (no bypassing bot protection), the AI must never invent candidate experience, no keys or personal data in the repo, and everything must stay free to run.
