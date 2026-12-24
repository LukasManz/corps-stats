# CorpsStats

[Live website](https://corps-stats.vercel.app/) · [API documentation](https://corps-stats.vercel.app/api.html) · [Try the API](https://corps-stats.vercel.app/api/v1/finals/2026)

CorpsStats is an independent drum corps results archive and public REST API. Follow a corps through a season, see how individual captions shaped the final standings, or use the same scores in your own analysis.

**53 seasons** · **56,745 competition results** · **215 judge profiles** · **1972–2026**

## Explore the archive

The Bluecoats scored **82.200** at the 2026 DCI Capital Classic and **99.100** at World Championship Finals. How did they gain 16.900 points over the course of the summer?

1. Open the [2026 Bluecoats season tracker](https://corps-stats.vercel.app/tracker.html?year=2026&corps=Bluecoats) and switch between overall score and percussion to see how each progressed.
2. Open the [2026 Finals recap](https://corps-stats.vercel.app/scores.html?year=2026) and sort by a caption to see where the order changes. A caption is a judged category, such as brass, percussion or color guard.
3. Select a judge’s name in the recap to explore their assignments and see which shows have individual marks.

| View | What you can explore |
| --- | --- |
| [Scores](https://corps-stats.vercel.app/scores.html) | Finals standings, individual shows, point gaps and detailed recaps |
| [Season Tracker](https://corps-stats.vercel.app/tracker.html) | Score trends across corps, date ranges and captions |
| [Corps](https://corps-stats.vercel.app/corps.html) | A corps’ competition history and season results |
| [Judge Explorer](https://corps-stats.vercel.app/judges.html) | Assignments, Finals appearances and rank agreement for judges scoring the same caption |
| [Finals History](https://corps-stats.vercel.app/history.html) | Champions, winning scores and margins by season |
| [Records](https://corps-stats.vercel.app/records.html) | High scores, winning streaks and close finishes by decade |

## Public API

The read-only API returns JSON and requires no API key. The base URL is `https://corps-stats.vercel.app/api/v1`.

| GET endpoint | Response |
| --- | --- |
| [`/seasons`](https://corps-stats.vercel.app/api/v1/seasons) | Available seasons, newest first |
| [`/finals/{year}`](https://corps-stats.vercel.app/api/v1/finals/2026) | Finals placements, scores and available caption data |
| [`/shows/{year}`](https://corps-stats.vercel.app/api/v1/shows/2026) | Show IDs, dates, locations and entry counts |
| [`/shows/{year}/{id}`](https://corps-stats.vercel.app/api/v1/shows/2026/2026-dci-world-championship-finals) | One competition field and its results |
| [`/scores/{year}`](https://corps-stats.vercel.app/api/v1/scores/2026?corps=Bluecoats) | Individual performances, optionally filtered by `corps` and `date` |
| [`/health`](https://corps-stats.vercel.app/api/v1/health) | Backend name and number of available seasons |

Use dates in `YYYY-MM-DD` format. Corps names use case-insensitive exact matching. The shows list also accepts a date filter. An invalid filter returns HTTP 400, while a missing season or show returns HTTP 404.

### JavaScript · Get the Finals podium

Run this in a browser console or a JavaScript module with top-level `await`.

```js
const response = await fetch("https://corps-stats.vercel.app/api/v1/finals/2026");
if (!response.ok) throw new Error(`HTTP ${response.status}`);

const { results } = await response.json();
console.table(
  results
    .filter(({ place }) => place <= 3)
    .map(({ place, corps, score }) => ({ place, corps, score: score.toFixed(3) }))
);
```

| Place | Corps | Score |
| ---: | --- | ---: |
| 1 | Bluecoats | 99.100 |
| 2 | Blue Devils | 97.500 |
| 3 | Carolina Crown | 97.038 |

### Python · Calculate a corps’ improvement

This example uses the Python standard library. It compares the first and last recorded performances in the season.

```python
import json
from urllib.parse import urlencode
from urllib.request import urlopen

query = urlencode({"corps": "Bluecoats"})
url = f"https://corps-stats.vercel.app/api/v1/scores/2026?{query}"
with urlopen(url, timeout=15) as response:
    scores = json.load(response)["scores"]

if scores:
    change = scores[-1]["score"] - scores[0]["score"]
    print(f"{len(scores)} performances, {change:+.3f} points")
```

Expected output is `17 performances, +16.900 points`.

## How it works

The frontend uses HTML, CSS, JavaScript and SVG charts. Filtered views can be shared by URL, and the theme preference is saved in browser storage.

The website and API use the same underlying season data in two forms.

- **Website** — JSON files in [website/dist/years](website/dist/years/) provide a local fallback for score views. Python scripts generate separate indexes for corps, records and judges.
- **API** — A [Node.js function](website/api/archive.mjs) on Vercel serves a compressed snapshot of the season files. It decompresses the requested season in memory, so requests work without runtime access to the static site directory.
- **Routing** — [website/vercel.json](website/vercel.json) routes public `/api/v1/*` requests to the function. The production entry point is inside `website/api/`. The repository’s top-level `api/` directory contains the earlier Worker implementation.

## Run locally

Clone the repository and enter the Vercel project directory. The commands below use Python 3.10+ and Node.js 22+. No package installation is needed for the static preview or API tests.

```sh
git clone https://github.com/LukasManz/corps-stats.git
cd corps-stats/website
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000). On Windows, substitute `py` for `python3`. The static server serves the frontend only. To exercise the API handler directly, run the tests from `website/` in a second terminal.

```sh
node tests/archive.mjs
```

The tests compare Finals results, show counts and score counts with the season files. They also cover the 1999 Finals tie, filtered scores, invalid dates, unavailable seasons, HTTP methods and cross-origin headers.

## Update the archive

After correcting an existing season in `website/dist/years/`, run these commands from `website/` in order.

```sh
python3 build-corps.py
python3 build-records.py
python3 build-judges.py
node refresh-archive.mjs
node tests/archive.mjs
```

Commit the updated season files, generated indexes and `api/archive.mjs` together. Skipping the refresh step leaves the public API on the previous snapshot. When adding a new season, review the season list, Finals summaries, record ranges, snapshot date and expected test counts.

### Deployment

The Vercel project uses `website` as its root, `dist` as its output directory and **Other** as the framework preset. The build and install commands are empty because the generated files are committed. After deployment, check [API health](https://corps-stats.vercel.app/api/v1/health) and a [filtered scores request](https://corps-stats.vercel.app/api/v1/scores/2026?corps=Bluecoats) to verify routing and data access.

## Coverage and attribution

Coverage varies by year. The archive excludes 2020 and 2021, and 2026 coverage is partial. Earlier results can include other circuits. Scoring systems changed over time, so comparisons across eras require context. Tied scores share a rank.

Some recaps list judges without individual marks. Judge Explorer identifies single-judge caption totals separately and excludes shared scores from individual averages.

- [GetHorizontal63](https://github.com/GetHorizontal63/dci_score_history) provided historical results and the show index under [Apache 2.0](website/dist/Apache-LICENSE.txt).
- [Evan Murray](https://github.com/EMurray16/dci-score-history) provided historical caption data under the [MIT license](website/dist/MIT-LICENSE.txt).
- [Patrick Glenn’s DCI dataset](https://github.com/doeixd/dci-score-predictor/tree/main/kaggle/dataset) provided later scores and judging assignments. The adapted data is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes include grouping results by show and division, calculating caption totals and formatting judge identifiers.
- [Archive notes](website/dist/NOTES.md) document historical corrections and matching rules. [Inter](website/dist/Inter-LICENSE.txt) is the site typeface.

CorpsStats is an independent project by [Lukas Curtil](https://github.com/LukasManz). For official results, visit [Drum Corps International](https://www.dci.org/scores/).

## Rights, privacy and corrections

[Site terms](https://corps-stats.vercel.app/legal.html#terms) · [Privacy](https://corps-stats.vercel.app/legal.html#privacy) · [Report an issue privately](https://corps-stats.vercel.app/legal.html#contact)

CorpsStats is unaffiliated with DCI and the groups listed in the archive. The licenses above apply to the identified material only. A link to a source does not grant permission to republish its images, branding or reports. Keep source credits, change descriptions and applicable licenses with redistributed data.

For corrections or rights concerns, email [Lukas Curtil](mailto:lukascurtil@gmail.com) with the affected URL and the requested change. Keep personal documents out of public issues. When proposing new material, include its origin, applicable permission or license, and a description of any modifications.

### Caption sub-scores

In Scores, open a recap or select an individual caption. Where available, the two marks appear below the total. Use **Sub-scores** to hide or restore them. **Avg.** means each component is averaged across judges for that caption. Group and overall totals retain their existing weighting.

The optional files in `website/dist/subscores` contain numerical marks from [DCI recaps](https://www.dci.org/scores/), keyed by event ID, caption or zero-based judge column, then corps. Each field stores a label code and a map of pairs in thousandths. CA means Composition + Achievement, TA means Content + Achievement, RP means Repertoire + Performance and CP means Composition + Performance. An asterisk denotes an average. Coverage is partial. Only use published marks that match the event, corps, final score and archived caption or judge total. Never infer a missing component from the total.

Run `node tests/subscores.mjs` from `website` to check the pairs against the archive and test the score table.

### Universal search

Use the magnifying glass or Ctrl+K (⌘K on macOS) on any page. Search by corps, judge, show title, city or season. Add a year to narrow the results, for example `2014 Blue Devils`. Arrow keys move through results, Enter opens the selection and Escape closes the dialog.

The browser loads a static index on first use. Queries stay in the browser until a result is opened. After updating the yearly archives, corps profiles or judge directory, run `node build-search.mjs` from `website` and commit the regenerated `dist/search-index.json`.

### My Corps

Star a corps in the directory, on its profile, or in My Corps to save it on this browser. The dashboard reads the selected season from the static archive and stores only the names of favorites under `corpsstats-favorites` in local storage. No account or synchronization across devices is required or provided.

The latest score and change use consecutive results in the selected season. Season rank uses each corps’ highest score across all archived classes, with ties sharing a rank. This is an archive comparison, not an official DCI standing. Run `node tests/dashboard.mjs` from `website` to check results.

### Installable web app

Select **Install app** on the home page, mobile menu or footer. Supported browsers can open an installation prompt. Other browsers show instructions. The standalone app starts at Home, with shortcuts to My Corps, Scores and Season Tracker where supported.

The service worker requires HTTPS or localhost. It saves the site layout, profiles and 2026 season on first setup. Open a season in Scores while online to save its archive. Other data, including judge and search indexes, is cached as requested. Online requests use the network first. Offline availability depends on browser storage and saved copies may be outdated. The public API requires a connection.

Run `node tests/pwa.mjs` from `website` after changing assets. Keep the default year in `dist/sw.js` in sync with the latest season. To test locally, serve `website/dist` on localhost, open a recap, wait for the service worker to activate, then disconnect and reload.
