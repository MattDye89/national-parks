# Trip Hub

A private, shared home for your national park travel: progress map, travel log with photos, past and committed trips, reservations, park details with live alerts, and a driving planner. It's a static site, so there is nothing to build or install.


**Trying a new look:** the `next/` folder holds a second version of the site at `…/national-parks/next/`. It uses the same account and trips. This site is unchanged, and the branch `before-redesign` keeps it exactly as it was. See `next/README.md`. A third version, with bigger changes to how everything is laid out, is in `v2/` at `…/national-parks/v2/`. See `v2/README.md`. A fourth, Wayside, was written from scratch with its own name and look. It's in `v3/` at `…/national-parks/v3/`. See `v3/README.md`.

## Put it on GitHub Pages

1. Create a new repository on GitHub.
2. Choose **Add file > Upload files** and drag in everything from this folder. `index.html` must sit at the top level of the repository, not inside a subfolder.
3. Commit the files.
4. Open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/ (root)**, and save.
5. After a minute or two, the site is at `https://YOUR-NAME.github.io/REPOSITORY/`.

## Before you make it public

On a free GitHub plan, Pages needs a public repository, and the site itself is open to anyone with the address. The starting plans in `data.js` include dates when you'd be away from home. Dates, notes and confirmation numbers you add later stay in your own browser. They leave it only if you send a share link or backup file.

## The sections

- **Home** opens with how many parks you have completed and a map. Point at a park for a quick card. Below are the next trip, photos, dates to book, park alerts and the latest log entry. During a trip, Home becomes that day instead: its plan, what's booked, tonight's stay with its confirmation number, and a button to write about it.
- **Parks** has all 64 parks, with your visits, notes and photos. A park counts as visited once it's in the log, a past trip or a finished plan. You can also mark one by hand. Each park's page has the official Park Service map, which stays on your device once you open it. **Settings > Phone app** saves them all, about 140 MB.
- **Places** lists every state park, historic site, beach, trail and point of interest in your log, with a photo, location, dates and a link.
- **Trip Log** has a badge for every trip you've taken or committed to. Inside each one are its miles, everything you saw, its hikes and photos, and a map and story for every day. Every log entry belongs to a trip. A trip you've already taken is filled in day by day, all in the Trip Log: add stops in order, say where you slept, or write what you remember and have the day built from it. Each day starts where you slept. A log entry takes over its day. Write it like a journal, and the site picks out the places, hikes and parks for you to check.
- **Your Trip as a Book**, on a trip's page, plays the trip as a book that turns its own pages, on a phone, iPad, computer or TV. **Share** makes a link anyone can open. **Print it** saves a PDF for your printer or a print shop.
- **Planner** holds drafts and committed trips. Each trip has its steps along the top: choose parks, plan each day, review the trip guide, keep its bookings, and commit it. **Save for offline** on the trip guide keeps maps of every stop on your device, and shows where you are on them with no signal. A committed plan is locked until you reopen it. **Bookings and Details** holds destinations, a calendar, flights, cars, lodging, tickets, budget, packing and notes. All 64 parks work, with flights where there's no road.
- **Inbox** takes any reservation, permit, ticket or other document, up to 20 MB each. Open it from Planner, a trip, or Bookings. It reads each one on your device, offers to fill in the reservation, and keeps the file with the trip so it opens with no signal. Files are saved in your Firestore, never in this repository.
- **Search** in the top bar looks through log entries, places, hikes, photo captions, bookings, confirmation numbers and trip notes. Press `/` on a keyboard.
- **Settings** has the Park Service key, backups, the calendar file, driving limits and **Recently deleted**, which keeps deleted entries, photos, hikes, reservations and past trips for 30 days.

## How saving works

- Everything saves on your device first, even without a signal, and is shared when you reconnect and are signed in.
- Photos are saved at up to 2,560 pixels. Keep your originals. Firestore's free allowance is 1 GiB, or very roughly 1,200 photos.
- Photos need a location, and small copies from shared albums are left out. **Photos > Make older photos sharper** swaps in better copies of ones saved by earlier versions.
- **Settings > Download a full backup** puts plans, log, photos, past trips, reservations and notes in one file.

## Live sharing with Firebase

1. Fill in `firebase-config.js` with your web app's config from the Firebase console.
2. In Firebase Authentication, turn on Google sign-in and add `YOUR-NAME.github.io` to the authorized domains.
3. Create a Firestore database in production mode and publish these rules with your two Google addresses in lowercase:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /shared/{page} {
      allow get: if true;
    }
    match /{document=**} {
      allow read, write: if request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email in ['first@gmail.com', 'second@gmail.com'];
    }
  }
}
```

The `shared` rule lets anyone with a link open a trip book you chose to share, one page at a time. It can't be used to list or read anything else. Leave it out if you don't want to share books.

Keep the real addresses in the Firebase console only. This file is public in your repository.

Edits are combined stop by stop. If both people edit the same log entry, the words, photos and places from both are kept. If both change the same small detail, such as a date, the last save wins. Changes made offline are combined when you reconnect.

When you upload a newer copy of this site, leave out its blank `firebase-config.js` so yours stays in place.

## Gemini for journal entries (optional)

Without this, the site matches the names in a log entry on your device. With it, Google's Gemini reads the entry too, through your own Firebase project. For a past trip it can also write a short outline of the day. The words of the entry go to Google, and on the free tier Google may use them to improve its products.

1. In the Firebase console, open **AI Services > AI Logic**, choose **Get started** and pick the **Gemini Developer API**.
2. In Google Cloud, create a reCAPTCHA website key for `YOUR-NAME.github.io`. Leave the checkbox challenge off.
3. In Firebase, open **Security > App Check > Apps** and register your web app with **reCAPTCHA Enterprise** and that key.
4. On your site, open **Settings > Journal reading**, paste the site key and choose **Test it**. A site key is public, not a secret.

## Google roads and ratings (optional)

Without a key, routes follow roads from OpenStreetMap, and **Open in Google Maps** opens any route there. With your own key, every route map uses Google's map, roads, miles and drive times.

1. In Google Cloud, create a project and turn on billing. Google requires it even if you stay within the free monthly amount.
2. Enable the **Maps JavaScript API**, the **Routes API** and **Places API (New)**. The last one brings star ratings to Where to stay.
3. Create an API key. Restrict it to your site, such as `https://YOUR-NAME.github.io/*`, and to those three APIs.
4. Set a low daily quota or a budget alert, so a mistake can't run up a bill.
5. On your site, sign in, open **Settings**, **Google Maps**, and paste the key.

The key is saved in your shared Firebase settings, which only your two accounts can read, so it works on every device either of you signs in on. Never add it to these files, because a public repository shows it to everyone. Each device stops at 3,000 maps and 2,000 route requests a month. Google's terms limit storing its distances, so the planner asks for them again on each visit.

## Files to edit

| File | What it holds |
|---|---|
| `info.js` | Highlights, crowds, closures, fees, permits and booking links for each park |
| `hikes.js` | Well-known hikes with approximate round trips, and AllTrails links |
| `far.js` | The 12 parks in Alaska, Hawaii and the territories |
| `hub.js` | Home, travel log, photos, past trips, reservations and live alerts |
| `phone.js`, `sw.js`, `manifest.json` | The phone app: tab bar, offline copy, updates, resumed uploads |
| `where.js`, `areas.js` | Works out where a photo was taken. Outlines come from the Park Service's public domain files |
| `treks.js` | Hikes you've finished, and matching Trip Log entries to trips |
| `trip.js` | Places that aren't national parks, and the page for one trip |
| `days.js` | Each day's map and miles driven. Map images come from OpenStreetMap and roads from its routing service, router.project-osrm.org, which receives the coordinates of that day's stops |
| `stay.js` | Suggested days for each park, from six travel guides |
| `finds.js` | Ideas for each day and drive, from the Park Service, Wikivoyage, Wikipedia and OpenStreetMap. Those services receive the coordinates being searched |
| `lodging.js` | Where to stay: hotels, campgrounds and RV parks on a map, from OpenStreetMap, the Park Service, and Google if you add a key |
| `journal.js` | Reads a log entry and picks out its places, hikes and parks for you to check |
| `badge.js` | The pins on the Places map |
| `wizard.js` | The trip wizard in the planner: its questions and how it works out a trip |
| `goldpark.js` | The gold row for a national park in the day editor and the planner |
| `lost.js` | The window for places with no spot on the map |
| `pinner.js` | Finds the places named in your notes on the map, settling the whole day together |
| `gallery.js` | Photos for each park, from your own, the Park Service and Wikipedia, and the full-screen viewer |
| `pick.js` | Finding a place as you type, dragging places into order, and how pop-ups open and close |
| `safe.js` | Half-written edits, loading a backup, the Back button and signing out |
| `today.js` | Home during a trip |
| `google.js` | Google's map and roads on every route map, with the shared key |
| `gfind.js` | Google's place search, used wherever you name, add or change a place |
| `explore.js` | Along the way: landmarks and cities near the route |
| `stops.js` | The planner's list: stops, quick stops and adding between them |
| `build.js` | Filling in a past trip day by day |
| `history.js` | Reads past trips saved by earlier versions |
| `offline.js` | Topographic maps saved on the device, from the U.S. Geological Survey's public domain map service |
| `tests/`, `.github/workflows/` | Checks that run in a real browser on GitHub for every pull request |
| `fixpin.js` | The window for changing a place, moving it to another day or adding one from the map |
| `atlas.js` | The illustrated maps in trip books: land, rivers, cities, landmarks and how they're drawn |
| `print.js` | The trip book: page layout, print preview and PDF |
| `scrap.js` | The book's prints, tape, ink stamps, signs and the text that wraps around photos |
| `bend.js` | The page that bends as it turns, and its paper sound |
| `show.js`, `show.css` | The slideshow player |
| `bookshow.js` | Opens the slideshow and shares it |
| `view.html` | The page people see when you share a book |
| `maps.js` | The Park Service's official park maps: the list, the viewer and offline copies |
| `papers.js` | The inbox: documents, what they say, and the trips, reservations and permits they go with |
| `pdf/` | Mozilla's PDF reader, unchanged, under the Apache 2.0 license |
| `sights.js` | Places: everything you've seen or hiked, inside parks and out, with photos and notes you can change |
| `inkmap.js` | The illustrated map you can move, shared by Photos and Places |
| `placemap.js` | Places on an illustrated map, with a marker and a card for each one |
| `placefun.js` | Each place's own story, and the game that ranks your favorites |
| `parkinfo.js` | What to see, things to do, places to stay and visitor centers for all 64 parks, written by hand |
| `parkpage.js` | The park window that opens over any page |
| `homex.js` | Home: your trips on the map, totals of what you've seen, and a random Trip Log entry |
| `guide.js` | The day-by-day planner and the trip guide |
| `kit.js` | Bookings and Details: budget, packing list, notes, and forecasts from the National Weather Service |
| `photos.js` | The Photos page and phone uploads |
| `album.js` | Photos by place: chapters for each park and town, and the map that follows as you scroll |
| `book.js` | The book each trip wears in the Trip Log, and the window for editing one photo |
| `places.js` | Search for hotels, campgrounds, sights and food near a stop |
| `art.js` | A drawn scene for each park, in code |
| `geofar.js` | Outlines for Alaska, Hawaii, the Virgin Islands and American Samoa |
| `fonts/` | Young Serif and Jost, both under the SIL Open Font License |
| `data.js` | Park locations, good seasons, starting plans, and miles and hours between parks |
| `calc.js` | Starting settings, date, distance and flight math, plus date warnings such as the Isle Royale ferry calendar |
| `firebase-config.js` | Your Firebase project's public config |
| `sync.js` | Combines two people's edits and talks to Firebase |
| `app.js` | Choosing parks, the route map, parks page and saving |
| `style.css` | Colors and layout. The main colors are at the top |
| `sw.js` | Lets the site open without a signal after the first visit |

Park facts were checked December 29, 2026. Confirm closures and permit rules at nps.gov before booking. When you update facts, also change the date at the top of `info.js`.

Map outline: US Atlas, from US Census Bureau data. Town list: GeoNames (CC BY 4.0).

## Checks

Every pull request runs `tests/site_test.py` on GitHub: it opens every page at phone and desktop size, plans a trip, edits, deletes, shares between two pretend people, and more. A green check means it all passed. It uses made-up data and never touches your Firebase project.

## On an iPhone

Open the site in Safari, tap Share, then **Add to Home Screen**, with **Open as Web App** on. Sign in from the new icon, because the app keeps its own copy of everything.

Phones open their saved copy first. If you edit a file yourself, raise the version (`parks27-61`) in `sw.js`, `phone.js` and `index.html`, or phones will keep the old copy. `firebase-config.js` is the exception and is always checked.
