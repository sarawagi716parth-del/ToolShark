# Rules for the coding agent (Antigravity)

These rules apply to every task in this repo. Follow them even if a prompt forgets to mention them.

## Before you start any task
1. Read `docs/SPEC.md` fully.
2. Read `docs/STATUS.md` to see what already exists and what is broken.
3. Read the task prompt. If it conflicts with SPEC.md, stop and ask instead of guessing.

## While working
- Stay inside the task's scope. Do not refactor, restyle or "improve" code the task did not ask about. Write any ideas in `docs/BACKLOG.md` instead.
- Do not change the tech stack in SPEC.md section 4. Do not add a new npm package unless the SPEC names it or the task allows it. If you must add one, record why in `docs/DECISIONS.md`.
- Never add code that uploads files, calls an external API, or loads anything from a CDN or external URL at runtime.
- TypeScript strict mode. No `any` unless there is a comment explaining why.
- Pure logic goes in `src/lib/<category>/<tool>.ts`. UI goes in `src/components/tools/<category>/`. Never put calculation logic inside a component.
- Every exported function in `src/lib/` gets Vitest tests in a matching `.test.ts` file, including edge cases (zero, negative, empty, very large, invalid input).
- Heavy file processing runs in a Web Worker under `src/workers/`.
- New tools are added to `src/data/tools.ts` and their `status` is switched from `coming-soon` to `live` only when the tool fully works.
- Follow SPEC.md section 9 (shared UX rules) for every tool.

## Before you finish any task
1. Run `npm run check`, `npm test` and `npm run build`. All three must pass with zero errors. Fix any failures before finishing.
2. Open the affected pages in the browser at desktop width and at 360px width and confirm they work.
3. Update `docs/STATUS.md`: what you built, what you tested, anything that is not working or was skipped, with the reason.
4. If you made any choice not dictated by SPEC.md (library, algorithm, file layout), add an entry to `docs/DECISIONS.md`.
5. Save a copy of the task prompt in `docs/prompts/` with the next number (e.g. `02-finance-math.md`) if it is not already there.
6. Commit with a clear message, e.g. `feat(finance): add EMI and mortgage calculators`. One task, one commit (or a small number of logical commits).
7. At the end, print a short summary: files changed, tests added, commands run and their results, known issues.
8. Push the commit to GitHub (`git push`). A task is not finished until it is pushed.
