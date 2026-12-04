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

## Testing in the browser
1. Never upload or download files through the browser subagent. Every check that needs a file is a Playwright test in `tests/e2e/`, run with `npm run test:e2e`.
2. Use the browser subagent only to look at pages on `http://localhost:4321` or `http://localhost:4322`.
3. Run commands only through these, so they match the user's allow list: `npm ci`, `npm run check`, `npm test`, `npm run test:e2e`, `npm run test:e2e:quick`, `npm run test:e2e:stress`, `npm run build`, `npm run dev`, `npm run serve`, `npm run start:lan`, `npx playwright install chromium`, `npx playwright install firefox webkit`, and `git status`, `git diff`, `git log`, `git add`, `git commit`, `git push`, `git tag`, `git push --follow-tags`. Ask before any other command (for example `npm install <package>`).
4. Ask all your questions at the start of a task. After that, work through to the end without stopping for confirmation.
5. End every task with a short **"Manual checks for you"** list containing only what automation can't check (for example a real iPhone photo or a real phone). If there's nothing, write "None".

## Before you finish any task
1. Run `npm run check`, `npm test`, `npm run build`, and `npm run test:e2e`. All checks must pass with zero errors, and `npm run test:e2e` must pass with only the `test.fail` markers a prompt explicitly names. Fix any failures before finishing.
2. Open the affected pages in the browser at desktop width and at 360px width when visual inspection is needed (never uploading or downloading files via the browser subagent).
3. Update `docs/STATUS.md`: what you built, what you tested, anything that is not working or was skipped, with the reason.
4. If you made any choice not dictated by SPEC.md (library, algorithm, file layout), add an entry to `docs/DECISIONS.md`.
5. Save a copy of the task prompt in `docs/prompts/` with the next number (e.g. `02-finance-math.md`) if it is not already there.
6. Commit with a clear message, e.g. `feat(finance): add EMI and mortgage calculators`. One task, one commit (or a small number of logical commits).
7. At the end, print a short summary: files changed, tests added, commands run and their results, known issues.
8. Push the commit to GitHub (`git push`). A task is not finished until it is pushed.
