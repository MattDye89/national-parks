# Trip Hub, the new look

This folder is a second copy of Trip Hub with the new layout, kept apart from the site in the folder above so you can try it without changing anything you use today.

- Current site: `…/national-parks/`
- New look: `…/national-parks/next/`

Both use the same sign-in, the same shared trips and photos, and the same `firebase-config.js` in the folder above. An edit or a deletion made in either one is real in both. The new look saves everything the way the current site does, so the current site can always read it.

## Going back

The site as it was before this work is on the branch `before-redesign`. Until you switch over, deleting this folder removes the new look completely.

## What's only here

| File | What it does |
| --- | --- |
| `nx.js`, `nx.css` | The four sections and the + button, the page for each trip, the new Home, panels that slide up, swipes and page transitions |
| `rewind.js`, `rewind.css` | Trip Rewind: a trip as one tall, full-screen story, with the route drawing itself and a picture to share at the end |
| `live.js` | Shows where you are on the trip's maps, the miles and time to the next stop, and the Driving view |
| `road.js` | What you need while a trip is under way: the forecast on Home, moving or skipping a stop, things nearby, and the active trip's card |
| `trail.js` | Fills in a day from a Google Maps Timeline file, a GPX file, the phone's location while the app is open, and photos |

Recorded locations stay on the device and are never added to GitHub, backups or the shared account. Only the stops you add to a day are shared. If you switch on sharing your spot, the latest one, and which stops are checked off, is kept in `live` in your shared account and removed when you stop tracking.

The version is `next27-7`. Raise it in `sw.js`, `phone.js`, `index.html` and here whenever a file changes. Run the checks with `python next/tests/site_test.py`.
