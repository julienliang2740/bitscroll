# For whoever works on this next

Lint, types and tests hold most rules here, and their messages say what to do. This file has only what they cannot hold.

- `npm run check` must pass before each commit. Keep commits small.
- `judou-kit/` is frozen. If something in it looks wrong, write it up in `NOTES.md` and ask.
- Never commit anything from `private/`, or quote the printed translation in it: not in code, tests, docs or commit messages. This repository is public.
- Do not write or change what books say. The translations and notes are drafts waiting for a scholar.
- Do not change the `judou/1` or `judou/2` format. Proposals go in `NOTES.md`. What differs between them is in `src/core/format.ts`, and `JUDOU-2.md` describes the second.
- Use the names in `judou-kit/reference/FEATURE_MAP.md` for components, tests and commits.
- When the look may have changed, run `npm run side-by-side` and look at the pictures. Only the name should differ.
- When you make a mistake or are corrected, turn it into a type, a lint rule or a test, not a line in this file.
- Any new wording a reader sees is the owner's to approve. List it in `NOTES.md`.
