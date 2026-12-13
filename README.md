# Anjali & Nisarga — wedding website

Live at https://anjali-and-nisarga-wedding-website.github.io/wedding-website/
(served by GitHub Pages from `main`).

Hand-written HTML, CSS and JavaScript. No framework and no build step:
edit a file, commit, push.

## Pages

| File            | Page                                          |
|-----------------|-----------------------------------------------|
| `index.html`    | Home                                          |
| `story.html`    | Our Story, with the engagement photo gallery  |
| `schedule.html` | The weekend: events, times, venues and attire |
| `travel.html`   | Travel & Stay: airports and hotels            |
| `rsvp.html`     | RSVP form                                     |

The header and footer are repeated in each page. If you add a page or
rename one, update the navigation in all five files.

## Shared files

- `css/site.css`: all styles. Colours and fonts match the save-the-date.
- `js/site.js`: mobile menu, photo viewer, fade-in on scroll, and the RSVP
  form.
- `img/gallery/`: engagement photos. `photo-NN.jpg` is the full size and
  `photo-NN-sm.jpg` the thumbnail (600 px on the long edge).
- `img/plant-tl.png`, `img/plant-br.png`: the eucalyptus art from the
  save-the-date.

## RSVP

`js/site.js` posts the form (name, email, party size, invite code) to the
Google Apps Script web app in `apps-script/rsvp.gs`. The script checks the
invite code and adds a row to the RSVPs sheet. See `apps-script/README.md`.

## Adding a schedule event

In `schedule.html`, copy one `<article class="event">` block under the
right day and fill in the time, name, venue and attire.
