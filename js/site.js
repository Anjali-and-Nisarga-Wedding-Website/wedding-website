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
  var form = document.getElementById('rsvp-form');
  if (!form) return;

  // Same Apps Script web app the previous site posted to. The script
  // checks the invite code and writes to the "RSVPs" sheet.
  var APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyCXk42SdJnJQs1pHqyJkkoXxnl0psjNcRDVKPYCPZoFsLCq8lNbcIXSHZTYAFpP_w-/exec';

  var status = document.getElementById('rsvp-status');
  var submit = document.getElementById('rsvp-submit');
  var done = document.getElementById('rsvp-done');
  var GENERIC_ERROR = 'Sorry, something went wrong. Please try again, or email us directly.';

  function setStatus(msg, isError) {
    status.textContent = msg;
    status.className = 'form-status' + (isError ? ' error' : '');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var val = function (name) { return (form.elements[name].value || '').trim(); };
    if (!val('name') || !val('email') || !val('party_size') || !val('invite_code')) {
      setStatus('Please fill in every field.', true);
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Sending…';
    setStatus('', false);

    // application/x-www-form-urlencoded (set automatically for
    // URLSearchParams): no CORS preflight, and doPost reads e.parameter.
    var body = new URLSearchParams({
      name: val('name'),
      email: val('email'),
      party_size: val('party_size'),
      invite_code: val('invite_code')
    });

    fetch(APPS_SCRIPT_URL, { method: 'POST', body: body })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.result === 'success') {
          form.hidden = true;
          setStatus('', false);
          setCalendarLinks();
          done.hidden = false;
          done.focus();
        } else {
          setStatus((data && data.message) || GENERIC_ERROR, true);
          submit.disabled = false;
          submit.textContent = 'Send RSVP';
        }
      })
      .catch(function () {
        setStatus(GENERIC_ERROR, true);
        submit.disabled = false;
        submit.textContent = 'Send RSVP';
      });
  });

  // All-day, Friday 19 – Saturday 20 November 2027 (end date exclusive).
  function setCalendarLinks() {
    var title = 'Anjali & Nisarga — Wedding';
    var where = 'Chattanooga, TN';
    var details = 'Wedding weekend. Schedule: https://anjali-and-nisarga-wedding-website.github.io/wedding-website/schedule.html';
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
