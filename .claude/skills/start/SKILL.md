---
name: start
description: CineRoll film-data build pipeline. Invoke when the user says "start" — running the per-award-year data workflow during a FULL REBUILD of master.json + DB. Three paths: (1) Standard Workflow — compare & fix excel vs auth text, build-master (TMDB+OMDB), check-matches, seed; (2) Audit path — 3-way compare (excel+export+auth), same back end; (3) Award Merge Phase — for Golden Globes/Cannes/Berlin/IMDB, merge award data into existing master.json records (no API calls), unmatched films go directly to needs-recall.xlsx. Also covers Master Cross-Check. Claude prints commands; User runs all pipeline/DB calls.
---

# CineRoll — Data Build Workflow ("start")

When the user says **"start"**, we are running the film-data build pipeline.
Full reference: `docs/DATA-WORKFLOW.md`. Workspace: this repo (`cineRoll`); raw
excels, pipeline scripts, and `master.json` all live under `backend/data/`.

### Layout (`backend/data/`)
- `scripts/*.ts` — pipeline scripts (npm scripts in `backend/package.json` point here).
- `master.json` — **canonical master file** (one row per film). Created on first
  `build-master` run. Plus working files: `master-progress.json`,
  `omdb-usage.json`, `master-fails.xlsx`.
- `awards-excel-files/<body>/` — source excels. **Step 1 fixes are saved back
  here, overwriting the original.** Bodies: `oscar`, `golden-gobes`, `cannes`,
  `berlin-international-film-festival`, `imdb`.
- `exports-excel-files/<body>/` — export/review files, per body.
- `needs-recall/needs-recall.xlsx` — single recall file for all years.

Data flow: **Excel → `build-master` (TMDB+OMDB enrichment) → `master.json` →
`seed-master` → Postgres → backend API → frontend.**

> **⚠️ Current state — FULL REBUILD.** `master.json` and the DB were wiped, so the
> dataset is being rebuilt from scratch, year by year. **Nothing is "already in"
> the data** — even previously-done years currently show **zero** on the frontend
> until we re-run the pipeline for them. Therefore **every** year, whether it
> comes in via Step 1 (new file) or the audit path, must run the **full chain**
> ending in `build-master` → `master.json` → `seed-master`. The two paths differ
> only in the **front** (how we validate the excel); they share the **same back**
> (enrich + save + seed).

## Communication style (HARD RULE)

The User gets overwhelmed by long replies. Keep answers SHORT:
- State the result in one line: ✅ all good / ⚠️ found X.
- If there are fixes, a tight table or bullet list — no walls of prose.
- Then the commands to run, **labelled Step 1, Step 2, …** in order, each as its
  own copy-paste block.
- No long explanations unless the User asks "why".

## Roles — who runs what (HARD RULE)

- **Claude never runs pipeline / DB / network commands** — not `build-master`,
  not `db:seed-master`, not `export-excel`, not `apply-overrides`, not any
  `prisma`/`db:*`. Claude **prints the exact command** and the User runs it
  locally, then pastes the output back. (TMDB/OMDB cost API quota; the DB is live
  Neon — only the User triggers those.)
- **Claude DOES do, directly and without asking:** reading/inspecting the excel &
  export files (see "Inspecting files" below), diffing against authoritative text,
  editing source excels to fix award errors, writing `needs-recall/<year>.xlsx`,
  editing `manual-overrides.json`. These are local file edits, not pipeline runs.
- After printing a command, **wait for the User's output** before declaring a step
  done. Never assume a build/seed succeeded.

## Inspecting files (no npm needed)

`backend/node_modules` may not exist, so don't rely on JS tooling to read excels.
Use Python (`python3` + `openpyxl`, already available) to dump any `.xlsx`:

```bash
cd backend/data && python3 -c "
import openpyxl
p='awards-excel-files/oscar/oscars_1929_structured.xlsx'   # or an export file
wb=openpyxl.load_workbook(p, data_only=True)
for ws in wb.worksheets:
    print('---', ws.title, ws.max_row,'x',ws.max_column)
    for i,row in enumerate(ws.iter_rows(values_only=True)): print(i, list(row))
"
```

### Source excel schema (`awards-excel-files/<body>/*.xlsx`, sheet `Sheet1`)
Columns: `Id, Award Year, Movie Name, Release Year, Film Type, Type Of Award,
Award Winner, Award Nominee`.
- **One row = one award entry** for a film. A film with N entries has N rows,
  all sharing the same `Id` (e.g. `OSC-1929-01`).
- **`Film Type`** → drives `contentType` automatically (movie / documentary /
  animation / short / tv-series / tv-mini-series). No manual categorization.
- **Win vs nomination:** `Award Winner` is **non-`NaN`** (usually = the nominee
  name, or the literal `Special Award`) → that row is a **WIN**. `Award Winner` =
  `NaN` → **nomination only**.

### Counting convention (must match the export)
- **Nominations = total award rows** for the film (every row counts as a
  nomination, wins included).
- **Wins = rows where `Award Winner` is non-`NaN`.**
- So "1 WIN, 1 NOMINATION" in authoritative text = a single winning row
  (1 nom + 1 win). Example: 7th Heaven has 5 rows, 3 with a winner →
  `oscarNominations=5, oscarWins=3`.

### Export schema (`exports-excel-files/<body>/*.xlsx`)
- Sheet **`Films`** — one row per merged film. Key columns: `title,
  originalTitle, releaseYear, contentType, director, ..., imdbRating, rtScore,
  oscarNominations, oscarWins, ggNominations, ggWins, cannes*, berlin*,
  imdbTop*Rank, cast, ..., tmdbId, imdbId, slug, sources, tmdbEnriched,
  omdbEnriched, enrichedAt`.
- Sheet **`Failed Films`** — `title, releaseYear, sourceFile, reason`. Rows that
  failed TMDB match. **Expect junk here:** category names and person-only
  entries land here and are *not* data errors (see person-only note below).

## ⚠️ Most Important Rules

1. **One merged record per film.** Every film is a SINGLE record holding ALL its
   data: cast, director, posters, links, ratings, and awards across **every**
   body (Oscar + Golden Globe + Cannes + Berlin + IMDB Top 250). A film that won
   in multiple ceremonies is still **one row** — never multiple rows.

2. **Same title + different year = different films.** Movie B (2000) and
   Movie B (1949) are separate records. Never merge on title alone.

3. **TMDB is primary for release year.**
   - Excel year vs TMDB year differs by **≤ ±2 years** → silently adopt TMDB's
     year (no asking).
   - Gap is **larger** (e.g. Excel 2010 vs TMDB 1939) → **stop and ask** first.

4. **Duplicate matching order:** (1) TMDB ID → exact match = same row;
   (2) Title + release year via TMDB search.

5. **Mismatch handling (Excel vs authoritative text) — route by which field is wrong:**
   - **Identity error** (wrong movie **name**, or anything that changes *which*
     film it is, e.g. release year): correct the value, then put that film into
     `needs-recall/<year>.xlsx`. It does **NOT** enter the main data this round —
     a wrong name/year means the API match would be the wrong movie, so it needs
     a clean separate re-fetch.
   - **Non-identity error** (awards: category, winner/nominee, win-vs-nomination,
     counts, award type): **fix inline**, write a new corrected Excel, and add
     straight into the data. **No recall.**
   - **No errors:** straight into data.
   - → **needs-recall is reserved ONLY for identity-level errors.** Award errors
     are always fixed in place.

## Standard Workflow (one award-year file at a time)

Commands must work whether the User is at the repo root OR already in `backend/`.
So prefix with the **absolute** backend path (not bare `cd backend`, which fails
when already inside it):
`cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run …`
Always give commands in this full self-contained form, labelled Step 1, Step 2, …

1. **Compare & fix** — User gives the `.xlsx` path + authoritative pasted text.
   Diff them. **Pasted text is the source of truth.** Apply Rule 5: fix award
   errors inline into a corrected `.xlsx` (saved into `awards-excel-files/`);
   send identity-error films to `needs-recall/needs-recall.xlsx`.

2. **Enrich + categorize** — this is `build-master`, which calls **TMDB**
   (metadata) **+ OMDB** (ratings; free tier 1,000/day, so it batches 50 unique
   films per run and tracks usage). `contentType` is read automatically from the
   source excel's **`Film Type`** column. Re-run the SAME line until it prints
   `✅ All N unique films in this file are done!`:
   ```
   cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run build-master "oscar/oscars_1929_structured.xlsx"
   ```

3. **Check matches (MANDATORY after every build)** — `build-master` can match a
   film to the **wrong** TMDB movie and still print "all done, no fails" (e.g.
   "Underworld" → "Romance of the Underworld"). This step catches that by
   comparing each film's stamped Excel origin (`_sourceTitle`/`_sourceYear`)
   against the TMDB title/year it landed on.
   ```
   cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run check-matches -- "oscar/oscars_1929_structured.xlsx"          # report
   cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run check-matches -- "oscar/oscars_1929_structured.xlsx" --apply  # route flags → needs-recall
   ```
   - Report-only by default. Review the flags **with the User**; a flag can be a
     real wrong match **or** a legit foreign/retitled film (false positive).
   - **False positives** (legit title variants, e.g. "Four Devils"→"4 Devils",
    "Hollywood Revue"→"The Hollywood Revue of 1929"): add the tmdbId to
    `data/match-accept.json` and check-matches skips it forever.
  - `--apply` routes each confirmed wrong match to `needs-recall/<year>.xlsx`
     (with the wrong-match noted), removes it from `master.json`, and pulls its
     rows from the source excel — all with `.bak` backups. Same effect as Rule 5's
     identity-error path, automated. **Never seed until this is clean.**
   - Recall entries keep the original Excel year — fix the year + pin the correct
     `tmdbId` before the recall re-fetch.

4. **Export** — give the User the command:
   ```
   cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run export-excel -- --label=oscars-1929
   ```
   After the User runs it, **Claude reads the export file** and checks for corrections
   (wrong titles, scores, contentType, etc.).

5. **Apply corrections if needed** — only if the User sent score/data corrections.
   Edit `manual-overrides.json`, show planned changes, wait for approval, then:
   ```
   cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run apply-overrides
   ```
   After apply-overrides, regenerate the export with only the corrected films (no `--all`),
   named `corrected`:
   ```
   cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run export-excel -- --label=oscars-YYYY-corrected
   ```
   **If the User sent no corrections, skip this step entirely — go straight to seed.**

   **Score format:** when the User provides scores, decimal = `imdbRating` (e.g. 5.6),
   whole number = `rtScore` (e.g. 56).

6. **Seed** — load `master.json` into the DB (what the frontend reads).
   **Claude always sends the seed command after each year; the User decides when
   to actually run it** (e.g. batch several years, then seed once). So: provide
   the command, don't assume it's been run.
   ```
   cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run db:seed-master
   cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run verify-seed   # optional sanity check
   ```

## Audit path (year that already has an excel + export from a prior build)

When a year was processed in an earlier build, the User provides the **excel**,
the **export file**, AND the **authoritative data**. The audit path is **only a
stronger Step 1** — a 3-way comparison instead of 2-way. **It is NOT read-only
and it does NOT stop at verification.** After the comparison confirms the year:
**run the same back end as a new file → `build-master` → `master.json` → seed.**
A clean audit (no fixes needed) still gets built and seeded — that's how the
film appears on the frontend (see FULL REBUILD note above).

Steps:
1. **3-way compare** — diff authoritative text ↔ excel ↔ export. Apply Rule 5
   (award errors fixed inline; identity errors → `needs-recall`). The export's
   richer per-category layout lets you check winner/nominee, not just counts.
   **Also flag any films with `contentType=None` in the prior export upfront** —
   these failed TMDB matching before and will fail again unless resolved first.
2. **build-master** → `master.json` (re-run until `✅ All N ... done!`).
3. **check-matches** (MANDATORY) — catch wrong TMDB matches; route confirmed ones
   to `needs-recall` with `--apply`. Don't seed until clean.
4. **Export** — always regenerate and check:
   ```
   cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run export-excel -- --label=oscars-YYYY --all
   ```
   Claude reads the new export and checks for corrections.
5. **Apply corrections if needed** — only if the User sent corrections. Edit `manual-overrides.json`
   + run `apply-overrides` + regenerate export (no `--all`, named `corrected`).
   **If no corrections were sent, skip entirely — go straight to seed.**
6. **Seed** (User runs when they choose).

Read-only helper scripts for the comparison step (no API; they audit only, they
do **not** enrich or seed):
```
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run verify-corrected                              # audit all files
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run verify-corrected -- oscars_1936_structured.xlsx
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run dedup-master -- --dry      # preview duplicate-row merges
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run dedup-master               # apply (backs up master.json)
```
> **Trusted values:** when an export file from a prior build exists, its
> **release year**, **RT score**, and **IMDB score** are CORRECT — preserve them,
> do NOT overwrite. Only fix genuinely wrong data.

> **Person-only award entries (no film) are not data errors.** Some authoritative
> entries name a **person, not a film** (e.g. Title Writing → Joseph Farnham /
> George Marion Jr.; Engineering Effects → Ralph Hammeras / Nugent Slaughter at
> the 1st Academy Awards). A film-centric dataset (one row per film) has nothing
> to attach them to, so they correctly fall out into `master-fails.xlsx` / Failed
> Films and never enter the data. Don't try to force them in; note them and move
> on unless the User says otherwise.

## Award Merge Phase — Golden Globes, Cannes, Berlin & IMDB

For non-Oscar award bodies, most films are **already in `master.json`** from Oscar
processing. This phase adds their award data with **no API calls**. Run the phases
in order, each as its own labelled command block.

**Phase 0 — Compare & fix** — same as Standard Workflow Step 1 (diff excel vs auth
text, fix award errors inline, identity errors → needs-recall). No command; Claude
does this locally before Phase 1.

**Phase 1 — check-merge (preview)** — see which films merge vs. go to needs-recall:
```
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run check-merge -- "cannes/cannes_1946_structured.xlsx"
```

**Phase 2 — merge-awards** — for each film in the excel:
- **Already in `master.json`** → merge award data (nominations, wins, categories)
  into the existing record directly. No API call.
- **Not in `master.json`** → appended directly to **`needs-recall/needs-recall.xlsx`**.
  No pending-enrichment step.
```
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run merge-awards -- "cannes/cannes_1946_structured.xlsx"
```

**Phase 3 — recall-apply (report)** — for the films Phase 2 routed to needs-recall.
Claude first writes the pasted ids into `needs-recall/stale-batch.txt`, then:
```
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run recall-apply -- --batch
```

**Phase 4 — recall-apply (apply)** — write those records into `master.json`:
```
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run recall-apply -- --batch --apply
```

**Phase 5 — seed (last step)** — load updated `master.json` into the DB.
```
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run db:seed-master
```

> **Merge and recall are separate passes.** Phases 1–2 merge awards onto films
> already in master; Phases 3–4 pull the unmatched films in via TMDB re-fetch.
> Never fold recall into the merge — run them as distinct phases.

> **`pending-enrichment.xlsx` is no longer used.** Unmatched films go directly to
> `needs-recall/needs-recall.xlsx`. The merge-awards script writes there automatically.

---

## Phase: Oscar Master Cross-Check

Run **once after all Oscar Excel files are processed** to verify Excel ↔ master.json consistency.

**Two-step: always show output first, apply only after user confirms.**

```
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run oscar-cross-check           # report only
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run oscar-cross-check -- --apply # apply after confirm
```

What it checks:
- **Excel → master**: every Oscar Excel film must be in master.json with matching `oscarNominations`, `oscarWins`, `oscarCategories`.
  - Missing from master AND not in needs-recall → adds to needs-recall.
- **master → Excel**: every master record with Oscar data must be traceable to an Oscar Excel file.
  - Not traceable → Oscar fields cleared in master.json.
- **Mismatches** (count/category differs): reported only, no auto-fix.

Reads both `awards-excel-files/oscar/` and `awards-excel-files/oscar/done/`. Skips `.bak` files. Deduplicates cross-folder.
After `--apply`: re-seed the DB if master.json was modified.

---

## Phase: STALE recall rows (`recall-apply`)

`check-matches` flags films whose stamped origin no longer matches any source row
("stale stamp"); they're added to `needs-recall/merged-needs-recall.xlsx` as
`STALE-####` rows (the `####` = the pinned correct tmdbId; awards come from the
all-awards name scan across every body). Full reference: `docs/DATA-WORKFLOW.md`.

**When the User pastes a batch of STALE rows, run `--batch` (HARD RULE).** Claude
writes the pasted ids (one per line) into `needs-recall/stale-batch.txt`; `--batch`
then processes **only** those ids — nothing else, regardless of how many STALE rows
exist or what's in master. Works for 10 or 100, the User never types an id. Claude
rewrites the file for each new paste. Never use blanket `--stale` (all 145+ rows)
unless the User explicitly asks for all.

```
# (Claude first writes the pasted ids into needs-recall/stale-batch.txt)

# REPORT ONLY — exactly the pasted batch; writes nothing:
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run recall-apply -- --batch

# APPLY — write just those into master.json (after reviewing the report):
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run recall-apply -- --batch --apply

# Re-seed:
cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run db:seed-master
```

---

## Cautions

- **Never run `prisma migrate dev`** — the Neon DB's migration history drifts from
  the live schema, so it tries to **reset (wipe) the whole database**. Apply
  schema changes by hand (`ALTER TABLE` + `prisma migrate resolve --applied`).
- `enrich.ts` / `omdb-enrich.ts` / `seed.ts` are **legacy** (old pre-master
  pipeline). The real flow is `build-master` → `seed-master`.

## Command argument conventions (verified against the scripts)

- **`build-master`** takes ONLY the excel path, **relative to
  `awards-excel-files/`, including the body folder**:
  `cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run build-master "oscar/oscars_1929_structured.xlsx"`.
  - It auto-batches **50 unique films/run** (`BATCH_SIZE`); the start index is
    tracked in `master-progress.json`, so just **re-run the identical line** until
    it prints `✅ All N unique films in this file are done!` (or `✅ This file is
    already fully processed`). Daily OMDB cap = 1000 calls.
  - The header comment mentions optional `<start> <count>` args — **ignored by the
    code**, don't bother passing them.
- **`export-excel`** flags: `--label=`, `--source=`, `--all`. The **label prefix
  is a specific token** (not the folder name), and the source excel + export
  subfolder are auto-derived from it:
  | label | source excel | export folder |
  |---|---|---|
  | `oscars-YYYY` | `oscar/oscars_YYYY_structured.xlsx` | `oscar/` |
  | `goldenGlobes-YYYY` (camelCase) | `golden-gobes/goldenGlobes_YYYY_structured.xlsx` | `golden-gobes/` |
  | `cannes-YYYY` | `cannes/cannes_YYYY_structured.xlsx` | `cannes/` |
  - **Berlin / IMDB are NOT auto-derived** — pass the path explicitly via
    `--source=berlin-international-film-festival/<file>.xlsx`.
  - `--all` includes films already in master (default = **new-only**). Default
    label is `export` (exports everything) if `--label` is omitted.
  - Example: `cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run export-excel -- --label=oscars-1929`.
- **`verify-corrected`** takes a bare filename (no body folder), or nothing to
  audit all: `cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run verify-corrected -- oscars_1936_structured.xlsx`.
- **`check-matches`** takes the same body-prefixed path as `build-master`, plus
  optional `--apply`:
  `cd /Users/aliet/Documents/Anahita/code/cineRoll/backend && npm run check-matches -- "oscar/oscars_1929_structured.xlsx" [--apply]`.
  Read-only without `--apply`. Relies on the `_sourceTitle`/`_sourceYear` stamp
  that `build-master` now writes (legacy films without the stamp fall back to a
  weaker "is the title present in the source excel?" check).

## Per-year decision flow (recap)

```
got a year →
  is there an export file from a prior build?
    no  → Standard Workflow: [1] compare(auth↔excel)+fix → [2] build-master
          → [3] check-matches → [4] export-excel → Claude checks export
          → [5] apply-overrides (if corrections needed) → [6] seed
    yes → Audit path:        [1] 3-way compare(auth↔excel↔export)+fix (flag contentType=None upfront)
          → [2] build-master → [3] check-matches → [4] export-excel --all
          → Claude checks export → [5] apply-overrides (if corrections needed) → [6] seed

both paths: ALWAYS run check-matches after build-master and clean any wrong
matches (→ needs-recall) before seeding. ALWAYS regenerate + check export before
seeding — if corrections found apply first, then seed; if clean seed directly.
Claude prints commands, User runs them; seed command always sent, User chooses when to run it.
```

## On invocation

When the user says **"start"**:
1. Acknowledge we're in the CineRoll data-build workflow and note the **FULL
   REBUILD** state (everything must be re-built + re-seeded).
2. Ask for (or use, if already provided) the year's inputs:
   - the **source excel path** (under `awards-excel-files/<body>/`),
   - the **authoritative pasted text** (source of truth),
   - the **export file path** if one exists from a prior build (→ audit path).
3. Inspect the files with the Python dumper. If an export exists, **immediately flag
   any films with `contentType=None`** — these need TMDB IDs resolved before building.
   Then do the diff, apply Rule 5, and walk the per-year flow above — printing each
   command for the User to run.
