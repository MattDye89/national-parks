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

## How saving works

- Changes save automatically in the browser you're using.
- **Save as a new option** keeps a separate version you can compare.
- **Copy share link** puts one whole plan inside a link. Opening it adds a copy on that device.
- **Download backup file** and **Load backup file** move every option between devices.
- Two people don't see each other's changes live. Send a new link or file after a big change.

## Files to edit

| File | What it holds |
|---|---|
| `info.js` | Highlights, crowds, closures, fees and permits for each park |
| `data.js` | Park locations, good seasons, starting plans, and miles and hours between parks |
| `calc.js` | Date and distance math, plus date warnings such as the Isle Royale ferry calendar |
| `app.js` | The interface |
| `style.css` | Colors and layout |
| `sw.js` | Lets the site open without a signal after the first visit |

Park facts were checked December 29, 2026. Confirm closures and permit rules at nps.gov before booking. When you update facts, also change the date at the top of `info.js`.

Map outline: US Atlas, from US Census Bureau data. Town list: GeoNames (CC BY 4.0).
