# dsh-diet v1 implementation plan

This plan replaces the v0.5.0 single-file prototype with the v1 architecture for `dsh web`. The work moves client code to an `esbuild` plus JSX pipeline, extracts all naval gameplay and crew copy into JSON files, narrows check-ins to exercise plus zero-loss rest, adds 14-day and 30-day chapter goals inside the 120-day voyage, replaces custom `node:sqlite` storage with `ctx.storageDomain`, and replaces direct API key `fetch` calls with `ctx.llm` and `ctx.agentDefaultModel`.

## Landing order

1. `PR-1` (`v1-build-scaffold`)
2. `PR-2` (`v1-config-and-voyage-engine`)
3. `PR-3` (`v1-dsh-native-storage`)
4. `PR-4` (`v1-dsh-native-llm`)
5. `PR-5` (`v1-web-ui-and-gameplay`)

## Dependency graph and file ownership

No two PRs edit the same file concurrently. Every PR lands green before the next starts.

```text
main
 └── PR-1 (v1-build-scaffold)
      └── PR-2 (v1-config-and-voyage-engine)
           └── PR-3 (v1-dsh-native-storage)
                └── PR-4 (v1-dsh-native-llm)
                     └── PR-5 (v1-web-ui-and-gameplay) [operator review gate]
```

| PR id | Branches from | Allowed files | Review gate |
| :--- | :--- | :--- | :--- |
| `PR-1` | `main` | `package.json`, `.gitignore`, `scripts/build.mjs`, `src/host/paths.js`, `src/host/*` (moved from root), `src/client/*`, `test/*`, delete root `client.js`, `index.js`, `journal.js`, `voyage.js` | No |
| `PR-2` | `PR-1` | `config/settings.json`, `config/themes/naval.json`, `config/crew/captain.json`, `config/crew/coach.json`, `config/crew/chef.json`, `src/host/config.js`, `src/host/voyage.js`, `src/host/journal.js`, `package.json` (`files`), `test/voyage.test.js`, `test/journal.test.js` | No |
| `PR-3` | `PR-2` | `src/host/store.js`, `src/host/domain-schema.js`, `src/host/migrate-legacy-sqlite.js`, `src/host/index.js`, delete `src/host/journal.js`, `test/helpers/mock-storage-domain.js`, `test/store.test.js`, `test/http.test.js`, delete `test/journal.test.js` | No |
| `PR-4` | `PR-3` | `src/host/crew-llm.js`, `src/host/index.js`, `cordis.patch.yml`, `test/crew-llm.test.js`, `test/http.test.js` | No |
| `PR-5` | `PR-4` | `package.json` (`dsh.client.inject`), `src/client/*`, `README.md`, `test/http.test.js`, `test/client-smoke.test.js` | Yes |

## Verified `dsh` contracts

All contracts below were inspected in `deepseek-ai/deepseek-harness`, `joeseesun/qiaomu-rss-dsh`, and `zhaohongxuan/dsh-weread`.

- **Client bundle format.** `dsh` loads `lib/client.js` as a classic script calling `window.__ModuleLoader__.load({ id: 'dsh-diet', factory(require) { ... } })`. Externalize `react`, `react/jsx-runtime`, `react-dom`, `react-dom/client`, and `@deepseek-ai/*` so the bundle uses the host web shell libraries.
- **Native storage domain (`ctx.storageDomain`).** Mounted in the base `dsh` composition by `@deepseek-ai/dsh-storage-domain`.
  - Unit and table names must match `UNIT_NAME_RE = /^[a-z][a-z0-9_]*$/`. Use `name: 'dsh_diet'` (underscores, never hyphens).
  - `await ctx.storageDomain.open(spec)` calls `tableSpec.valueSchema.parse(raw)` and `globalSpec.schema.parse(raw)` on load. Plain validator objects with a `.parse(raw)` method satisfy this contract without adding a runtime `zod` dependency.
  - Reads (`domain.global.get()`, `domain.table(name).get(key)`, `.entries()`) are synchronous from memory. Writes (`global.set()`, `table.put()`, `table.delete()`) queue on one serialized domain write chain and resolve after durability.
  - Close the domain handle in `ctx.effect(() => () => domain?.close())`.
- **Native LLM (`ctx.llm` and `ctx.agentDefaultModel`).** Attach reactively with `ctx.inject(['llm', 'agentDefaultModel'], scope => { ... })` so the plugin still mounts when no model is configured.
  - Resolve the active model with `scope.agentDefaultModel.currentSelection()`, which returns `{ provider, model }` or `undefined`.
  - Call `scope.llm.stream({ provider, model, messages, signal })` with messages shaped as `{ role: 'system' | 'user' | 'assistant', content: [{ type: 'text', text }] }`.
  - Read `chunk.type === 'text-delta'` (`chunk.text`), fallback `chunk.type === 'block-end'` (`chunk.block?.type === 'text'`), and stop on `chunk.type === 'finish'` (inspect `chunk.reason?.kind === 'error'`).
- **Sidebar isolation.** `SessionHeader` in `deepseek-harness` has no hidden flag for arbitrary plugin chats. Storing the four crew threads in `dsh_diet` domain table `messages` avoids cluttering the main `dsh` session sidebar while keeping zero custom SQLite files and routing every LLM request through `ctx.llm`.

## Core data shapes

Codex must implement these shapes across host, config, and client code.

### `config/settings.json`

```json
{
	"grandGoalDays": 120,
	"defaultChapterPeriodDays": 14,
	"allowedChapterPeriods": [14, 30],
	"defaultTheme": "naval",
	"restRule": {
		"preserveStreak": true,
		"nextRollBonusGrant": 1,
		"maxRollBonus": 3
	},
	"modes": {
		"training_light": {
			"kind": "training",
			"level": "light",
			"range": [1, 3],
			"coins": 12,
			"defaultText": "轻度活动了一下",
			"defaultEn": "Light movement session"
		},
		"training_normal": {
			"kind": "training",
			"level": "normal",
			"range": [2, 5],
			"coins": 20,
			"defaultText": "完成一次常规训练",
			"defaultEn": "Regular training session"
		},
		"training_full": {
			"kind": "training",
			"level": "full",
			"range": [4, 6],
			"coins": 30,
			"defaultText": "完成一次完整训练",
			"defaultEn": "Full training session"
		}
	}
}
```

### `config/themes/naval.json`

Top-level keys:

- `id` set to `"naval"`
- `name` set to `{ "zh": "蔚蓝航海篇", "en": "Azure Voyage" }`
- `milestones` holding 5 grand ports (`day` values `0`, `30`, `60`, `90`, `120`) with `id`, `zh`, `en`, and `flavor`
- `chapters` holding named sea legs used for 14-day and 30-day goals (`id`, `zh`, `en`, `introZh`, `introEn`, `clearZh`, `clearEn`, `rewardCoins`)
- `relics` holding 12 collectible items (`id`, `rarity`, `name`, `en`, `desc`, `descEn`)
- `tileCycle` and `earlyTiles` holding deterministic map placement rules
- `encounters` holding an array of at least 30 encounter objects grouped by `tileType` (`bottle`, `island`, `current`, `lighthouse`, `market`, `storm`, `port`), each with unique `id`, `tileType`, `title`, `enTitle`, `story`, `enStory`, `cameoRole` (`"captain" | "coach" | "chef"`), and `choices` (2 options with `label`, `enLabel`, `hint`, `enHint`, `effect`)
- `vessels` holding vessel copy overrides mapped by `assets/catalog.json` id

### `config/crew/{captain,coach,chef}.json`

Each crew file contains:

- `id` set to `"captain" | "coach" | "chef"`
- `name` set to `{ "zh": "...", "en": "..." }`
- `code` set to `{ "zh": "...", "en": "..." }`
- `roleLabel` set to `{ "zh": "...", "en": "..." }`
- `personality` holding traits, speaking style, taboos, and banter cues with the other two crew members
- `systemPrompt` fed to `ctx.llm`
- `quickPrompt` set to `{ "zh": "...", "en": "..." }`
- `offlineReplies` holding keyed arrays (`rest`, `checkin`, `meal`, `chapterClear`, `general`) with at least 4 distinct Chinese and English replies per key

### `dsh_diet` storage domain (`version: 1`)

- `global` (`VoyageState`):
  - `themeId` (`"naval"`)
  - `totalDays` (`120`)
  - `position` (integer `0` to `120`)
  - `coins` (non-negative integer)
  - `streak` (non-negative integer)
  - `lastCheckinDate` (`YYYY-MM-DD | null`)
  - `lastActiveDate` (`YYYY-MM-DD | null`, tracking exercise or rest day so rest preserves streak without penalty)
  - `currentVessel` (string)
  - `ownedVessels` (string array)
  - `animation` (`"waiting" | "sailing" | "resting" | "celebrating"`)
  - `nextRollBonus` (integer `0` to `3`)
  - `collectedRelics` (string array)
  - `seenEncounterIds` (string array preventing repeat encounters until the pool cycles)
  - `pendingEncounter` (encounter object or `null`)
  - `chapterGoal` (`{ periodDays: 14 | 30, chapterIndex: number, startPosition: number, targetPosition: number, startDate: string, completedChapters: number[] }`)
  - `migratedFromSqliteAt` (`number | null`)
- `tables.entries` keyed by entry UUID, storing `{ id, date, createdAt, kind, description?, level?, weight_kg?, note?, mode?, dice?, coins?, chapterIndex? }`
- `tables.messages` keyed by message UUID, storing `{ id, threadId, sender, type, payload, createdAt, isRead }`

---

## PR-1 (`v1-build-scaffold`)

Refactor the repository into `src/host`, `src/client`, and `scripts/build.mjs` using `esbuild` plus JSX, with zero intended user-facing behavior change.

- [ ] **Depends on.** None. Branches from `main`.
- [ ] **Files.**
  - Edit `package.json` and `.gitignore`.
  - Create `scripts/build.mjs` and `src/host/paths.js`.
  - Move `index.js`, `journal.js`, and `voyage.js` into `src/host/`.
  - Split `client.js` into `src/client/index.jsx`, `src/client/App.jsx`, `src/client/styles.css`, `src/client/i18n.js`, and `src/client/components/` (`DietIcon.jsx`, `ShipPreview.jsx`, `SeaChart.jsx`, `CrewChat.jsx`, `CheckinPanel.jsx`, `EncounterBox.jsx`, `AtlasView.jsx`, `DockView.jsx`, `LogbookView.jsx`).
  - Delete root `client.js`, `index.js`, `journal.js`, and `voyage.js`.
  - Update test imports in `test/http.test.js` and `test/journal.test.js` to import from `../lib/index.js` or `../src/host/`.
- [ ] **Change.**
  - Add `"esbuild": "^0.25.0"` to `devDependencies` in `package.json`. Keep zero runtime `dependencies`.
  - Set `package.json` `exports` so `"."` maps to `"./lib/index.js"`, `"./client"` maps to `"./lib/client.js"`, and `"./locale/*.json"` maps to `"./locale/*.json"`. Set `files` to `["lib", "cordis.patch.yml", "locale", "assets"]`.
  - Add scripts `"build": "node scripts/build.mjs"`, `"test": "npm run build && node --test"`, and `"prepack": "npm run build"`.
  - Add `src/host/paths.js` to locate the package root by walking up from `import.meta.url` to `package.json`, then resolve `assets/` and `config/` from that root. Direct `src/host/` unit imports and bundled `lib/index.js` then read the same paths without depth bugs.
  - Write `scripts/build.mjs` matching `qiaomu-rss-dsh/build.mjs` to bundle two targets:
    1. Bundle `src/host/index.js` to `lib/index.js` (`platform: 'node'`, `format: 'esm'`, `target: 'node22'`, `external: ['@deepseek-ai/*', 'node:*']`).
    2. Bundle `src/client/index.jsx` to `lib/client.js` (`platform: 'browser'`, `format: 'cjs'`, `target: 'chrome120'`, `jsx: 'automatic'`, `loader: { '.css': 'text' }`, `external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@deepseek-ai/*']`, wrapped in `window.__ModuleLoader__.load({ id: 'dsh-diet', factory: (require) => { ... } })`).
  - Port the existing v0.5.0 React views and CSS verbatim into the new JSX components without changing UI copy, layout, or API contracts.
- [ ] **Visible result.** Running `npm run build` outputs `lib/index.js` and `lib/client.js`. Loading the packed tarball in `dsh web` renders the same v0.5.0 three-column workspace in both warm-paper and ink-blue themes.
- [ ] **Unit verification.** `npm test` passes all 12 existing tests (7 journal tests and 5 HTTP tests) against the built output, including asset serving from `lib/index.js`.
- [ ] **Live verification.** Run `npm pack`, install the tarball into a local `dsh web` profile, open the **健怡** sidebar panel, toggle theme, send one crew message, and roll once. Pass predicate. Zero console errors, `window.__ModuleLoader__` registers `dsh-diet`, vessel sprites load with HTTP 200, and all four left-rail tabs render identically to v0.5.0.
- [ ] **Perf verification.**
  - **Metric.** Build wall time and `lib/client.js` byte size.
  - **Probe.** `time npm run build && wc -c lib/client.js`.
  - **Trunk baseline.** `client.js` is 60,481 bytes (measured). `node --test test/journal.test.js` runs in 70 ms (measured).
  - **Fail threshold.** `npm run build` exceeds 1,000 ms, `lib/client.js` exceeds 85,000 bytes, or `lib/client.js` contains bundled `react` internals.

---

## PR-2 (`v1-config-and-voyage-engine`)

Move all gameplay rules, naval content, and crew personas into modular JSON files, remove `meal` from dice modes, enforce zero-loss rest, and add 14-day and 30-day chapter goals.

- [ ] **Depends on.** `PR-1`.
- [ ] **Files.**
  - Create `config/settings.json`, `config/themes/naval.json`, `config/crew/captain.json`, `config/crew/coach.json`, and `config/crew/chef.json`.
  - Create `src/host/config.js`.
  - Edit `src/host/voyage.js` and `src/host/journal.js` (temporary caller update until `PR-3` deletes `journal.js`).
  - Update `package.json` `files` to include `"config"`.
  - Create `test/voyage.test.js` and update `test/journal.test.js`.
- [ ] **Change.**
  - Author `config/settings.json`, `config/themes/naval.json` (at least 30 distinct encounters across the 7 tile types, 12 relics, 5 grand ports, and named chapters), and the 3 crew JSON files with distinct personality traits, speaking habits, and varied offline fallback banks.
  - Implement `src/host/config.js` using `src/host/paths.js` to load and validate all JSON configs at startup, failing fast with clear error messages if required keys, ranges, or encounter effects are invalid.
  - Refactor `src/host/voyage.js` to read solely from `config.js`:
    - Accept only `training_light`, `training_normal`, and `training_full` in `advanceVoyage`. Reject `mode: 'meal'` with `InvalidJournalRequest`.
    - Add `applyRest(voyage, date)` that sets `animation: 'resting'`, updates `lastActiveDate`, keeps `streak` and `position` intact, and grants `settings.restRule.nextRollBonusGrant` capped at `maxRollBonus` at most once per calendar day.
    - Add `chapterGoal` state management (`initChapterGoal`, `setChapterPeriod`, chapter completion detection inside `advanceVoyage` and `resolveEncounter` awarding `rewardCoins` and advancing `chapterIndex`).
    - Select encounters from `naval.json` filtered by `tileType` and excluding `seenEncounterIds` until all encounters for that tile type have been seen, then reset that tile's seen list.
    - Upgrade `crewReply` to pull from `config/crew/<role>.json` with deterministic variety and chapter-clear awareness.
- [ ] **Visible result.** `GET /api/dsh-diet` exposes only the 3 exercise modes, includes `chapterGoal`, `theme`, and `crew` metadata, and check-ins land on non-repeating naval encounters with chapter-clear milestones.
- [ ] **Unit verification.** Add `test/voyage.test.js` covering config validation failure on bad JSON, rejection of `meal` dice check-in, zero-loss rest streak preservation and once-per-day bonus cap, 14-day and 30-day chapter goal completion and rollover, and non-repeating encounter selection across 30 consecutive draws. Run `npm test`.
- [ ] **Live verification.** Execute a Node script driving `advanceVoyage`, `resolveEncounter`, and `applyRest` across a simulated 30-day sequence of mixed workouts and rest days. Pass predicate. `streak` never resets across consecutive rest days, `position` advances only on exercise and encounter boosts, two 14-day chapters complete without error, and zero encounters repeat back-to-back.
- [ ] **Perf verification.**
  - **Metric.** Config load time plus unit suite wall time.
  - **Probe.** `node --test test/voyage.test.js`.
  - **Trunk baseline.** `node --test test/journal.test.js` runs in 70 ms (measured).
  - **Fail threshold.** Config parse exceeds 20 ms or `test/voyage.test.js` exceeds 250 ms.

---

## PR-3 (`v1-dsh-native-storage`)

Replace custom `node:sqlite` runtime persistence with `dsh` native `ctx.storageDomain` (`name: 'dsh_diet'`) and add an idempotent one-shot importer for existing v0.5.0 `journal.sqlite` files.

- [ ] **Depends on.** `PR-2`.
- [ ] **Files.**
  - Create `src/host/domain-schema.js`, `src/host/store.js`, and `src/host/migrate-legacy-sqlite.js`.
  - Edit `src/host/index.js`.
  - Delete `src/host/journal.js`.
  - Create `test/helpers/mock-storage-domain.js` and `test/store.test.js`.
  - Update `test/http.test.js` and delete `test/journal.test.js`.
- [ ] **Change.**
  - Declare `dietDomainSpec` in `src/host/domain-schema.js` with `name: 'dsh_diet'`, `version: 1`, `global` (`voyage`), and `tables: { entries, messages }`. Each schema exposes `.parse(raw)` validating all persisted fields at the storage boundary.
  - Implement `src/host/store.js` wrapping an open `Domain` handle:
    - Synchronous reads for `timeline({ today, from, to })`, `snapshotForLlm(threadId)`, and `getVoyage()`.
    - Async durable mutations (`checkin`, `rest`, `resolveEncounter`, `changeVessel`, `setChapterPeriod`, `crewSend`, `crewMarkRead`, `addEntry`, `editEntry`, `deleteEntry`) serialized through `domain.global.set` and `domain.table().put` or `.delete`.
    - Close the domain handle on plugin teardown via `ctx.effect`.
  - Implement `src/host/migrate-legacy-sqlite.js`:
    - On first open, if `migratedFromSqliteAt === null`, `tables.entries.size === 0`, `tables.messages.size === 0`, and `$DSH_HOME/storages/dsh-diet/journal.sqlite` exists, open it read-only via `node:sqlite`, copy `voyage_state` (backfilling default `chapterGoal` and `seenEncounterIds`), `entries`, and `crew_messages` into `ctx.storageDomain`, and stamp `migratedFromSqliteAt = Date.now()`.
    - Leave the legacy `.sqlite` file untouched as a backup and never re-import on later restarts.
  - Update `src/host/index.js` `export const inject = ['webServer', 'connection', 'dshHomePath', 'storageDomain']` and remove all direct `journal.js` imports.
- [ ] **Visible result.** Fresh installs create zero `.sqlite` files inside `$DSH_HOME/storages/dsh-diet/`. All voyage state, entries, and crew messages persist through `dsh`'s own `storageDomain` backend. Existing v0.5.0 users keep all history on upgrade.
- [ ] **Unit verification.** `test/store.test.js` and `test/http.test.js` pass against `test/helpers/mock-storage-domain.js`, covering CRUD, date bounds, invalid-record rejection, and idempotent v0.5.0 SQLite import (run migration twice and confirm record counts stay identical).
- [ ] **Live verification.** Pack and load into `dsh web` with a seeded v0.5.0 `$DSH_HOME/storages/dsh-diet/journal.sqlite`. Restart `dsh web` once. Pass predicate. `GET /api/dsh-diet` returns the migrated entries, coins, and position. Creating a new check-in survives a full `dsh web` restart. No writes occur to the legacy `.sqlite` file.
- [ ] **Perf verification.**
  - **Metric.** `GET /api/dsh-diet` timeline read latency with 300 entries and 200 crew messages in memory.
  - **Probe.** Micro-benchmark in `test/store.test.js` timing 100 calls to `store.timeline()`.
  - **Trunk baseline.** `journal.test.js` SQLite test suite takes 70 ms (measured). In-memory domain reads avoid disk I/O per GET.
  - **Fail threshold.** Median `store.timeline()` call exceeds 5 ms.

---

## PR-4 (`v1-dsh-native-llm`)

Connect crew conversations directly to `dsh` native `ctx.llm` and `ctx.agentDefaultModel`, remove direct environment API key `fetch` logic, and drop the deep-chat preset detour.

- [ ] **Depends on.** `PR-3`.
- [ ] **Files.**
  - Create `src/host/crew-llm.js`.
  - Edit `src/host/index.js` and `cordis.patch.yml`.
  - Create `test/crew-llm.test.js` and update `test/http.test.js`.
- [ ] **Change.**
  - Implement `src/host/crew-llm.js`:
    - Attach optional services via `ctx.inject(['llm', 'agentDefaultModel'], scope => { ... })` and track `{ llm, agentDefaultModel }` availability across plugin mount and unmount.
    - Expose `getLlmStatus()` returning `{ available: boolean, provider: string | null, model: string | null }`.
    - Expose `replyWithCrewLlm(threadId, userText, snapshot, crewConfig)`:
      1. Resolve `{ provider, model }` from `agentDefaultModel.currentSelection()`. Return `null` when unavailable.
      2. Assemble native `dsh` messages (`role: 'system' | 'user' | 'assistant'`, `content: [{ type: 'text', text }]`) combining the crew member's `systemPrompt` and `personality` from `config/crew/<role>.json`, active voyage plus `chapterGoal` summary, recent entries, and recent thread messages.
      3. Stream `llm.stream({ provider, model, messages, signal })` with a 15-second `AbortController` timeout, accumulating `text-delta` and `block-end` chunks and returning `null` (triggering offline JSON fallback) on `finish` error, abort, timeout, or empty output.
  - Update `src/host/index.js`:
    - Delete `llmConfig()`, `rolePrompts`, and direct `fetch` calls to external OpenAI or DeepSeek endpoints.
    - Include `llmStatus: crewLlm.getLlmStatus()` and `llmEnabled: crewLlm.getLlmStatus().available` in `GET /api/dsh-diet`.
    - Call `crewLlm.replyWithCrewLlm(...)` on `action: 'crew_send'`.
  - Simplify `cordis.patch.yml` to register only `id: dsh-diet` (remove the three `preset-dsh-diet*` deep-chat workarounds).
- [ ] **Visible result.** Sending a message to Captain, Coach, Chef, or Deck Group inside `dsh-diet` calls the user's currently selected `dsh` model with zero extra API keys configured, and degrades to crew JSON replies when no model is selected.
- [ ] **Unit verification.** Add `test/crew-llm.test.js` testing streaming chunk assembly (`text-delta` and `block-end`), `finish` error fallback, abort timeout fallback, missing `agentDefaultModel` fallback, and context injection of `chapterGoal` and crew personality. Run `npm test`.
- [ ] **Live verification.** Load into `dsh web` with a configured default model in `dsh` settings, send `"今天跑完 3 公里腿有点酸"` to **健身教练** without setting `DSH_DIET_LLM_API_KEY` or `DEEPSEEK_API_KEY`. Pass predicate. Response returns `source: 'llm'` referencing the 3 km run in the coach persona. Clearing the model selection falls back to an offline coach reply with zero HTTP 5xx errors.
- [ ] **Perf verification.**
  - **Metric.** Host overhead around a mocked instant `ctx.llm.stream` call and bundle size of `lib/index.js`.
  - **Probe.** Benchmark 50 `replyWithCrewLlm` calls with an in-memory async generator mock plus `wc -c lib/index.js`.
  - **Trunk baseline.** Root host sources total 40,473 bytes (measured).
  - **Fail threshold.** Mocked call overhead exceeds 5 ms per turn or `lib/index.js` exceeds 90,000 bytes.

---

## PR-5 (`v1-web-ui-and-gameplay`)

Update the web workspace UI to surface exercise-only dice rolling, zero-loss rest, 14-day and 30-day chapter goal tracking, non-repeating naval encounters, distinct crew cards, and native `dsh` model status. Operator review is required before merge.

- [ ] **Depends on.** `PR-2`, `PR-3`, `PR-4`.
- [ ] **Files.**
  - Edit `package.json` (`dsh.client.inject`), `src/client/index.jsx`, `src/client/App.jsx`, `src/client/i18n.js`, `src/client/styles.css`, and components under `src/client/components/` (`CheckinPanel.jsx`, `SeaChart.jsx`, `CrewChat.jsx`, `EncounterBox.jsx`, `LogbookView.jsx`, `AtlasView.jsx`, `DockView.jsx`).
  - Update `README.md` to reflect the v1 build, config structure, and native `dsh` integration.
  - Add `test/client-smoke.test.js` verifying `lib/client.js` registers in a mock `window.__ModuleLoader__`.
- [ ] **Change.**
  - `src/client/index.jsx` and `package.json`. Remove unused `uiWorkspace` injection and `@deepseek-ai/dsh-client-ui-workspace` from `dsh.client.inject`. Keep `inject: ['slots', 'locale']`.
  - `CheckinPanel.jsx`. Display only the 3 exercise mode buttons (**轻度**, **常规**, **完整**) plus the zero-loss **今天休息** action with explicit non-penalty helper copy (`不断连 · 蓄力顺风 +1`). Remove `meal` from the dice grid and quick chips.
  - `SeaChart.jsx`. Render the active 14-day or 30-day chapter progress bar, chapter name, next chapter port marker, and a 14-day or 30-day toggle (calling `POST /api/dsh-diet` `action: 'set_chapter_period'`) alongside the 120-day grand voyage indicator.
  - `EncounterBox.jsx`. Render the expanded story card, cameo crew badge, and 2-choice reward preview, plus a chapter-clear celebration banner when a chapter completes.
  - `CrewChat.jsx`.
    - Remove the **带入 dsh 深聊** redirect button.
    - Display the live `dsh` model pill (`provider / model` when `llmStatus.available` is true, or `离线搭子` when false).
    - Render crew personality subtitle from `config/crew/*.json` metadata and preserve message history scrolling and unread badges.
  - `LogbookView.jsx`. Keep manual `meal`, `weight`, `activity`, `training`, and `rest` logging so meals stay recorded as journal material for v2 photo and trend analysis. Remove the old checkbox-to-dsh-draft review button.
  - Keep both warm-paper and ink-blue themes intact with zero layout overflow at `1280x800` and `1440x900`.
- [ ] **Visible result.** The 健怡 workspace operates as a self-contained naval exercise companion inside `dsh web`. Users roll only for exercise, rest without losing streaks, track both 14/30-day chapters and the 120-day voyage on the chart, read non-repeating encounters, and chat directly with crew powered by `dsh`'s own model.
- [ ] **Unit verification.** `npm test` passes all host tests plus `test/client-smoke.test.js` verifying module registration and bundle integrity.
- [ ] **Live verification.** Install packed v1 tarball into `dsh web`, open **健怡** at `1280x800`, and run this scenario:
  1. Confirm only 3 exercise modes plus **今天休息** appear on the right rail.
  2. Click **今天休息** and verify streak stays intact and lucky roll badge increments to `+1`.
  3. Toggle chapter period between 14 days and 30 days and verify the sea chart chapter target updates and persists across reload.
  4. Roll a `training_normal` check-in, resolve the triggered naval encounter, and confirm the relic or bonus updates immediately.
  5. Send a message in **营养厨子** and confirm an in-page reply arrives using the active `dsh` model without navigating away.
  6. Log a `meal` entry in **全部日志** and confirm it appears in the logbook without moving the ship or changing coins.
  Pass predicate. All 6 steps pass in both warm-paper and ink-blue themes with zero console errors and zero broken asset requests.
- [ ] **Perf verification.**
  - **Metric.** `lib/client.js` bundle size and initial panel mount render time.
  - **Probe.** `wc -c lib/client.js` plus browser DevTools Performance recording of clicking the **健怡** sidebar icon to first painted chart.
  - **Trunk baseline.** `client.js` is 60,481 bytes (measured).
  - **Fail threshold.** `lib/client.js` exceeds 95,000 bytes or initial panel mount exceeds 150 ms on a local `dsh web` host.
- [ ] **Operator review gate.** Pause after verification evidence and screenshots of both themes are posted. Merge only after operator approval.

---

## Items that stay unproven until live `dsh web` execution

1. **Loopback HTTP tests in sandbox.** `test/http.test.js` failed with `connect EPERM 127.0.0.1` inside the restricted sandbox. Codex must run `npm test` in an environment allowing local loopback sockets.
2. **Runtime boot against `dsh 0.2.2-rc.5`.** `dsh` is not installed in the sandbox environment. The `ctx.storageDomain`, `ctx.llm`, and `ctx.agentDefaultModel` contracts were verified against upstream source code (`deepseek-ai/deepseek-harness`, `qiaomu-rss-dsh`, `dsh-weread`), and must be live-tested during PR-3, PR-4, and PR-5.
3. **v0.5.0 SQLite import on real user data.** Migration correctness is unit-tested with synthetic fixtures in PR-3 and must be checked once against a copy of a real `$DSH_HOME/storages/dsh-diet/journal.sqlite` before deleting any backup.

## Implementation evidence (December 3, 2026)

- `npm test` passed all 21 checks, including loopback HTTP and a simulated 30-day voyage. `npm pack` produced `dsh-diet-1.0.0.tgz`.
- The packed plugin passed the six-step browser scenario on `dsh 0.2.2-rc.5` in warm paper at `1280 × 800` and ink blue at `1440 × 900`. The browser recorded zero console errors and zero failed requests to the plugin route. The dock displayed all five configured vessels.
- The crew replies used `ctx.llm` and the selected `dsh` adapter against a local streaming fixture. Disabling the default-model service returned an offline reply. No hosted model was exercised.
- An isolated `dsh web` profile imported a copy of the actual legacy journal. Voyage position, coins, entry counts, and message counts matched the copy. A new check-in survived restart, and the legacy copy retained its checksum.
- The client bundle was 60,474 bytes and the host bundle was 45,909 bytes. In the final browser runs, the chart painted in about 21 ms and 25 ms after panel activation. These are local measurements.
- The changes are in the current checkout. The operator review gate remains open.
