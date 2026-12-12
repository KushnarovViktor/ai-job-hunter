# 1. Workflows are built from source

Status: accepted, 2.0

## Context
In v1 all logic lived inside n8n Code nodes. Changes were made in the n8n editor, exported and diffed as large JSON blobs. Shared code (HTML decoding, salary parsing) was copied between nodes and drifted. Tests had to extract code from the JSON.

## Decision
Logic lives in `src/` as CommonJS modules. `scripts/build.js` bundles each node's entry point with a dependency-free bundler and writes `workflows/*.json`. Generated files are committed so users can import them directly, and CI runs `build.js --check` to forbid hand edits.

## Consequences
- Normal code review, one implementation per concern, unit tests on pure functions.
- End-to-end tests execute the generated code, so the bundle itself is tested.
- Code nodes are larger (each embeds what it needs). Accepted: n8n handles it, and readability of the source matters more than of the bundle.
- Contributors edit `src/`, never the JSON.

## Note: literal node references (found in the first live run, 2026-12)
Since n8n 2.0 Code nodes run in a task runner, and n8n sends a node's output to the runner only if the code calls `$('Node name')` with a literal name. Bundled code calls `n8n.$(name)`, which n8n cannot see, so the upstream data was missing ("Node hasn't been executed"). The bundler now emits literal `$('...')` calls for each node a Code node reads (`refs` in `scripts/build.js`), and a test checks it.
