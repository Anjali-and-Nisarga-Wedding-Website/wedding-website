/* Anjali & Nisarga — wedding site. Vanilla JS, no dependencies. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector('.nav-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        document.body.classList.remove('nav-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Gallery lightbox ---------- */
  var lightbox = document.getElementById('lightbox');
  var links = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  if (lightbox && links.length && typeof lightbox.showModal === 'function') {
    var lbImg = lightbox.querySelector('img');
    var index = 0;
    var show = function (i) {
      index = (i + links.length) % links.length;
      lbImg.src = links[index].getAttribute('href');
      lbImg.alt = links[index].querySelector('img').alt;
    };
    links.forEach(function (link, i) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        show(i);
        lightbox.showModal();
      });
    });
    lightbox.querySelector('.lb-close').addEventListener('click', function () { lightbox.close(); });
    lightbox.querySelector('.lb-prev').addEventListener('click', function () { show(index - 1); });
    lightbox.querySelector('.lb-next').addEventListener('click', function () { show(index + 1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target.classList.contains('lightbox-inner')) lightbox.close();
    });
    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
    });
  }

  /* ---------- RSVP ---------- */
  // Guests find their invitation by name, then reply for each person in
  // their party and each event they're invited to. The Apps Script web
  // app (apps-script/rsvp.gs) reads and writes the "Guests" tab.
  var findForm = document.getElementById('rsvp-find');
  if (!findForm) return;

  var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyCXk42SdJnJQs1pHqyJkkoXxnl0psjNcRDVKPYCPZoFsLCq8lNbcIXSHZTYAFpP_w-/exec';

  var EVENTS = [
    { key: 'sangeet', name: 'Sangeet', when: 'Friday, November 19 · 5:30 PM', where: 'Venue to be announced' },
    { key: 'wedding', name: 'Wedding', when: 'Saturday, November 20 · 8:00 AM', where: 'Chattanooga Golf & Country Club' },
    { key: 'reception', name: 'Reception', when: 'Saturday, November 20 · 5:30 PM', where: 'Hunter Museum of American Art' }
  ];

  // A preview copy of the site sets data-rsvp-demo on <html>: it uses
  // these sample guests and sends nothing.
  var DEMO = document.documentElement.hasAttribute('data-rsvp-demo');
  var DEMO_PARTIES = [
    { party: 'demo-1', dietary: '', email: '', guests: [
      { name: 'Alex Morgan', events: ['sangeet', 'wedding', 'reception'], rsvp: {} },
      { name: 'Jamie Morgan', events: ['sangeet', 'wedding', 'reception'], rsvp: {} }
    ] },
    { party: 'demo-2', dietary: 'Vegetarian', email: '', guests: [
      { name: 'Sam Lee', events: ['wedding', 'reception'], rsvp: { wedding: 'yes', reception: 'yes' } }
    ] }
  ];

  var GENERIC_ERROR = 'Sorry, something went wrong. Please try again, or reach out to us.';
  var nameInput = document.getElementById('rsvp-name');
  var findBtn = document.getElementById('rsvp-find-btn');
  var chooseBox = document.getElementById('rsvp-choose');
  var choices = document.getElementById('rsvp-choices');
  var form = document.getElementById('rsvp-form');
  var eventsBox = document.getElementById('rsvp-events');
  var submit = document.getElementById('rsvp-submit');
  var status = document.getElementById('rsvp-status');
  var done = document.getElementById('rsvp-done');
  var searched = '';
  var current = null;

  if (DEMO) document.getElementById('rsvp-demo-note').hidden = false;

  function setStatus(msg, isError) {
    status.textContent = msg;
    status.className = 'form-status' + (isError ? ' error' : '');
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function firstName(full) { return String(full).split(' ')[0]; }
  function joinNames(names) {
    if (names.length < 2) return names.join('');
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/[\s-]+/g, ' ').trim();
  }
  function show(step) {
    findForm.hidden = step !== 'find';
    chooseBox.hidden = step !== 'choose';
    form.hidden = step !== 'reply';
    done.hidden = step !== 'done';
  }

  function demoLookup(name) {
    var q = norm(name).split(' ');
    var found = DEMO_PARTIES.filter(function (p) {
      return p.guests.some(function (g) {
        var t = norm(g.name).split(' ');
        return t[0] === q[0] && t[t.length - 1] === q[q.length - 1];
      });
    });
    return Promise.resolve(found.length ? { result: 'found', parties: found } : { result: 'not_found' });
  }
  function lookup(name) {
    if (DEMO) return demoLookup(name);
    return fetch(APPS_SCRIPT_URL + '?action=lookup&name=' + encodeURIComponent(name))
      .then(function (r) { return r.json(); });
  }

  findForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = nameInput.value.trim().replace(/\s+/g, ' ');
    if (name.split(' ').length < 2) {
      setStatus('Please enter your first and last name.', true);
      nameInput.focus();
      return;
    }
    findBtn.disabled = true;
    findBtn.textContent = 'Looking…';
    setStatus('', false);
    lookup(name).then(function (data) {
      findBtn.disabled = false;
      findBtn.textContent = 'Find my invitation';
      if (data && data.result === 'found' && data.parties && data.parties.length) {
        searched = name;
        if (data.parties.length === 1) return openParty(data.parties[0]);
        choices.textContent = '';
        data.parties.forEach(function (party) {
          var b = el('button', 'btn choice-btn', joinNames(party.guests.map(function (g) { return g.name; })));
          b.type = 'button';
          b.addEventListener('click', function () { openParty(party); });
          choices.appendChild(b);
        });
        show('choose');
      } else if (data && data.result === 'not_found') {
        setStatus("We couldn't find that name. Please try it the way it's written on your invitation, or reach out to us.", true);
      } else {
        setStatus((data && data.message) || GENERIC_ERROR, true);
      }
    }).catch(function () {
      findBtn.disabled = false;
      findBtn.textContent = 'Find my invitation';
      setStatus(GENERIC_ERROR, true);
    });
  });

  function openParty(party) {
    current = party;
    setStatus('', false);
    document.getElementById('rsvp-hello').textContent =
      'Hello, ' + joinNames(party.guests.map(function (g) { return firstName(g.name); })) + '!';
    var replied = party.guests.some(function (g) { return g.rsvp && Object.keys(g.rsvp).length; });
    document.getElementById('rsvp-again').hidden = !replied;

    eventsBox.textContent = '';
    EVENTS.forEach(function (ev) {
      var invited = party.guests.filter(function (g) { return g.events.indexOf(ev.key) !== -1; });
      if (!invited.length) return;
      var box = el('fieldset', 'rsvp-event');
      var legend = el('legend');
      legend.appendChild(el('span', 'ev-name', ev.name));
      legend.appendChild(el('span', 'ev-when', ev.when));
      legend.appendChild(el('span', 'ev-where', ev.where));
      box.appendChild(legend);
      invited.forEach(function (g) {
        var gi = party.guests.indexOf(g);
        var row = el('div', 'guest-row');
        var label = el('span', 'guest-name', g.name);
        label.id = 'g-' + gi + '-' + ev.key;
        row.appendChild(label);
        var group = el('div', 'choice');
        group.setAttribute('role', 'radiogroup');
        group.setAttribute('aria-labelledby', label.id);
        [['yes', 'Attending'], ['no', 'Not attending']].forEach(function (opt) {
          var l = el('label');
          var input = el('input');
          input.type = 'radio';
          input.name = 'r-' + gi + '-' + ev.key;
          input.value = opt[0];
          input.checked = !!(g.rsvp && g.rsvp[ev.key] === opt[0]);
          l.appendChild(input);
          l.appendChild(el('span', null, opt[1]));
          group.appendChild(l);
        });
        row.appendChild(group);
        box.appendChild(row);
      });
      eventsBox.appendChild(box);
    });
    form.elements.dietary.value = party.dietary || '';
    form.elements.email.value = party.email || '';
    submit.disabled = false;
    submit.textContent = 'Send RSVP';
    show('reply');
    var first = eventsBox.querySelector('input');
    if (first) first.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var responses = {};
    var missing = false;
    current.guests.forEach(function (g, gi) {
      responses[g.name] = {};
      g.events.forEach(function (key) {
        var picked = form.querySelector('input[name="r-' + gi + '-' + key + '"]:checked');
        if (picked) responses[g.name][key] = picked.value;
        else missing = true;
      });
    });
    if (missing) {
      setStatus('Please choose attending or not attending for everyone.', true);
      return;
    }
    var email = form.elements.email.value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus('That email address doesn’t look quite right.', true);
      form.elements.email.focus();
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Sending…';
    setStatus('', false);

    var body = new URLSearchParams({
      action: 'rsvp',
      party: current.party,
      name: searched,
      responses: JSON.stringify(responses),
      dietary: form.elements.dietary.value.trim(),
      email: email
    });
    var send = DEMO ? Promise.resolve({ result: 'success' })
      // application/x-www-form-urlencoded: no CORS preflight, and doPost reads e.parameter.
      : fetch(APPS_SCRIPT_URL, { method: 'POST', body: body }).then(function (r) { return r.json(); });
    send.then(function (data) {
      if (data && data.result === 'success') {
        current.guests.forEach(function (g) { g.rsvp = responses[g.name]; });
        current.dietary = form.elements.dietary.value.trim();
        current.email = email;
        showDone(responses);
      } else {
        setStatus((data && data.message) || GENERIC_ERROR, true);
        submit.disabled = false;
        submit.textContent = 'Send RSVP';
      }
    }).catch(function () {
      setStatus(GENERIC_ERROR, true);
      submit.disabled = false;
      submit.textContent = 'Send RSVP';
    });
  });

  function showDone(responses) {
    var list = document.getElementById('rsvp-summary');
    list.textContent = '';
    var anyone = false;
    EVENTS.forEach(function (ev) {
      var coming = current.guests.filter(function (g) { return (responses[g.name] || {})[ev.key] === 'yes'; });
      var invited = current.guests.filter(function (g) { return g.events.indexOf(ev.key) !== -1; });
      if (!invited.length) return;
      if (coming.length) anyone = true;
      var li = el('li');
      li.appendChild(el('span', 'ev-name', ev.name));
      li.appendChild(el('span', null, coming.length
        ? joinNames(coming.map(function (g) { return firstName(g.name); }))
        : 'Not attending'));
      list.appendChild(li);
    });
    document.getElementById('rsvp-done-msg').textContent = anyone
      ? 'We’ve received your RSVP and can’t wait to celebrate with you.'
      : 'We’ll miss you, and thank you for letting us know.';
    document.getElementById('rsvp-cal').hidden = !anyone;
    if (anyone) setCalendarLinks();
    setStatus('', false);
    show('done');
    done.focus();
  }

  function restart() {
    current = null;
    setStatus('', false);
    show('find');
    nameInput.focus();
  }
  document.getElementById('rsvp-restart').addEventListener('click', restart);
  document.getElementById('rsvp-edit').addEventListener('click', function () { openParty(current); });

  // All-day, Friday 19 – Saturday 20 November 2027 (end date exclusive).
  function setCalendarLinks() {
    var title = 'Anjali & Nisarga — Wedding';
    var where = 'Chattanooga, TN';
    var details = 'Wedding weekend. Events: https://anjali-and-nisarga-wedding-website.github.io/wedding-website/events.html';
    var enc = encodeURIComponent;
    document.getElementById('cal-google').href =
      'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + enc(title) +
      '&dates=20271119/20271121&details=' + enc(details) + '&location=' + enc(where);
    document.getElementById('cal-outlook').href =
      'https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent' +
      '&subject=' + enc(title) + '&startdt=2027-11-19T00:00:00&enddt=2027-11-21T00:00:00&allday=true' +
      '&body=' + enc(details) + '&location=' + enc(where);
    var ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Anjali and Nisarga//Wedding//EN', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT', 'UID:wedding-20271119@anjali-and-nisarga-wedding-website.github.io',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''),
      'DTSTART;VALUE=DATE:20271119', 'DTEND;VALUE=DATE:20271121',
      'SUMMARY:' + title, 'LOCATION:' + where, 'DESCRIPTION:' + details,
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    document.getElementById('cal-apple').href = 'data:text/calendar;charset=utf-8,' + enc(ics);
  }
})();
