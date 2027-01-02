# Wayside

This folder is the fourth version of the site, at `…/national-parks/v3/`. It has its own name, look, photographs and features. It was written from scratch, and shares only the sign-in, the trips and the way things are saved with the other three.

- The original: `…/national-parks/`
- The new look: `…/national-parks/next/`
- v2: `…/national-parks/v2/`
- Wayside: `…/national-parks/v3/`

Trips, days, photos, hikes, bookings and documents are the same records in all four. An edit or a deletion made in one is real in all of them. Wayside also keeps some things of its own (`way` in Firestore): animals you've seen, field challenges, stamps, which drives take the long way, roadside places you've been, outings from Get lost, your passes and vehicle, and where home is. The others leave those alone.

## What's in it

- **Map** (`js/map.js`, `js/pages/map.js`). Relief, highways, towns, rivers, every park and the other Park Service sites, drawn on the device so it works with no signal. Zoom in with a connection and streets and trails appear. Play the year to see which parks are at their best each month. Layers for scenic drives, roadside stops, night sky, public land, wildfires, topographic and satellite maps, and 3D terrain.
- **Parks** (`js/pages/parks.js`). A guide for each of the 64, shelved like the brochures at a visitor center. When to go and how busy it is, walks with the time to start so you're back before dark, permits with the day they open, and a field card with three things to do. Finish the card and you earn the patch.
- **Trips** (`js/pages/trips.js`). Pick parks, or let it suggest loops that fit the month and the days you have. Each drive can go the quick way or the long way. Each day has a strip map, a tall map of the road with every town, the long gaps without one, time changes and what's worth the turn.
- **Today** (`js/pages/today.js`). During a trip, Home becomes the day: how much light is left, what's next, when to turn around on a hike, towns ahead, tonight's bed and confirmation number.
- **Get lost** (`js/pages/lost.js`). Say how long you have. It picks somewhere you haven't been and gives you one turn at a time, then brings you home by a different road.
- **Dark weekends, and roads worth driving** (`js/pages/night.js`, `js/pages/drives.js`).
- **Field book** (`js/pages/book.js`). Days, passport stamps and patches, a life list, walks, photos and a page for each year.
- **Postcards, a poster of a trip, and a fly-over of its route.**
- **Glovebox** (`js/pages/more.js`). Passes with their end dates, documents, emergency numbers, and the size of your rig, which the scenic drives check.

## How it's built

There is nothing to build or install. The pages are native JavaScript modules using Preact, and the map is MapLibre, both included in `js/vendor/`. Routes come from `map/roads.json`, a small highway network that runs on the device, so distances are close but not exact. Use your usual map app to navigate.

Park facts are in `data/parks.js`, roadside stops and scenic drives in `data/waysides.js`. Photo credits and licenses are in `data/photos.js` and on the Credits page.

## Changing it

The version is `wayside-1`. Raise it in `sw.js`, `index.html` and here whenever a file changes, and run `python v3/tools/list.py` after adding or removing a file. Run the checks with `python v3/tests/site_test.py`.

## Going back

Deleting this folder removes this version completely. Nothing in the other three depends on it.
