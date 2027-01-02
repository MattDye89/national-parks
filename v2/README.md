# Trip Hub v2

This folder is the third version of Trip Hub, built so all three can be tried side by side.

- The original: `…/national-parks/`
- The new look: `…/national-parks/next/`
- This one: `…/national-parks/v2/`

All three use the same sign-in, the same shared trips and photos, and the same `firebase-config.js` in the top folder. An edit or a deletion made in one is real in all of them.

A few things exist only here: each person's own words, answers to questions, hearts, trip covers, and must do or skip. They are kept in their own records (`duo` in Firestore), which the other two versions don't read or change. They are in this version's backups.

## What's different

- **Four places.** Home, Trips, Map and Story, with one + that takes anything.
- **One page for each trip** (`one.js`). Before you go it shows the plan and the one thing to do next. On the road it's about today. After, the same days fill with photos and words. The route, dates and length change right on the page, and Undo takes any change back.
- **One map** (`mapx.js`). Parks, places, photos and roads are layers on it. The list beside it follows what's in view.
- **Finish the map** (`finish.js`). Groups the parks you have left into trips by distance, season and the days you have.
- **One box** (`box.js`). Type it, say it or drop it in. It works out whether it's a journal line, a hike, a place, a booking or a trip to plan, and shows you before saving.
- **Two voices** (`duo.js`). Your words sit beside each other's. A question a day stays closed until you've both answered it.
- **The evening recap and starting from old photos** (`recap.js`).
- **Story and postcards** (`story.js`). Every trip from the newest back, and a photo as a two-sided card.
- **Home** (`home2.js`) and **the look** (`look.css`), with light and dark. The moon or sun in the top bar switches between them. Gold means ahead, coral means now, green means done.

Everything else is shared with the new look, copied so that changing one never changes the other.

## Going back

Deleting this folder removes this version completely. Nothing in the other two depends on it.

The version is `tripv2-3`. Raise it in `sw.js`, `phone.js`, `index.html` and here whenever a file changes. Run the checks with `python v2/tests/site_test.py`.
