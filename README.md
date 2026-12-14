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
| `rsvp.html`       | RSVP form                                              |

The header and footer are repeated in each page. If you add a page or
rename one, update the navigation in all seven files.

## Shared files

- `css/site.css`: all styles. Colours and fonts match the save-the-date.
- `js/site.js`: mobile menu, photo viewer, fade-in on scroll, and the RSVP
  form.
- `img/gallery/`: engagement photos. `photo-NN.jpg` is the full size and
  `photo-NN-sm.jpg` the thumbnail (600 px on the long edge).
- `img/venues/`: venue photos. `golf-club.jpg` came from the couple; the
  bridge and Hunter Museum photos are from Wikimedia Commons under
  Creative Commons licenses that require a credit. The credit is in each
  image's `title` (hover) text in `events.html`; keep it if you move a
  photo.
- `img/plant-tl.png`, `img/plant-br.png`: the eucalyptus art from the
  save-the-date.

## RSVP

`js/site.js` posts the form (name, email, party size, invite code) to the
Google Apps Script web app in `apps-script/rsvp.gs`. The script checks the
invite code and adds a row to the RSVPs sheet. See `apps-script/README.md`.

## Editing an event

In `events.html`, each event is an `<article class="feature">`. Its times
are the `<ol class="timeline">` list inside it; add attire as another
paragraph. The three-item summary near the top (`<ol class="glance">`)
and the day cards on the home page repeat the start times, so update
those too.
