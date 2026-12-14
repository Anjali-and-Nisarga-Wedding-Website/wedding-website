# Apps Script: the wedding website's RSVP backend

`rsvp.gs` is the Google Apps Script behind the **RSVP page of the wedding
website**. It is bound to the Google Sheet **Anjali & Nisarga RSVPs**.

It is **not** the save-the-date's script. The save-the-date form has its
own script and Sheet, and nothing here changes them. To tell them apart,
open **Deploy → Manage deployments** in the Apps Script editor and look at
the end of the web app URL:

| Script                        | Web app URL ends with |
|-------------------------------|-----------------------|
| Wedding website RSVP (this)   | `...FpP_w-/exec`      |
| Save-the-date (leave alone)   | `...ULZc_j/exec`      |

## How it works

- Guests type their name on the RSVP page. The site asks the script
  (`GET ?action=lookup&name=...`), which finds them on the **Guests** tab
  and returns everyone in their party, the events each person is invited
  to, and any earlier reply.
- Guests choose attending or not attending per person per event and can
  add dietary restrictions and an email. The site sends that
  (`POST action=rsvp`), and the script writes it to the Guests tab, adds
  rows to the **RSVP log** tab and emails you a summary.
- A post without an action comes from the old site's form (invite code).
  It still goes to the **RSVPs** tab, so the live site keeps working until
  the redesign replaces it.

## The Guests tab

One row per guest. `setupSheets` creates the tab with these columns:

| Column           | What to put there |
|------------------|-------------------|
| Party            | The same number for people who reply together (a couple, a family). |
| Name             | First and last name, as on the invitation. |
| Other names      | Optional: nicknames or other spellings, separated by commas. |
| Sangeet, Wedding, Reception | Leave blank if invited. Write `no` if this person is not invited to that event. |
| Sangeet RSVP ... Updated | Leave empty: the script fills these in. |

Matching ignores capitals, accents, punctuation and middle names, so
"anjali chandra" finds "Anjali R. Chandra".

## Placeholders

The committed `rsvp.gs` keeps two values as placeholders so they never
land in public git history. Fill them in in the Apps Script editor:

| Constant       | Committed value         | In the editor                              |
|----------------|-------------------------|--------------------------------------------|
| `INVITE_CODE`  | `'[INVITE_CODE]'`       | the old site's invite code, as it is today |
| `TO_ADDRESSES` | `['[TO_EMAIL_1]', ...]` | your two email addresses                   |

## Updating the deployed script (keeps the same URL)

1. Open the Sheet **Anjali & Nisarga RSVPs** → **Extensions → Apps Script**.
   Check the URL ending (table above) before changing anything.
2. Replace everything in `Code.gs` with `rsvp.gs` from this folder, and
   fill in the two placeholders. Save.
3. Choose `setupSheets` in the function menu → **Run**. Google asks for
   permission the first time; allow it. The Guests and RSVP log tabs appear.
4. Add your guest list to the Guests tab.
5. Change the name in `testLookup` to someone on the list → **Run** →
   check the log shows their party.
6. **Deploy → Manage deployments → ✏️ (pencil)** → Version: **New
   version** → **Deploy**.

Never click **New deployment**: that makes a new URL and breaks the form.

## Quotas

- `MailApp.sendEmail`: 100 a day on a free Gmail account.
- 30 seconds per request; a lookup or reply takes well under a second.
