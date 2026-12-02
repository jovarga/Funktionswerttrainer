# Agent Instructions

## Project Handoff

- Read `PROJECT_STATE.md` before planning or changing this project. It describes
  the architecture, implemented features, generation rules, validation and open work.
- Keep `PROJECT_STATE.md` current whenever you change behavior, architecture,
  settings, question catalogues, build/release steps, tests or known limitations.
  Update it in the same change, not as a deferred follow-up.
- Record what is actually implemented, separately from proposals and historical
  TODOs. Verify against the code; do not copy old conversation assumptions.
- Update the handoff's review date when updating it. Only report checks you
  actually ran, and state when relevant verification was not performed.
- Keep the handoff concise and navigable. Link to detailed catalogues and
  packaging instructions instead of duplicating them in full.

## Working Conventions

- Preserve unrelated user edits, notes and downloaded release artifacts.
- Keep question templates and their Markdown catalogues synchronized; tests
  enforce this for the active catalogues.
- Use the existing TypeScript modules and shared question renderer rather than
  introducing a separate UI framework or duplicate exercise infrastructure.
- Run `npm test` and `npm run build` for application changes. For UI changes,
  also check the affected flows at desktop and mobile widths when possible.
- Do not commit, push, tag or trigger a release unless the user asks for it.
