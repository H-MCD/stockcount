# Stock Count — notes for Claude

Read this first. It records everything agreed with the owner (Hemanth) so a new session can carry on without
re-asking. Keep it up to date whenever a decision or feature changes.

## What this is
- A phone-only stock count web app for a McDonald's store (owner uses it only on his iPhone, often added to the
  Home Screen). One file: `index.html` (plain HTML/CSS/JS, ~150 KB, **not** scrambled — edit it directly).
- Repo: `H-MCD/stockcount`. **Whatever is on `main` is live** via GitHub Pages: https://h-mcd.github.io/stockcount/
  (Pages was just switched on by the owner, Nov 2026). Preview any branch with
  `https://raw.githack.com/H-MCD/stockcount/<branch>/index.html`.
- Started as a copy of a Replit app (https://stock-count-tracker--kbhemanth2001.replit.app/), then a claude.ai
  artifact, then Netlify. A native iOS app was dropped to avoid the Apple developer account.
- A separate project, the breaksheet tool, lives in `H-MCD/MCD7012-Breaksheet` (has its own CLAUDE.md). Don't mix them.

## Owner's rules (always follow)
1. **No Claude/AI labels on commits.** No `Co-Authored-By`, no session links, no AI mentions in commit messages.
   In this repo: `git config user.name "H-MCD"` and `git config user.email "hemanthkrishnaprasadbindu@gmail.com"`.
2. **Work on a branch, show the owner (preview link + screenshots), push to `main` only when he says yes.**
   Always end with "Shall I push it to main?". Small bug fixes he reports may go straight to main.
   Never force-push or rewrite `main`: to make `main` match a branch, copy the file over and make a normal commit.
3. Plain, non-technical language with the owner. Short replies (he's on his phone).
4. Owner likes "advanced" / premium-feeling interactions, but rejects a lot: for visual changes offer a short list of
   options or a mockup first.
5. Data stays on the phone. No accounts, no server (except the optional Google Sheets sync he set up).
6. Data must never be lost: keep `localStorage` keys and data shapes compatible.

## How the app is built (key facts)
- `localStorage`: `sc.rows` (rows), `sc.sessions` (saved counts), `sc.draft` (unsaved count in progress),
  `sc.theme` (look/colour/font/motion settings).
- Sections: `SECTIONS = ["Stock room","Chiller","Freezer"]`; count pages `PG = [...SECTIONS,"Buns"]` — all
  `BUNS-*` rows show on their own "Buns" page (labels Trays / Sleeves / Individual).
- Views: `home`, `enter` (counting), `history`, `detail`, `settings`, `manage`. `render()` rebuilds `#app`.
  While counting, `<html>` has class `v-enter`.
- Counting screen: one section per page, **swipe left/right** between pages (touch handler calls `setSec`),
  `fitRows()` scales cards to fit the screen without scrolling (compact grid on small screens). Edit mode
  (`editId`) scrolls instead.
- Two looks (Sticker now switched off, see Decisions): **Sticker** (was default, `<html class="stk">`, cream paper, black outlines, section colours) and
  **Classic** (`TH.look==="classic"`, black + red). Note: `.stk canvas{display:none!important}` hides every canvas
  in the Sticker look — override per element if you add a canvas.
- Header logo: the owner's personal thin red spider-like "H" (reused in his other apps).
- "+" next to a box adds an amount to what's there (with an "Adds" trail saved in the count).
- Save shows a falling-crates animation (`crateRain`). Motion respects `prefers-reduced-motion` / the Motion setting
  (`motionOn()`).
- Google Sheets cloud sync (Apps Script) lives in Settings (`syncNow`, `syCard`…). Face ID lock (`lockOn`…).

## Save / Cancel on the counting screen (current, Nov 2026)
- **Long-press ring**: hold still ~450 ms anywhere on the counting screen (also on a box). The page dims and a ring
  opens with ✕ Cancel (left) and ✓ Save (right). Slide onto one + lift (haptic + ripple), or lift first then tap.
  Tap outside / Esc closes. Code: `#rad`, `radShow`, `radHide`, `radPick`, `lpEnd`, `lpTime`.
- **No visible Save/Cancel bar and no hint text** at the bottom (owner removed "Hold to save or cancel").
- Text selection / iOS copy menu is blocked on the counting screen (`.v-enter *{user-select:none}`, `selectstart`
  and `contextmenu` prevented) — otherwise holding selected all the text on iPhone.
- `#app.nosc` sets `touch-action:none` when the page doesn't scroll, so iOS doesn't cancel the hold-and-slide.
- The section swipe is delayed 40 ms and skipped if the ring is open / was just used (`radOpen`, `lpTime`).
- The old "hold an empty box to add ~ (approximate)" gesture was **removed** (it clashed). Old saved counts still
  show "~".

## Large counts (Nov 2026, branch `large-counts`)
- **Names on screen (6 Dec):** the normal count is shown as **Daily counts** (home hero, was "Ready to count?"); Large
  counts are shown as **Full Counts** everywhere ("Weekly / Monthly Counts" was too long). Code names (`lg*`, `view==='large'`, `sc.lg`) unchanged.
- Separate section from the normal count: Home → **Large Counts**. Owner scans the store's printed
  "Inventory Count List" sheets (8 pages, ~33 items each: IL, Item no., Status, Description, Case Unit / Sub Unit /
  Unit columns like CSE / INR / SLV / BOX / IN). **Only the printed text is read** — he writes/enters the numbers in
  the app, not on paper. No handwriting OCR, no AI/API.
- OCR: tesseract.js 5.1.1 loaded on first scan from jsdelivr (`lgLib`), English, page mode 4. Photo is scaled
  (short side up to 2600 px, small photos enlarged up to 1.5×) and greyed (`lgImg`). `lgParse` finds rows by item number (`50463/935`), the description,
  the units (fuzzy: `lgUnit`), the page's location title (e.g. "Stock Room"), date and store.
- Views: `large` (scan button, continue draft, saved list), `lenter` (the "temp count" page: date, Add page,
  Fix list, search, one card per item with a box per unit + "+" add), `ldetail` (saved count, Edit / Delete).
  Save / Cancel = the same long-press ring (capture listener routes it to `lgSave` / `lgCancel`; ring is off while
  fixing the list). `<html>` gets `v-len` while on `lenter` (blocks text selection like `v-enter`).
- Storage: `sc.lg` (saved large counts: `{id,date,store,pages,items:[{no,name,loc,u:{c,s,n},v:{c,s,n}}]}`),
  `sc.lgdraft` (temp count: items + `v` keyed by item no), `sc.lgcat` (item catalogue by item no; only entries with `f:1` = fixed by the owner are used — remembers the
  owner's name/unit fixes so later scans use them).
- Each page is read **twice** (page mode 4, then 11 "sparse") and rows are rebuilt from word positions
  (`lgWords`: finds item numbers, also split ones like `5007 1/249`, then takes words on the same row, allowing for
  a tilted photo). Results are merged per item number (`lgMerge`, best name by `lgNameScore`) and kept in page order.
  Names scoring < 8 show as "? Unreadable – fix name".
- Rows are **traced word by word** from the item number to the right (`lgWords`), so each row can follow a tilted /
  curved photo (perspective makes bottom rows slope much more than top rows). Half-read numbers are recovered
  (`647/176` → `50647/176`, `50456/` + the full number from the other reading). `lgCombine` merges the two readings +
  the plain text and sorts by page position.
- **Owner's rule (1 Dec): no filtering.** Everything read off the paper must appear in the app — never drop an item
  as a "duplicate" or "misread" (a de-dupe step once removed the real CUP HOT-0.4L). Only the same item number is
  merged; a half-read number (`50456/???`) is folded into the full one only if exactly one matches, otherwise shown as is.
- **Table reader (1 Dec, main path — owner's idea "find the table border first"):** `lgGrid` finds the ruled lines
  (Hough on a dark-pixel mask, slopes up to ±0.36; a ruled line must be dark ≥60 % of the way across the table, text
  lines aren't), follows the row lines down the page (fills up to 2 missed lines from nearby weaker peaks), then
  `lgTable` redraws the table flat **cell by cell** (each cell from its 4 corner crossings, so bends/perspective are
  fine; cell borders blanked). `lgReadTable` reads each column 8 rows at a time (page mode 6); unit columns (right of
  the widest = description column) are enlarged 3×, lighting-evened and black-and-white (`lgBoost`). Columns are
  identified by content (item numbers, "Active", case words, "IN"); a missed column line just merges two columns.
  Table numbers are trusted, except when both rough readings agree on a number 1–2 characters off (then that wins).
  Rough-reading leftovers that are only misreads of a table row are dropped (no real row is ever dropped).
  Results on the owner's photos: clean 33/33 items, 32 names, 31/33 units; written-on 33/33, 29 names, 26 units.
  An item the table missed (no row) is placed next to the table row nearest it on the photo, not at the end
  (owner saw LID-HOT CUP at the bottom, 1 Dec).
  If no table is found, the older paths below are used.
- **Straightening + column reading (1 Dec, `lgRect`):** after the two readings, guide points per row (item number,
  "Active", description start, case unit, sub unit, "IN") give each column as a smooth curve; the photo is re-drawn
  flat with a mesh warp (`lgWarp`, handles bent pages), table lines are erased for the unit columns (`lgNoLines`),
  then each column is read on its own (page mode 6). Column names replace weaker names; units only replace when a
  unit word was actually read. Owner chose "improve the free reader" over Claude/AI reading.
  On the compressed test photos: clean 32/33, names 27, units 23; written 33/33, names 31, units 23.
  Real phone photos are ~2× sharper — ask the owner for full-size files (Share → Save to Files → attach) to tune.
- **PDF upload (1 Dec, branch `pdf-upload`):** "📄 Upload the PDF" button on the Large counts page (the scan picker also
  takes PDFs). pdf.js 3.11.174 from jsdelivr (`lgPdfLib`). A PDF with real text (from the system) is read exactly from
  its text, no OCR (`lgPdfText` → `lgParse`, all pages at once, instant). A scanned PDF (pictures only) is rendered
  per page (`lgPdfImg`) and read like a photo (`lgOcr`). Big photos are shrunk to ~2000 px before the table finder.
- **Paddle reader (4 Dec, branch `paddle`, owner asked for "a small open source AI"):** PP-OCRv4 recognition model
  (`ch_PP-OCRv4_rec_infer.onnx` 10.8 MB from `@gutenye/ocr-models@1.4.2` on jsdelivr) run with onnxruntime-web 1.17.3
  (wasm, 1 thread, ~10 MB) — ~21 MB downloaded once, cached by the browser; fails → old reader (`lgPdFail`).
  `lgPaddle` loads, `lgRec(canvas)` reads one cell (48 px high, BGR, (x/255-.5)/.5, CTC decode). In `lgReadTable`
  Paddle reads every table cell; names are still also read by tesseract (`tessCol`) because Paddle drops spaces/dots:
  tesseract name wins unless it's a fragment of Paddle's, and look-alike letters (S/5, O/0…) take Paddle's char.
  Unit cells with no unit word fall back to tesseract's reading. Sub unit = the column right after the case column only;
  empty only if blank or dots/dashes (handwriting digits ≠ empty → INR default).
  Results: clean photos 33/33 items, 33 names, 33 units (was 32/31); written-on 33, 29 names, 28 units (was 29/25-26).
  Also fixed (all readers): a rough-reading leftover is only treated as a misread of a table row if it sits next to
  that row on the photo (a 2-character match anywhere had swallowed the real LID-.4L/.5L COLD CUP).
  Test: /tmp/t46.py routes the CDN files to local copies (/tmp/pocr).
- **Keep scanning (4 Dec, branch `keep-scan`):** after scanning ONE photo (not a PDF, not several picked at once),
  `lgNext` asks "Page N added · Scan the next page?" — Done / 📷 Next page. Next page opens `lgCam` (file input with
  `capture="environment"` = camera straight away), called synchronously from the tap (iOS needs a user gesture).
  Picking 7 photos from the library at once already worked (`lgFile.multiple`).
- **Readers bundled + faster (5 Dec, branch `faster`):** all reader files live in `lib/` (~42 MB: tess/, ort/,
  paddle/, pdf/ — see lib/LICENSES.txt); jsdelivr only as fallback (`lgScript`, `lgCDN`). `sw.js` (service worker):
  lib/ cache-first in Cache Storage `sc-lib-v1`; the page is network-first (saved copy offline); it adds COOP/COEP
  (+CORP on lib/) so the page is cross-origin isolated → ORT uses threads (min(4, cores−1)). Lib responses MUST get the
  headers too or the tesseract worker (workerBlobURL:false) hangs. App asks the SW to pre-save the readers 2.5 s
  after opening (`lgKeepStart` → {warm:[…]}); Large counts shows "✓ Reader saved on this phone" (`sc.lgready`).
  Opening Large counts starts both tesseract workers + Paddle in the background (`lgWarm`, `lgWorkers`, `lgPaddle`
  memoised; `lgTO` timeouts so nothing hangs). Scan: the two rough passes run on two workers (`lgW`, `lgW2`) at the
  same time as the table reader; `tessCol` waits for `lgWGate`. Paddle cells are cut to their ink (not the
  description column), empty cells skipped, IL / status / IN columns not read (found from the first 4 rows).
  Test over http (service workers need it): /tmp/t51.py serves the repo on localhost:8766.
- **Smart camera (6 Dec, branch `smart-cam`):** Large counts main button "📷 Scan pages" (and "📷 Add page") opens
  `lgSmart`: getUserMedia back camera (ideal 3840×2160) full screen (`#lgsc`, `html.v-sc`). Every 380 ms an 800 px copy
  of the frame runs `lgGrid` → red outline of the table + hint: Too dark / Move closer / Move back / Hold the phone
  flat (top vs bottom width) / Turn the phone / Hold still (frame difference + sharpness vs best seen). Good for 3
  checks in a row → auto photo (flash, page counter). Then it waits for the scene to change ("Next page") before the
  next auto photo. Manual shutter too. Photo = full video frame (Android: `ImageCapture.takePhoto`). Pages are read
  in the background (`lgSC.q`, `lgAddPage`), progress in the camera's status line (`lgOv` routes there while
  `lgSC.on`). Done / ✕ → waits for the last page → temp count page. No camera / denied → the old picker (`lgCam`).
  "🖼 Choose photos" = old library picker; PDF unchanged. Test: /tmp/t54.py (Chromium fake camera from a .y4m made
  with ffmpeg from the owner's photo; 1080×1440 frames gave 33/33 items + 1 extra, 31 names, 32 units).
- `lgGrid` (6 Dec): the last column ("Unit"/IN) often has a faint right border, so one more vertical line to the right
  is accepted at cover > .45 if it's 0.35–1.6 column widths away and parallel — the camera outline now covers the
  Unit column (owner noticed it stopped at Sub Unit). Reading results unchanged (clean 33/33/33, written 33/29/28).
- **Rejected (1 Dec): a word list / dictionary to fix names.** Owner: the item names change all the time, the sheet
  was just a sample — names must come from the page only, no guessing from a fixed list.
- Sub unit: if a row reaches "IN" with no INR/SLV seen → none; if unknown → INR (most rows have INR).
- Test harness idea: score against the true contents of page 1 (33 items) — see the conversation of 30 Nov.
  On the owner's clean photo (sent compressed, 1512 px wide): 29–33/33 items, ~26–31 names, ~2/3 units right.
- Owner reported (30 Nov) the first 7 items missing and a few wrong names → fixed by the two passes + row rebuild.
  On his written-on photo of page 1: all 33 items found in order; ~4 names under heavy pen marks still need "Fix list".
  Clean, unwritten pages read better.

## Decisions — rejected or undone (don't re-propose as-is)
- Save/Cancel tried and dropped: plain bottom bar, swipe-up sheet (branch `swipe-save`), top "island" pill
  (`island`), drag-to-drop orb (`orb`), draw ✓ to save / ✕ to cancel (`draw` — was live, but swipes drew lines).
- Auto-save with no Save button — rejected: the owner wants to save/cancel **manually**.
- The real iPhone Dynamic Island / Live Activities — impossible from a web app; owner dropped it.
- Voice entry — removed. Compact swipe-paged count screen was tried once and reverted earlier.
- **Paper look (4 Dec, owner's pick from mockups; default):** `<html class="pp">`, ivory card stock (`--bg #efe9df`),
  soft raised cards, number boxes pressed into the paper (inset shadow), italic Georgia titles, red ink; always light.
  Settings → Look: Paper / Classic (Appearance light/dark only shown for Classic). CSS block `/* ===== Paper look`.
  Rejected first: neon / receipt / ember glass / crate, and spider web / store map / count fingerprints (owner wants
  "simple but elegant and unique").
- **Sticker look dropped (4 Dec):** owner doesn't want it. App is always Classic (`stk` class never set, Look picker
  removed from Settings; Sticker CSS left in place but unused; old `TH.look` values ignored). Classic hides the
  sticker-only count header bits (`.pgt`, `.pgm`).
- **No descriptions (8 Dec):** owner asked to remove all descriptions: help paragraphs, Settings explanations, page
  taglines ("Your history", "Make it yours", "Scan a count sheet"…), home card subtitles that only describe. Kept: counts
  ("0 saved", "16 of 16 rows active"), empty-state lines, dialog messages, status lines. Don't add new help text.
- Green theme (he wants black/red). Export option / custom domain not needed.
- 6 Dec: shown mockups for green/black/red (Forest, Paper green, Racing) and yellow/black/lavender/white (Night,
  Daylight, Bold) — owner: "let it stay as it is" (Paper look stays).

## Open items (as of 25 Nov 2026)
- GitHub Pages deploy failed once (deploy step only); "Re-run" via the API returned 500, so a new commit to `main`
  was pushed to redeploy. If it happens again, push any new commit to `main`.
- Old branch `stock-count` in `H-MCD/MCD7012-Breaksheet` should be deleted (created by mistake; owner to delete
  or ask).
- Leftover preview branches here (`swipe-save`, `island`, `orb`, `draw`, `longpress`, `swipe-fix`, `nosel`) can be
  deleted if the owner agrees.

## How to test a change
- Playwright + Chromium: `p.devices["iPhone 13"]` (viewport 390×664). Load `file:///…/index.html`.
- Use **real touch** via CDP (`Input.dispatchTouchEvent`) for swipes/holds — mouse drags behave differently
  (pointercancel) and don't fire the touch swipe handler.
- Check: hold opens ring, slide to Save → "Save anyway?" dialog when sections are empty → saved in `sessions`;
  slide to Cancel → "Discard this count?"; quick tap doesn't open the ring; swipes change section; typing in boxes
  and "+" still work; no page errors; both looks (Sticker and Classic); reduced motion.
- Send the owner screenshots + the raw.githack preview link of the branch.
