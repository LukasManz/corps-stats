# CorpsStats

Explore drum corps scores by season, show, corps, caption and judge. The archive contains **56,745 results across 53 seasons** from 1972 through 2026. Coverage varies by season and excludes 2020 and 2021.

[Public API documentation](https://corpsstats-api.belovedlobster16.chatgpt.site/) · [2026 Finals JSON](https://corpsstats-api.belovedlobster16.chatgpt.site/v1/finals/2026) · [Historical data notes](website/dist/NOTES.md)

## Run the website

From the repository root, use Python 3.10 or newer.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory website/dist
```

Open [localhost:8000](http://localhost:8000). On Windows, use `py` if Python is installed through the launcher. Serving the folder over HTTP allows the browser to load the JSON files.

Start with **Scores** to open Finals for a season, then select a show and sort by caption. Click a judge's name to open their assignments. In **Season Tracker**, choose a corps and a caption to follow scores over time.

## Project structure

| Directory | Contents |
| --- | --- |
| [website](website/) | Current nine-page site, vanilla JavaScript, CSS, SVG charts, score files and Python index builders |
| [api](api/) | JavaScript Worker with embedded season data, source template and tests |
| [legacy](legacy/) | Earlier standalone Python and SQLite edition with CSV imports, sync tools and separate tests |

The website reads local JSON. The public API serves a separate snapshot of the same season files. The legacy edition has its own data snapshot and creates its database on first run. Its sync process does not update the current website or public API. See the [legacy guide](legacy/README.md) before using its network sync.

## Fetch results in Python

```python
import json
from urllib.request import urlopen

url = "https://corpsstats-api.belovedlobster16.chatgpt.site/v1/finals/2026"
with urlopen(url, timeout=15) as response:
    finals = json.load(response)
for row in finals["results"][:3]:
    print(row["place"], row["corps"], row["score"])
```

## Verify or refresh the archive

Run these checks from the repository root with Node.js 22+ and Python 3.10+. No package installation is required.

```sh
cd api
node scripts/test.mjs ../website/dist
cd ../legacy
python -m unittest
node check.js
```

The API tests compare every season's Finals results and show and score counts to the website files. They also cover ties, filters, invalid dates, missing seasons and HTTP methods. GitHub Actions runs the checks on pushes and pull requests.

After editing existing season files in `website/dist/years/`, rebuild the derived indexes and Worker from the repository root.

```sh
python website/build-corps.py
python website/build-records.py
python website/build-judges.py
cd api
python scripts/import.py ../website/dist
node scripts/test.mjs ../website/dist
```

Edit Worker logic in `api/worker/api.txt`. The import script overwrites `api/worker/index.js`. When adding seasons, review the season and Finals lists, record ranges, documentation, importer counts and test expectations. Deployment settings are intentionally excluded. The static site and Worker can be hosted separately. Links in the docs point to the original deployments.

## Data and attribution

- Annual scores and show index from [GetHorizontal63](https://github.com/GetHorizontal63/dci_score_history) under [Apache 2.0](website/dist/Apache-LICENSE.txt). Caption data from [Evan Murray](https://github.com/EMurray16/dci-score-history) under the [MIT license](website/dist/MIT-LICENSE.txt).
- Adapted scores and judge assignments from [Patrick Glenn](https://github.com/doeixd/dci-score-predictor/tree/main/kaggle/dataset) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Adaptations include grouping shows by class, calculating totals and formatting judge IDs. See [source notes](legacy/source/README.md).
- [DCI scores](https://www.dci.org/scores/) and linked recaps provide additional results. Individual judge marks are only available for some shows. The judge explorer distinguishes these from single-judge caption totals and excludes shared scores from individual averages.
- [Inter font license](website/dist/Inter-LICENSE.txt). Third-party notices apply to their respective materials. This independent archive is unaffiliated with DCI.
