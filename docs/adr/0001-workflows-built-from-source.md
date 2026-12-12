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
