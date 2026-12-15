# Anjali & Nisarga — wedding website

Live at https://anjali-and-nisarga-wedding-website.github.io/wedding-website/
(served by GitHub Pages from `main`).

Hand-written HTML, CSS and JavaScript. No framework and no build step:
edit a file, commit, push.

## Pages

| File              | Page                                                   |
|-------------------|--------------------------------------------------------|
| `index.html`      | Home                                                   |
| `story.html`      | Our Story, with the engagement photo gallery           |
| `events.html`     | Events: sangeet, wedding and reception                 |
| `hotels.html`     | Hotels: the room block and other hotels nearby         |
| `directions.html` | Directions: flights, shuttles and driving routes       |
| `registry.html`   | Registry: the honeymoon fund (Venmo link)              |
| `faq.html`        | FAQ: attire for each event and guest questions         |
| `rsvp.html`       | RSVP: guests look up their name and reply per event    |

The header and footer are repeated in each page. If you add a page or
rename one, update the navigation in all eight files.

## Shared files

- `css/site.css`: all styles. Colours and fonts match the save-the-date.
- `js/site.js`: mobile menu, photo viewer, fade-in on scroll, and the RSVP
  form.
- `img/gallery/`: gallery photos (the engagement shoot plus candids; see
  `manifest.txt`). `photo-NN.jpg` is the full size and
  `photo-NN-sm.jpg` the thumbnail (600 px on the long edge).
- `img/venues/`: venue photos. `golf-club.jpg` came from the couple; the
  bridge and Hunter Museum photos are from Wikimedia Commons under
  Creative Commons licenses that require a credit. The credit is in each
  image's `title` (hover) text in `events.html`; keep it if you move a
  photo.
- `img/story/`: photos for the Our Story chapters, from the couple's own
  photos, cropped to 720 x 900 with location and camera data removed.
- `img/plant-tl.png`, `img/plant-br.png`: the eucalyptus art from the
  save-the-date.

## RSVP

Guests type their name, and `js/site.js` asks the Google Apps Script web
app in `apps-script/rsvp.gs` for their party. They reply per person per
event, with dietary restrictions, and the script saves that to the Guests
tab of the RSVP Sheet. The guest list lives in that tab; see
`apps-script/README.md` to set it up. The event names and times on the
form are in the `EVENTS` list in `js/site.js`.

A copy of the site with `data-rsvp-demo` on its `<html>` element uses
sample guests and sends nothing; the preview copy uses this.

## Editing an event

In `events.html`, each event is an `<article class="feature">`. Its times
are the `<ol class="timeline">` list inside it; add attire as another
paragraph. The three-item summary near the top (`<ol class="glance">`)
and the day cards on the home page repeat the start times, so update
those too.
