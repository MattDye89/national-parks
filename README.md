# National parks 2027 planner

A static site for planning park road trips. There is nothing to build or install.

## Put it on GitHub Pages

1. Create a new repository on GitHub.
2. Choose **Add file > Upload files** and drag in everything from this folder. `index.html` must sit at the top level of the repository, not inside a subfolder.
3. Commit the files.
4. Open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/ (root)**, and save.
5. After a minute or two, the site is at `https://YOUR-NAME.github.io/REPOSITORY/`.

## Before you make it public

On a free GitHub plan, Pages needs a public repository, and the site itself is open to anyone with the address. The starting plans in `data.js` include dates when you'd be away from home. Dates, notes and confirmation numbers you add later stay in your own browser. They leave it only if you send a share link or backup file.

## Words the planner uses

- A **trip** is a whole year's plan. Trips sit across the top, where you can add, delete and compare them.
- A **leg** is one outing within a trip, from leaving home to getting back.
- **Free Draft** is a scratch map. Click parks to build a route, then save it as a trip.

## How saving works

- Changes save automatically in the browser you're using.
- **Save a copy as a new trip** keeps a separate version you can compare.
- **Copy share link** puts one whole trip inside a link. Opening it adds a copy on that device.
- **Download backup file** and **Load backup file** move every trip between devices. The free draft stays in its own browser.
- Two people don't see each other's changes live. Send a new link or file after a big change.

## Google roads (optional)

Without a key, **Google roads** can open any route in Google Maps, 10 drives at a time. With your own key, the planner swaps in a Google map and uses real roads, miles and drive times.

1. In Google Cloud, create a project and turn on billing. Google requires it even if you stay within the free monthly amount.
2. Enable the **Maps JavaScript API** and the **Routes API**.
3. Create an API key. Restrict it to your site, such as `https://YOUR-NAME.github.io/*`, and to those two APIs.
4. Set a low daily quota or a budget alert, so a mistake can't run up a bill.
5. On your site, choose **Google roads**, paste the key and turn it on.

The key stays in your browser. Never add it to these files, because a public repository shows it to everyone. Google's terms limit storing its distances, so the planner asks for them again on each visit.

## Files to edit

| File | What it holds |
|---|---|
| `info.js` | Highlights, crowds, closures, fees, permits and booking links for each park |
| `art.js` | The original scene for each park, drawn in code |
| `data.js` | Park locations, good seasons, starting plans, and miles and hours between parks |
| `calc.js` | Date and distance math, plus date warnings such as the Isle Royale ferry calendar |
| `app.js` | The interface |
| `style.css` | Colors and layout |
| `sw.js` | Lets the site open without a signal after the first visit |

Park facts were checked December 29, 2026. Confirm closures and permit rules at nps.gov before booking. When you update facts, also change the date at the top of `info.js`.

Map outline: US Atlas, from US Census Bureau data. Town list: GeoNames (CC BY 4.0).
