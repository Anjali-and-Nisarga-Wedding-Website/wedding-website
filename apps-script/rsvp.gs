/**
 * RSVP backend for the Anjali & Nisarga wedding site.
 *
 * Guests look themselves up by name (GET ?action=lookup&name=...), see
 * everyone in their party and the events each person is invited to, and
 * reply per person per event (POST action=rsvp). Replies are written to
 * the "Guests" tab and logged in the "RSVP log" tab.
 *
 * Posts without an action come from the old site's form (name, email,
 * party_size, invite_code) and still go to the "RSVPs" tab, so the live
 * site keeps working until the new one replaces it.
 *
 * Setup and redeploy steps are in apps-script/README.md.
 *
 * The committed copy keeps INVITE_CODE and TO_ADDRESSES as [TOKEN]
 * placeholders so they never land in public git history. Fill in the
 * real values in the Apps Script editor.
 */

const INVITE_CODE  = '[INVITE_CODE]';                  // old site's form only
const TO_ADDRESSES = ['[TO_EMAIL_1]', '[TO_EMAIL_2]']; // Nisarga + Anjali

const GUESTS_SHEET = 'Guests';
const LOG_SHEET    = 'RSVP log';
const LEGACY_SHEET = 'RSVPs';

// Event keys the site sends, and the column titles they map to.
const EVENTS = [
  { key: 'sangeet',   title: 'Sangeet'   },
  { key: 'wedding',   title: 'Wedding'   },
  { key: 'reception', title: 'Reception' },
];

// Guests tab columns. "Sangeet", "Wedding" and "Reception" say who is
// invited: leave blank for invited, write "no" for not invited.
// The "... RSVP" columns, Dietary, Email and Updated are filled in by
// this script when a guest replies.
const GUEST_HEADERS = [
  'Party', 'Name', 'Other names',
  'Sangeet', 'Wedding', 'Reception',
  'Sangeet RSVP', 'Wedding RSVP', 'Reception RSVP',
  'Dietary', 'Email', 'Updated',
];
const LOG_HEADERS = ['Timestamp', 'Party', 'Name', 'Sangeet', 'Wedding', 'Reception', 'Dietary', 'Email'];

const YES = 'Attending';
const NO  = 'Not attending';

/* ---------------- Web app entry points ---------------- */

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'lookup') return _json(lookup_(p.name));
    return _json({ result: 'error', message: 'Unknown request.' });
  } catch (err) {
    console.error('doGet failed:', err);
    return _json({ result: 'error', message: 'Something went wrong. Please try again, or reach out to us.' });
  }
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'rsvp') return _json(saveRsvp_(p));
    return _json(legacyPost_(p));
  } catch (err) {
    console.error('doPost failed:', err);
    return _json({ result: 'error', message: 'Something went wrong. Please try again, or reach out to us.' });
  }
}

/* ---------------- Lookup ---------------- */

function lookup_(rawName) {
  const query = norm_(rawName);
  if (query.split(' ').length < 2) {
    return { result: 'error', message: 'Please enter your first and last name.' };
  }
  const table = readGuests_();
  const partyIds = [];
  table.rows.forEach(function (g) {
    if (nameMatches_(g, query) && partyIds.indexOf(g.party) === -1) partyIds.push(g.party);
  });
  if (!partyIds.length) return { result: 'not_found' };

  // More than a handful of matches means the name is too vague to be useful.
  const parties = partyIds.slice(0, 5).map(function (id) { return partyForGuest_(table, id); });
  return { result: 'found', parties: parties };
}

// What the site needs to show a party: names, which events each person is
// invited to, and any earlier reply so guests can change it.
function partyForGuest_(table, partyId) {
  const members = table.rows.filter(function (g) { return g.party === partyId; });
  return {
    party: partyId,
    guests: members.map(function (g) {
      const rsvp = {};
      g.events.forEach(function (key) {
        if (g.rsvp[key] === YES) rsvp[key] = 'yes';
        if (g.rsvp[key] === NO) rsvp[key] = 'no';
      });
      return { name: g.name, events: g.events, rsvp: rsvp };
    }),
    dietary: members.map(function (g) { return g.dietary; }).filter(String)[0] || '',
    email: members.map(function (g) { return g.email; }).filter(String)[0] || '',
  };
}

/* ---------------- Saving a reply ---------------- */

function saveRsvp_(p) {
  const partyId = String(p.party || '').trim();
  const query = norm_(p.name);
  let responses;
  try {
    responses = JSON.parse(p.responses || '{}');
  } catch (err) {
    return { result: 'error', message: 'Sorry, we could not read your reply. Please try again.' };
  }
  const dietary = clip_(p.dietary, 500);
  const email = clip_(p.email, 200);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const table = readGuests_();
    const members = table.rows.filter(function (g) { return g.party === partyId; });
    // The name the guest searched for must belong to this party.
    if (!members.length || !members.some(function (g) { return nameMatches_(g, query); })) {
      return { result: 'error', message: "Sorry, we couldn't find your invitation. Please search again." };
    }

    const now = new Date();
    const logRows = [];
    members.forEach(function (g) {
      const answers = responses[g.name] || {};
      const row = table.sheet.getRange(g.rowNumber, 1, 1, table.width).getValues()[0];
      const logRow = [now, partyId, g.name, '', '', '', dietary, email];
      EVENTS.forEach(function (ev, i) {
        if (g.events.indexOf(ev.key) === -1) return;
        const a = answers[ev.key];
        const value = a === 'yes' ? YES : a === 'no' ? NO : '';
        if (value) row[table.col[ev.title + ' RSVP']] = value;
        logRow[3 + i] = value || '(no answer)';
      });
      row[table.col['Dietary']] = safe_(dietary);
      if (email) row[table.col['Email']] = safe_(email);
      row[table.col['Updated']] = now;
      table.sheet.getRange(g.rowNumber, 1, 1, table.width).setValues([row]);
      logRows.push(logRow);
    });
    const log = sheet_(LOG_SHEET, LOG_HEADERS);
    log.getRange(log.getLastRow() + 1, 1, logRows.length, LOG_HEADERS.length)
      .setValues(logRows.map(function (r) { return r.map(safe_); }));
    notify_(partyId, logRows);
  } finally {
    lock.releaseLock();
  }
  return { result: 'success' };
}

function notify_(partyId, logRows) {
  const lines = logRows.map(function (r) {
    return r[2] + ': Sangeet ' + (r[3] || '-') + ' / Wedding ' + (r[4] || '-') + ' / Reception ' + (r[5] || '-');
  });
  const first = logRows[0] || [];
  const body = lines.concat([
    '',
    'Dietary: ' + (first[6] || '(none)'),
    'Email:   ' + (first[7] || '(none)'),
    'Party:   ' + partyId,
  ]).join('\n');
  sendToCouple_('RSVP: ' + logRows.map(function (r) { return r[2]; }).join(', '), body);
}

/* ---------------- Guest list ---------------- */

function readGuests_() {
  const sheet = sheet_(GUESTS_SHEET, GUEST_HEADERS);
  const values = sheet.getDataRange().getValues();
  const header = values[0].map(function (h) { return String(h).trim(); });
  const col = {};
  GUEST_HEADERS.forEach(function (h) {
    const i = header.indexOf(h);
    if (i === -1) throw new Error('Guests tab is missing the "' + h + '" column.');
    col[h] = i;
  });
  const rows = [];
  for (let r = 1; r < values.length; r++) {
    const v = values[r];
    const name = String(v[col['Name']]).trim();
    if (!name) continue;
    const g = {
      rowNumber: r + 1,
      party: String(v[col['Party']]).trim() || name,  // no party: a party of one
      name: name,
      names: [name].concat(String(v[col['Other names']]).split(',')).map(norm_).filter(String),
      events: [],
      rsvp: {},
      dietary: String(v[col['Dietary']]).trim(),
      email: String(v[col['Email']]).trim(),
    };
    EVENTS.forEach(function (ev) {
      if (String(v[col[ev.title]]).trim().toLowerCase() !== 'no') g.events.push(ev.key);
      g.rsvp[ev.key] = String(v[col[ev.title + ' RSVP']]).trim();
    });
    rows.push(g);
  }
  return { sheet: sheet, rows: rows, col: col, width: header.length };
}

// A match is the whole name, or the same first and last name with any
// middle names left out ("Anjali Chandra" finds "Anjali R. Chandra").
function nameMatches_(g, query) {
  const q = query.split(' ');
  return g.names.some(function (n) {
    if (n === query) return true;
    const t = n.split(' ');
    return t.length >= 2 && t[0] === q[0] && t[t.length - 1] === q[q.length - 1];
  });
}

// Lowercase, no accents or punctuation, single spaces.
function norm_(s) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/[\s-]+/g, ' ').trim();
}

/* ---------------- Old site's form ---------------- */

function legacyPost_(p) {
  const t = function (v) { return v == null ? '' : String(v).trim(); };
  const name = t(p.name), email = t(p.email), code = t(p.invite_code);
  if (!code || code !== INVITE_CODE || !name || !email) {
    return { result: 'error', message: "Sorry, we couldn't verify your RSVP. Please double-check your details and try again." };
  }
  const row = [new Date().toISOString(), name, email, t(p.attending), t(p.party_size), t(p.meal),
               t(p.dietary), t(p.message), code].map(safe_);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName(LEGACY_SHEET);
    if (!sheet) throw new Error('Sheet tab "' + LEGACY_SHEET + '" not found.');
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  sendToCouple_('New RSVP: ' + name, ['Name: ' + name, 'Email: ' + email, 'Party size: ' + (t(p.party_size) || '-')].join('\n'));
  return { result: 'success' };
}

/* ---------------- Helpers ---------------- */

// Returns the tab, creating it with a header row if it is missing.
function sheet_(name, headers) {
  const ss = SpreadsheetApp.getActive();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Mail failures must not undo a saved reply.
function sendToCouple_(subject, body) {
  TO_ADDRESSES.forEach(function (addr) {
    if (!addr || addr.indexOf('[') === 0) return;  // unfilled placeholder
    try {
      MailApp.sendEmail(addr, subject, body);
    } catch (err) {
      console.error('MailApp.sendEmail failed for ' + addr + ':', err);
    }
  });
}

function clip_(v, max) { return String(v == null ? '' : v).trim().slice(0, max); }

// Text a guest typed must never run as a formula in the Sheet.
function safe_(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function _json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- Run these from the editor ---------------- */

// Creates the Guests and RSVP log tabs (if missing) with their headers.
function setupSheets() {
  sheet_(GUESTS_SHEET, GUEST_HEADERS);
  sheet_(LOG_SHEET, LOG_HEADERS);
}

// Looks up a name from the Guests tab and logs what the site would get.
// Change the name to one on your list.
function testLookup() {
  Logger.log(JSON.stringify(lookup_('Anjali Chandra'), null, 2));
}
