# Practice Exercises Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Learners open a roadmap skill, write JS/TS code in an editor, submit it to the PathWise-BE judge and see per-test results; a full pass ticks the roadmap item DONE (done by the backend).

**Architecture:** A new learner route `/practice/:skillSlug` (inside `AppShell`) backed by `practiceService`. The page loads the exercise list and detail with `useLoad`, submits synchronously with a 45 s timeout, and renders results. CodeMirror 6 and `react-markdown` are lazy-loaded with the page. The roadmap page needs no shared state: it reloads when remounted.

**Tech Stack:** React 19, TypeScript strict, react-router-dom v7, axios, CodeMirror 6 (`@codemirror/*`), `react-markdown`, design-system CSS.

**Spec:** `docs/superpowers/specs/2026-12-12-practice-exercises-design.md`

## Global Constraints

- UI copy is Vietnamese. Docs in `docs/` are Vietnamese.
- `import type` for types, no enums, `erasableSyntaxOnly`, `verbatimModuleSyntax`.
- className: `cx("a", cond && "b")` from `src/shared/cx.ts`, never template strings with conditional spaces.
- Restyle only in `src/styles/pathwise-polish.css`, `dashboard.css` or `theme-forest.css`; never edit `pathwise.css`. Colours via tokens so dark mode works. Motion only inside `prefers-reduced-motion: no-preference`. Avoid card-in-card; use hairline rows.
- API errors: `handleApiError` + `toUserMessage` (`src/shared/apiErrorMessages.ts`). Services use the shared `api` instance (`src/services/api.ts`).
- Submit request timeout 45000 ms; code 1..20000 chars; backend limit 10 submissions/minute.
- Backend base `/api`, all practice routes: `/practice/skills/:skillSlug/exercises`, `/practice/exercises/:publicId`, `POST /practice/exercises/:publicId/submissions` (body `{ code, roadmapItemId? }`), `GET /practice/exercises/:publicId/submissions`.
- Branch `feature/practice-exercises` (never commit on `main`). Commits: Conventional Commits, description ≥ 10 chars, no `Co-Authored-By` trailer (user rule).
- No test runner exists. "Verify" = `npm run lint` and `npm run build` pass, plus the manual check named in the task. Backend PR #17/#18 may be unmerged; manual runs against it need Judge0 (see Task 6).

## Review Focus

- Skill with an empty exercise list: no "Luyện tập" button; opening the URL directly shows an empty state, not a crash.
- Exercise or skill unknown (404), or `exercise`/`item` query missing or stale: empty state with link back to the roadmap; no `roadmapItemId` is sent when `item` is absent.
- Submit pressed twice or while pending: only one request; button disabled; a late response for an exercise the learner already left is ignored.
- Code empty or over 20000 chars: blocked client-side with a Vietnamese message, no request.
- 429, 500 and network failure on submit: distinct Vietnamese messages; the editor keeps the learner's code.
- Hidden test cases (`isHidden`, null `actualOutput`/`message`) and COMPILE_ERROR (`status: "ERROR"`, message on hidden cases too): rendered without reading null fields.

---

### Task 1: Types, service, errors, route

**Files:**

- Create: `src/types/practiceTypes/index.ts`, `src/services/practiceService.ts`
- Modify: `src/shared/apiErrorMessages.ts`, `src/shared/routes.ts`

**Interfaces:**

- Produces (types, exact per backend contract): `Verdict`, `SubmissionStatus = "PASSED"|"FAILED"|"ERROR"`, `ExerciseSummary { publicId; slug; title; difficulty; language; passed }`, `ExerciseDetail { publicId; skillPublicId; skillSlug; slug; title; statement; difficulty; language; starterCode; timeLimitSeconds; memoryLimitKb; visibleCases: VisibleCase[]; totalCases }`, `VisibleCase { position; input; expectedOutput }`, `CaseResult`, `Submission`, `SubmitOutcome { submission; roadmapItemCompleted }`. `language` is `"JAVASCRIPT" | "TYPESCRIPT"`.
- Produces (service): `practiceService.listExercises(skillSlug: string): Promise<ExerciseSummary[]>` (returns `[]` on 404), `getExercise(publicId): Promise<ExerciseDetail | null>` (`null` on 404), `submit(publicId: string, code: string, roadmapItemId?: string): Promise<SubmitOutcome>` (timeout 45000), `listSubmissions(publicId): Promise<Submission[]>`.
- Produces: `ROUTES.practice = "/practice/:skillSlug"`, `practicePath(skillSlug: string, itemId?: string, exerciseId?: string): string` building `?item=` and `&exercise=` query params, URL-encoded.
- Produces: `toPracticeMessage(error: NormalizedApiError): string` in `src/shared/practiceErrors.ts`: 429 → "Bạn nộp quá nhanh (tối đa 10 lần mỗi phút). Hãy chờ khoảng 1 phút rồi thử lại."; 5xx or "The code runner is unavailable" → "Máy chấm bài đang không khả dụng. Hãy thử lại sau ít phút."; 400 "exercise does not belong to the roadmap item skill" → "Bài tập này không thuộc kỹ năng của mục lộ trình đã chọn."; otherwise `toUserMessage(error)`.

- [ ] **Step 1:** Create `git checkout -b feature/practice-exercises`.
- [ ] **Step 2:** Add the types file and service following `roadmapService.ts` style (unwrap `ApiSuccessResponse<T>`, 404 handling through `handleApiError`).
- [ ] **Step 3:** Add `practiceErrors.ts` and the route constants/helper.
- [ ] **Step 4: Verify** `npm run lint && npm run build` pass.
- [ ] **Step 5: Commit** `git commit -m "feat: add the practice API service, types and route"`.

### Task 2: Lazy code editor

**Files:**

- Modify: `package.json`, `package-lock.json` (via npm)
- Create: `src/components/code/CodeEditor.tsx` (default export, the editor itself), `src/components/code/LazyCodeEditor.tsx` (wraps it with `React.lazy` + `Suspense` fallback `SkeletonRows`)

**Interfaces:**

- Produces: `<LazyCodeEditor value: string; onChange: (code: string) => void; language: "JAVASCRIPT" | "TYPESCRIPT"; readOnly?: boolean; label: string />`. `label` becomes the editor's `aria-label`. Controlled: when `value` changes from outside (reset, restore from history), the editor document updates without losing the cursor on the learner's own typing.

- [ ] **Step 1:** `npm install @codemirror/state @codemirror/view @codemirror/commands @codemirror/language @codemirror/lang-javascript` (pin to current versions).
- [ ] **Step 2:** Implement `CodeEditor` with a `useRef` host div and an `EditorView` created in `useEffect`: JS extension with `{ typescript: language === "TYPESCRIPT" }`, `history()`, `indentOnInput`, `bracketMatching`, `closeBrackets`, line numbers, `defaultKeymap` + `historyKeymap` + `indentWithTab`, `EditorView.contentAttributes` with `aria-label`. Theme extension reads CSS variables (`--ink`, `--surface`, `--border`) so light and dark both work; no separate dark theme switch.
- [ ] **Step 3:** Sync external `value` by dispatching a replace transaction only when it differs from the current doc.
- [ ] **Step 4: Verify** lint + build; check the editor chunk is separate in the `vite build` output.
- [ ] **Step 5: Commit** `feat: add a lazy-loaded CodeMirror code editor`.

### Task 3: Statement and result components

**Files:**

- Modify: `package.json` (`react-markdown`)
- Create: `src/pages/practice/ExerciseStatement.tsx`, `src/pages/practice/SubmissionResult.tsx`, `src/pages/practice/practiceFormat.ts`

**Interfaces:**

- Produces: `<ExerciseStatement exercise: ExerciseDetail />` — renders `statement` via `react-markdown` (no raw HTML), the `visibleCases` (input/expected in code blocks) and a line "N test ẩn" with `totalCases - visibleCases.length`. Lazy-loaded by the page, so `react-markdown` stays out of other chunks.
- Produces: `<SubmissionResult outcome: Submission; visibleCases: VisibleCase[] />` — summary line (`passedCount/totalCount`, tone by `status`; `ERROR` reads "Lỗi biên dịch"), then one row per `results[]`: visible case shows verdict, `actualOutput` beside the matching `visibleCases` expected output (match by `position`), `message` in a code block; hidden case shows only "Test ẩn #position: đạt/chưa đạt" plus verdict (and `message` only when verdict is `COMPILE_ERROR`). Treats `actualOutput`/`message`/time/memory as nullable.
- Produces (`practiceFormat.ts`): `VERDICT_LABELS: Record<Verdict, string>` (Vietnamese: Đúng, Sai kết quả, Quá thời gian, Lỗi khi chạy, Lỗi biên dịch), `DIFFICULTY_LABELS`-style helper `difficultyLabel(d: number): string`.

- [ ] **Step 1:** Install `react-markdown`.
- [ ] **Step 2:** Implement the two components and format helpers with `pr-` class names (styles come in Task 6).
- [ ] **Step 3: Verify** lint + build.
- [ ] **Step 4: Commit** `feat: add exercise statement and submission result views`.

### Task 4: PracticePage and routing

**Files:**

- Create: `src/pages/practice/PracticePage.tsx`, `src/pages/practice/ExercisePicker.tsx`, `src/pages/practice/SubmissionHistory.tsx`
- Modify: `src/App.tsx` (route inside the `AppShell` group, after `RequireProfile`)

**Interfaces:**

- Consumes: Task 1 service/types/`practicePath`/`toPracticeMessage`, Task 2 `LazyCodeEditor`, Task 3 components.
- Produces: `PracticePage` default export. Reads `skillSlug` (param) and `item`, `exercise` (query). Behaviour:
  - Loads the list with `useLoad(`practice:${skillSlug}`, ...)`. Empty list → `EmptyState` with link to `ROUTES.roadmap`. Selected exercise = `exercise` query if valid, else first with `passed === false`, else first; selection changes write the query with `replace`.
  - Loads detail and submission history with `useLoad` keyed by exercise id. Editor starts from the newest submission's `code` if any, else `starterCode`; "Đặt lại về mẫu" restores `starterCode`; history rows load a submission's code into the editor.
  - `submit`: refuses empty code or `code.length > 20000` with an inline message; a `useRef` guard plus `pending` state prevents double submit; after success, stores the outcome (ignored if the learner switched exercise meanwhile), marks that exercise `passed` in local list state when `status === "PASSED"`, prepends the submission to history, and, when `roadmapItemCompleted`, shows a "Hoàn thành kỹ năng" notice with a link to `ROUTES.roadmap`. On failure shows `toPracticeMessage` inline and keeps the code.
  - Passes `item` as `roadmapItemId` only when present. Header shows checklist "x/y bài đạt" and `usePageTitle("Luyện tập")`.
- `ExercisePicker({ exercises, selectedId, onSelect })` and `SubmissionHistory({ items, onRestore })` are presentational.

- [ ] **Step 1:** Implement the three files and the route; `PracticePage` pulled in with `React.lazy` in `App.tsx` so the editor and Markdown chunks load only on this route.
- [ ] **Step 2: Verify** lint + build; open `/practice/<slug>` against the backend (or with the network tab blocked) and confirm: loading skeleton, empty/404 state, no console errors.
- [ ] **Step 3: Commit** `feat: add the practice page for writing and submitting code`.

### Task 5: Practice entry on the roadmap

**Files:**

- Create: `src/hooks/useHasExercises.ts`
- Modify: `src/pages/roadmap/RoadmapItemRow.tsx`

**Interfaces:**

- Produces: `useHasExercises(skillSlug: string, enabled: boolean): boolean` — `false` until known, `true` when the skill has at least one exercise; one request per slug per session via a module-level `Map<string, Promise<boolean>>`; failures are not cached and read as `false`.
- `RoadmapItemRow`: renders a `Link` styled `btn btn-ghost` "Luyện tập" to `practicePath(item.skill.slug, item.publicId)` when `useHasExercises(item.skill.slug, !locked)` is true. Hidden when `locked` (generating or archived history).

- [ ] **Step 1:** Implement the hook and the link; keep the layout of `rp-item-meta` unchanged.
- [ ] **Step 2: Verify** lint + build; on `/roadmap` a skill with exercises shows the button, others do not; the history detail page shows none; ticking an item still works.
- [ ] **Step 3: Commit** `feat: link roadmap skills to their practice exercises`.

### Task 6: Styles, docs, final check

**Files:**

- Modify: `src/styles/pathwise-polish.css` (or `dashboard.css`, matching where the `rp-` roadmap styles live)
- Create: `docs/practice.md`

- [ ] **Step 1:** Add `pr-` styles: two-column layout (`grid`, one column under ~900 px), editor frame with hairline border and fixed min height, result rows with hairline separators, verdict tones via existing tokens (check both light and `data-theme="dark"`), motion only under `prefers-reduced-motion: no-preference`.
- [ ] **Step 2:** Write `docs/practice.md` (Vietnamese): flow, endpoints, error mapping, how to test locally (check out backend branch `feat/frontend-web-exercises`, `npx prisma migrate dev`, `npm run seed`, `docker compose -f docker-compose.judge0.yml up -d`, set `JUDGE0_URL`; Judge0 down → 500).
- [ ] **Step 3: Verify** `npm run lint && npm run build`; manual pass in light and dark mode at desktop and phone width; with a working backend submit a passing and a failing solution, a compile error, and confirm `roadmapItemCompleted` → notice, and the roadmap shows the item DONE after returning.
- [ ] **Step 4: Commit** `docs: describe the practice screen and add its styles`.

## Self-review

- Spec coverage: route/entry (T1, T5), list/detail/editor/results/history (T2–T4), completion notice (T4), errors (T1, T4), docs (T6), non-goals untouched.
- Types: `practicePath`, `toPracticeMessage`, `LazyCodeEditor` props and `SubmissionResult` props are used with the same names in T4/T5.
