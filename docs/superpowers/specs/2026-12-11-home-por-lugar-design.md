# Home without the scroll, organised by place

Design, 11/12/2026. Status: waiting for approval.

## Why

The home page is 12.5 screens tall on a phone (10,138 px at 375x812) and 8.8 on desktop.
Visitors will not scroll that far, so most of the site is never seen.

The site will also grow from one room (SP's federal deputies) to four kinds of room:
vereadores in every major capital, deputados estaduais, deputados federais and senators.
The owner decided the site is organised **by place**: a visitor picks a state or city and
sees who represents them there, one plenário per house. No room is then larger than about
94 desks, so the pixel-art scene keeps working.

This project does two things and nothing else:

1. Rebuilds the home so each view fits in one or two screens.
2. Moves the data out of `app.js` into one file per place and house, so another house of
   the same kind (the other 26 federal benches) is added as a file and an index entry, with
   no change to the site code.

## Goals

- Phone (375x812): the opening view is at most 2 screens tall. No view is more than 3
  screens tall in its opening state. Today the page is 12.5.
- Desktop (1024x768): the opening view is at most 1.5 screens tall, measured with a ficha
  open on Resumo.
- Everything that is on the page today is still reachable, in at most two taps from the
  opening view.
- Site code holds no data and no text tied to one place or one snapshot (see "What stays
  in code"). The place and house come from the address.
- Old links keep working: `/d/{id}`, `/#d={id}`, `/#c={ids}`.
- First load is lighter: today 395 KB of script must arrive before anything draws.
  Portraits (about 202 KB of that) load after the first draw. That is the whole target;
  there is no byte budget and no minifier is added.

## Non-goals

- No new data, no new houses, no other states. Only `sp/camara` exists after this project.
- No automatic collector. The data stays the 02/12/2026 snapshot.
- No visual restyle: same palette, fonts, pixel art and Portuguese copy tone.
- No change to the Jornal page, to Firestore rules or to reaction keys.
- No framework and no bundler. The site stays plain static files on the free Firebase plan.

## Anti-goals

These would make the project a failure even if the scroll numbers are met.

- Hiding source or date. The promise "sempre com fonte e data" holds for folded items:
  the one-line form of a feed item still shows its date and its source.
- "Em breve" doors. The place and house switcher shows only what has data.
- Losing keyboard or screen-reader access. Every fold, tab and sheet works with a keyboard,
  has the right pressed/expanded state, and respects `prefers-reduced-motion`.
- Anything that needs login, personal data, a paid plan or a looser Content-Security-Policy.

## Approaches considered

- **A. Restructure the page only.** Sections become tab views; data stays baked into
  `app.js`. Fastest, but data loading has to be redone before any second house.
- **B. Restructure and split the data out now.** Same visible result as A, plus one data
  file per place and house and an address that carries both. **Chosen by the owner**: the
  extra plumbing is small and every later house becomes "add a file".
- **C. Rewrite on a framework.** Ruled out: weeks of work, a build step the project does
  not have, and nothing a visitor would notice.

## The page

### Phone (up to 900 px wide)

```
┌──────────────────────────────┐
│ ▟▙ Plenário de bolso    🔍 ? │  header, one line
│ São Paulo · Câmara dos Dep.  │  place line (a picker once there is a choice)
├──────────────────────────────┤
│        [ plenário ]          │
│ PRESENTES 68 · AUSENTES 2    │
│ ‹ PL · PT · PSD · PSOL · … › │  party chips, one sideways row
│ ‹ placar da semana  ● ○ ○  › │  swipe strip
│ Quem você segue (folded)     │
├──────────────────────────────┤
│ Plenário│bem-te-vi│Partidos│Bancada│Jornal │  fixed bottom bar
└──────────────────────────────┘
```

**Header.** One line: logo and name, a search button and a "?" button. The search button
opens the existing general search as a full-width field with its results below. The "?"
button opens a small panel with the plenário legend, the snapshot date line ("Retrato de
…, ainda não é ao vivo") and the link to Sobre. The snapshot date also stays visible in the
place line in short form.

**Bottom bar.** Five entries. Four switch the view in place; Jornal is a link to `/jornal`.
Only the active view is displayed. The bar is a `nav` with `aria-current` on the active
entry.

**Views.**

| View | Holds |
|---|---|
| Plenário | scene, LED counts, prev/next, party chips, placar strip, "Quem você segue" |
| bem-te-vi | feed tabs, feed, Conquistas row |
| Partidos | destaque tiles, Raio-X table |
| Bancada | Comparar panel, name search, full list |

**Ficha.** Tapping a desk, a list row or a search result opens the ficha as a sheet that
slides up over the current view. It keeps its four inner tabs (Resumo, Presença, Gastos,
Trabalho), the Seguir, Comparar and Compartilhar buttons, and gains prev/next arrows. It
closes by a close button, by Esc, by tapping the backdrop or by swiping down. Focus moves
into the sheet when it opens and returns to the opener when it closes. With no deputy
selected there is no empty card.

**Opening state.** Nobody is selected when the page opens, on phone or desktop, unless the
address names a deputy. (Today the page selects one automatically; on a phone that would
cover the opening view with the sheet.) The prev/next arrows, in the scene and in the
ficha, step through the house in alphabetical order as today; with nobody selected they
start at the first name.

**Lighting desks from another view.** Tapping a medal or a party row outside the Plenário
view sets the highlight without leaving the view, and shows a "ver no plenário" link next
to what was opened. The highlight is one shared state: it is still on when the visitor goes
to Plenário, where the matching chip (or a "conquista: …" chip) shows it and clears it.

**Blocks, folded.**

- *Party chips*: one row that scrolls sideways; replaces the wrapped grid and its
  "+ N partidos" button.
- *Placar da semana*: its tiles become a strip swiped sideways, one tile wide, with dots.
- *Quem você segue*: one line with the count; opens to the alerts. Open by default only
  when the visitor follows someone.
- *bem-te-vi*: each item is one line (date, type, title, source, and a reaction count if
  any). Opening it shows the text, the link and the reaction buttons. Five items, then
  "mais" adds five. Built on `details`/`summary`.
- *Conquistas*: one sideways row of medals with the count of holders. Tapping a medal opens
  its rule and holders below the row and lights those desks; tapping again closes it.
- *Raio-X*: destaque tiles become a swipe strip like the placar. The table shows five
  parties, then "mais". Tapping a party row unfolds that party's deputies under the row,
  and still lights the party in the plenário.
- *Comparar*: a folded line at the top of Bancada ("Comparar: 0 escolhidos"). It opens
  itself when the first deputy is added from a ficha, and the Comparar button in the ficha
  switches to the Bancada view.
- *Footer*: sources and credits fold into one "Fontes e créditos" line, shown at the end of
  every view.

### Desktop (wider than 900 px)

Same views and same folds. The bar sits under the header as a row of tabs. The Plenário
view keeps today's two columns: scene on the left, ficha on the right as a fixed panel (not
a sheet), with the empty-state text when nobody is selected. In the other views the ficha
opens as a panel on the right over the content.

## Address

The address hash carries place, house, view and selection:

```
/#sp/camara                  opening view
/#sp/camara&v=bemtevi        a view (plenario, bemtevi, partidos, bancada)
/#sp/camara&d=221328         a ficha
/#sp/camara&c=221328,204504  a comparison
```

- No hash, or a hash without a place, means the remembered place (`localStorage`
  `pb-lugar`), or `sp/camara` when nothing is remembered.
- `/#d={id}` and `/#c={ids}` without a place resolve to `sp/camara`, so every link already
  shared keeps working. The `/d/{id}` share pages keep their addresses and now point to
  `/#sp/camara&d={id}`.
- Switching view or opening a ficha updates the hash without adding history entries, as
  today.

## Data

Files under `public/data/` (the hosting config already gives `data/**` a 10-minute cache):

```
public/data/lugares.json          index of places and their houses
public/data/sp/camara.json        deps, feed, week, vote, meta (no portraits)
public/data/sp/camara-fotos.json  { id: portrait in base64 }
```

- `lugares.json` lists each place (code, name, kind: estado or cidade) and its houses
  (code, name, data path). After this project it has one place with one house.
- The place line in the header is plain text while the index has one house. With more than
  one, it becomes a picker: place first, then the houses of that place. This is built now
  and checked with a temporary second entry, then shipped with one.
- `camara.json` has the same shape `DATA` has today, minus `foto`. Party colours stay in the
  site code.
- Load order: site code, then `lugares.json` and the house file, then draw. Desks are drawn
  from the skin and hair colours already in the house file. The portraits file loads after
  the first draw and fills in the ficha, list and search images.
- If a data file fails to load, the page says so in one line with a "tentar de novo"
  button. While loading, the scene area shows the empty plenário.
- Saved choices become place-aware: `pb-follow` and `pb-cmp` entries are stored as
  `sp/camara:ID`. Entries saved in the old form (bare IDs) are read as `sp/camara` once and
  rewritten.
- Reaction keys are unchanged for `sp/camara`. Namespacing them for other houses belongs to
  the project that adds the second house.

### What stays in code

- Moved to data (`meta` in the house file, or `lugares.json`): the snapshot and session
  dates used in copy ("sessão de 25/11/2026", "gastos de novembro lançados até 02/12"), the
  place name and code ("SP", "bancada de SP"), and the nouns for the house and its members
  ("deputados", "Câmara dos Deputados"), including the scene's aria-label.
- Stays in code: party colours, the eight Conquistas rules, and the metric columns of the
  placar, Raio-X and Comparar. These are Câmara rules; making them vary per house belongs
  to the project that adds the first house of another kind (Senado).

## Source layout and build

Today `build.py` bakes data into a single-file prototype, and `port_v2.py` cuts it up and
swaps the reaction code. With data in its own files that step has no purpose.

- `fonte-v2/` becomes the real source of `index.html`, `app.js` and `cena.js`, with the
  Firestore reaction code already in place.
- `build.py` writes the three data files and copies the site files into `public/`.
- `tools/share_pages.py` and `tools/jornal.py` read `public/data/sp/camara.json` and the
  portraits file, not a `DATA` line inside a script.
- `tools/port_v2.py` is removed. `prototipos/` stays as history and is no longer part of
  the build.
- The README build section is updated to match.

## Checks

- Scroll heights measured in the browser at 375x812 and 1024x768 for each view, against the
  goals above.
- Old links: `/d/{id}`, `/#d={id}`, `/#c={ids}` open the right ficha or comparison.
- A follow list saved by the current site is still there after the change.
- Keyboard pass through bar, sheet, folds and picker; reduced-motion pass.
- Existing tests (`tests/jornal_test.py`, `npm run test:rules`) still pass.
- A new Python test checks that `build.py` output has the expected files and keys and that
  no portrait data is left in `app.js` or `camara.json`.

## Left to the builder

- Exact CSS, animation timing and the swipe implementation (CSS scroll-snap is the
  expected route).
- Icons for the bar and header buttons, drawn in the existing sprite style.
- Wording of new Portuguese labels, in the tone of the existing copy.
- Exact field names inside `lugares.json`.

## Later projects, in order

Each gets its own design.

1. Automatic collector, and the other 26 federal benches.
2. Senado.
3. ALESP and Câmara Municipal de São Paulo as pilots (the scene needs a sixth row of desks
   for ALESP's 94).
4. Other assemblies and capital councils, as their published data allows.
