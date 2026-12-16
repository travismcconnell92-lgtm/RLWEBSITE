/* ==========================================================================
   READY LEGAL — shared behaviour
   Everything here is progressive enhancement: with JavaScript off the page
   still shows all of its content, it just does not collapse.
   The breakpoint is 960px, which is the same one the stylesheet uses.
   ========================================================================== */
(function () {
  'use strict';

  var MOBILE = window.matchMedia('(max-width: 960px)');
  var uid = 0;

  /* ---- 1. Tap-to-expand cards -------------------------------------------
     A .rl-expand card collapses to a single row on phones: icon, title and a
     chevron. Built as a real <button> inside the heading, which is the
     accessible disclosure pattern, so it works with a keyboard and announces
     its state to a screen reader. Untouched on desktop. */

  function buildCard(card) {
    if (card.dataset.rlBuilt) return;
    var h = card.querySelector('h3');
    if (!h || !h.nextElementSibling) return;

    var icon = card.firstElementChild;
    if (icon && icon !== h && icon.tagName === 'DIV') icon.classList.add('rl-icon');

    /* Wrap everything after the heading in one element. A card can hold more
       than a paragraph — the lien card also carries a Start My Lien button —
       and two elements sharing one grid area would sit on top of each other.
       The wrapper is display:contents on desktop, so it changes nothing there. */
    var body = document.createElement('div');
    body.className = 'rl-body';
    while (h.nextSibling) body.appendChild(h.nextSibling);
    card.appendChild(body);

    uid += 1;
    body.id = 'rl-body-' + uid;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rl-toggle';
    btn.setAttribute('aria-controls', body.id);
    while (h.firstChild) btn.appendChild(h.firstChild);
    h.appendChild(btn);

    function toggle() {
      var open = card.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });

    /* The button is only as wide as the heading text, so tapping the icon or
       the chevron did nothing. Make the whole collapsed row a target, while
       leaving anything inside the body (links, buttons) alone. */
    card.addEventListener('click', function (e) {
      if (!MOBILE.matches) return;
      if (e.target.closest('.rl-body')) return;
      if (e.target.closest('a, button')) return;
      toggle();
    });

    card.dataset.rlBuilt = '1';
  }

  function syncCard(card) {
    var btn = card.querySelector('.rl-toggle');
    if (!btn) return;
    if (MOBILE.matches) {
      card.classList.add('rl-ready');
      btn.setAttribute('aria-expanded', card.classList.contains('open') ? 'true' : 'false');
      btn.removeAttribute('tabindex');
    } else {
      /* on desktop the card is not a disclosure at all */
      card.classList.remove('rl-ready', 'open');
      btn.removeAttribute('aria-expanded');
      btn.setAttribute('tabindex', '-1');
    }
  }

  /* ---- 2. Long lists truncated to four ----------------------------------
     Only fires when it actually hides two or more items. A "See 1 more"
     button is worse than just showing the item. The label counts what is
     hidden rather than hardcoding a number. */

  function buildList(list) {
    if (list.dataset.rlBuilt) return;
    var items = Array.prototype.slice.call(list.children);
    var hidden = items.slice(3);            /* show three, hide the rest */
    if (hidden.length < 1) { list.dataset.rlBuilt = 'skip'; return; }

    hidden.forEach(function (li) { li.classList.add('rl-extra'); });

    uid += 1;
    list.id = list.id || ('rl-list-' + uid);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rl-more';
    btn.setAttribute('aria-controls', list.id);
    btn.textContent = 'See ' + hidden.length + ' more';
    list.insertAdjacentElement('afterend', btn);

    btn.addEventListener('click', function () {
      var open = list.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Show less' : 'See ' + hidden.length + ' more';
    });

    list.dataset.rlBuilt = '1';
    list._rlBtn = btn;
    list._rlHidden = hidden.length;
  }

  function syncList(list) {
    var btn = list._rlBtn;
    if (!btn) return;
    if (MOBILE.matches) {
      list.classList.add('rl-ready');
      btn.hidden = false;
      btn.setAttribute('aria-expanded', list.classList.contains('open') ? 'true' : 'false');
    } else {
      list.classList.remove('rl-ready', 'open');
      btn.hidden = true;
      btn.removeAttribute('aria-expanded');
    }
  }


  /* ---- 3. Hero video ----------------------------------------------------
     Two <video> elements with one hidden by CSS makes the browser download
     both. Ship one empty element and append the right <source> at runtime:
     a 1600px file on a laptop, a cropped tall file on a phone. The poster
     swaps to match, so the hero is never a black box while the video loads.
     There is deliberately no poster attribute in the markup: the browser
     starts fetching a poster the instant it parses the tag, so a hardcoded
     one means a phone downloads the desktop poster and then the mobile one.
     With JavaScript off the hero simply shows its navy background, which is
     what the overlay gradient is designed to sit on anyway.

     The inline style on the element is deliberate belt-and-braces. If the
     stylesheet is stale in a phone's cache the video still positions itself
     instead of rendering as a full-width block that shoves the hero off
     screen, which is a failure that has actually happened on this site. */

  function heroVideo() {
    document.querySelectorAll('video[data-hero]').forEach(function (v) {
      if (v.dataset.rlBuilt) return;
      v.dataset.rlBuilt = '1';
      var stem  = v.dataset.hero;
      var small = MOBILE.matches;
      var base  = small ? stem + '-mobile' : stem;
      /* The desktop poster is in the markup so the browser starts fetching it
         during parse, not after this deferred script runs. Overwriting it here
         would throw that head start away; only the phone needs the smaller
         crop, and the phone does not show the frosted panel anyway. */
      if (small) v.poster = base + '-poster.jpg';

      /* Phones only autoplay a video that is muted and inline as live
         properties, not just as attributes in the markup. */
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');

      /* Set the file on the element itself rather than appending a <source>.
         iPhone Safari sometimes stalls on a <source> added after the page has
         parsed and never recovers on a first visit, while a refresh, with the
         file already cached, plays. Setting src starts the load on its own. */
      v.preload = 'auto';
      v.src = base + '.mp4';

      /* One refused play() used to be the end of it, and the poster stayed up
         for good. A phone refuses autoplay at first load for several ordinary
         reasons: Low Power Mode, a slow connection that has not buffered yet,
         or a refresh that restores the page from memory. So try again at each
         moment the browser is likely to say yes. */
      function kick() {
        if (!v.paused && !v.ended) return;
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      }

      kick();

      /* Watchdog. If the video is still sitting on its poster a few seconds in,
         reload it once and try again. This does automatically what a refresh
         was doing by hand on a phone's first visit. */
      setTimeout(function () {
        if (v.paused && !v.dataset.rlRetried) {
          v.dataset.rlRetried = '1';
          v.load();
          kick();
        }
      }, 3500);
      ['loadedmetadata', 'loadeddata', 'canplay', 'canplaythrough', 'stalled', 'suspend'].forEach(function (ev) {
        v.addEventListener(ev, kick);
      });

      /* Back/forward and some refreshes restore the page from memory with the
         video paused, and switching back to the tab pauses it as well. */
      window.addEventListener('pageshow', kick);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) kick();
      });

      /* A phone pauses a video that has scrolled out of view. Start it again
         when it comes back. */
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          if (entries[0] && entries[0].isIntersecting) kick();
        }, { threshold: 0.1 }).observe(v);
      }

      /* Low Power Mode blocks autoplay until the visitor touches the page.
         The first touch is the earliest moment the phone allows playback. */
      function onGesture() {
        kick();
        if (!v.paused) {
          ['touchstart', 'touchend', 'click', 'keydown'].forEach(function (ev) {
            document.removeEventListener(ev, onGesture, true);
          });
        }
      }
      ['touchstart', 'touchend', 'click', 'keydown'].forEach(function (ev) {
        document.addEventListener(ev, onGesture, true);
      });

      /* Short retries cover a first load on a slow connection. */
      [400, 1200, 2500, 5000].forEach(function (ms) { setTimeout(kick, ms); });

      /* If the file itself fails to load, try the request once more. */
      var retried = false;
      v.addEventListener('error', function () {
        if (retried) return;
        retried = true;
        setTimeout(function () { v.load(); kick(); }, 800);
      });
    });
  }


  /* ---- 4. Persistent contact bar --------------------------------------
     Four pages shipped with their own bar wired to a slide-up form panel.
     Every other page had nothing, so on a phone there was no way to reach
     the firm without scrolling to the footer. Inject a bar where one is
     missing rather than editing 140 files, and work out the path back to
     the homepage from the stylesheet href so it is right at any depth. */

  function sitePrefix() {
    var l = document.querySelector('link[rel="stylesheet"][href*="styles.css"]');
    if (!l) return '';
    return l.getAttribute('href').split('styles.css')[0];
  }

  function contactBar() {
    if (document.querySelector('.mobile-consult-bar')) return;   /* page has its own */
    if (document.body.classList.contains('page-conflicts') || document.body.classList.contains('page-eviction')) return;   /* the conflict-check form is the page's own call to action; a floating consult button competes with it and points to a different flow */
    var bar = document.createElement('div');
    /* Identical markup to the homepage's bar, so it inherits the same styling
       instead of a lookalike. An earlier version added a Call button that no
       other page had. */
    bar.className = 'mobile-consult-bar';
    bar.id = 'mobileConsultBar';
    bar.innerHTML = '<button onclick="openMobileForm()" aria-label="Request a consultation">' +
                    'Request a Consultation</button>';
    document.body.appendChild(bar);
  }

  /* The stylesheet reserved a flat 80px under the footer for the bar. The bar
     is not 80px tall, and its height changes with the safe-area inset, so the
     page kept scrolling past the footer by whatever the difference was.
     Measure it instead. */
  function padForBar() {
    var bar = document.querySelector('.mobile-consult-bar');
    if (!bar || !MOBILE.matches || getComputedStyle(bar).display === 'none') {
      document.body.style.paddingBottom = '';
      return;
    }
    document.body.style.paddingBottom = Math.ceil(bar.getBoundingClientRect().height) + 'px';
  }

  /* Several pages were built without the hamburger and its inline handler, so
     the nav simply vanished on a phone. finish.py injects the markup and tags
     it; only tagged buttons are bound here, or the pages that already ship
     their own handler would toggle twice and appear dead. */
  function hamburger() {
    var h = document.querySelector('[data-rl-hamburger]');
    var m = document.getElementById('mobileMenu');
    if (!h || !m) return;
    var open = false;
    function set(v) {
      open = v;
      h.classList.toggle('open', v);
      m.classList.toggle('open', v);
      h.setAttribute('aria-expanded', v ? 'true' : 'false');
      m.setAttribute('aria-hidden', v ? 'false' : 'true');
    }
    h.addEventListener('click', function () { set(!open); });
    m.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { set(false); });
    });
  }

  /* The footer's Contact link calls openMobileForm(), which only exists on the
     pages that ship a form panel. Everywhere else it threw. */
  if (typeof window.openMobileForm !== 'function') {
    window.openMobileForm = function () { window.location.href = sitePrefix() + '#intake'; };
  }

  /* ---- Lead forms --------------------------------------------------------
     Every consultation form carries data-form="..." and is sent here to the
     firm's own Google Apps Script, which saves it to the Ready Legal Website
     Leads sheet and emails it. Nothing is filtered out on the way: the script
     flags anything suspicious instead of discarding it. The thank-you or error
     message appears under the button rather than in a pop-up. */

  var FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzpsc6x_k6KQBLG7GnAiFFnXdNvJx5sNpzErg4rlZ-55ALPv7WG4tTitnzKAyezeDBYLw/exec';

  /* Success pop-up shown after any form goes through. It also reminds the
     visitor that sending a form does not make Ready Legal their lawyer. */
  function successPopup() {
    var old = document.getElementById('rl-success');
    if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'rl-success';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'rl-success-title');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(14,37,64,.55);';
    wrap.innerHTML =
      '<div style="background:#fff;color:#14213d;max-width:420px;width:100%;border-radius:16px;padding:28px 24px;box-shadow:0 20px 60px rgba(0,0,0,.3);text-align:center;font-family:inherit;">' +
        '<div aria-hidden="true" style="width:52px;height:52px;margin:0 auto 14px;border-radius:50%;background:#ff802f;color:#14213d;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:700;">✓</div>' +
        '<h2 id="rl-success-title" style="margin:0 0 10px;font-size:24px;line-height:1.2;color:#14213d;">Success</h2>' +
        '<p style="margin:0 0 12px;font-size:16px;line-height:1.5;text-align:center;hyphens:manual;-webkit-hyphens:manual;">We received your submission and will be in touch soon.</p>' +
        '<p style="margin:0 0 20px;font-size:13px;line-height:1.5;color:#5b6475;text-align:center;hyphens:manual;-webkit-hyphens:manual;">Please keep in mind that submitting this form does not create an attorney-client relationship. That relationship begins only when a written engagement agreement has been signed and any applicable fee has been received.</p>' +
        '<button type="button" style="width:100%;padding:13px;border:0;border-radius:999px;background:#ff802f;color:#14213d;font:inherit;font-weight:700;font-size:16px;cursor:pointer;">OK</button>' +
      '</div>';
    var last = document.activeElement;
    function close() {
      wrap.remove();
      document.removeEventListener('keydown', onKey);
      if (typeof window.closeMobileForm === 'function' && document.querySelector('.mobile-form-panel.open')) window.closeMobileForm();
      if (last && last.focus) { try { last.focus(); } catch (err) {} }
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('button').addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    wrap.querySelector('button').focus();
  }

  window.rlSuccessPopup = successPopup;

  function leadForms() {
    var widgets = [].slice.call(document.querySelectorAll('.g-recaptcha'));
    document.querySelectorAll('form[data-form]').forEach(function (form) {
      if (form.dataset.rlWired) return;
      form.dataset.rlWired = '1';
      var btn = form.querySelector('button[type="submit"]');
      var label = btn ? btn.innerHTML : '';
      var note = document.createElement('p');
      note.className = 'rl-form-note';
      note.setAttribute('role', 'status');
      note.style.cssText = 'margin:12px 0 0;font-size:14px;line-height:1.5;text-align:center;';
      if (btn) btn.insertAdjacentElement('afterend', note); else form.appendChild(note);
      function say(msg, bad) { note.textContent = msg; note.style.color = bad ? '#b3261e' : ''; }

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var missing = false;
        form.querySelectorAll('[required]').forEach(function (el) {
          var empty = !String(el.value || '').trim();
          el.style.borderColor = empty ? '#e53e3e' : '';
          if (empty) missing = true;
        });
        if (missing) { say('Please fill in the highlighted fields.', true); return; }
        var cap = form.querySelector('.g-recaptcha');
        var token = form.querySelector('[name="g-recaptcha-response"]');
        if (cap && !window.grecaptcha) {
          say('The spam check did not load. Please refresh the page, or call us at (407) 258-2002.', true);
          return;
        }
        if (cap && (!token || !token.value)) {
          say('Please check the "I\'m not a robot" box.', true);
          return;
        }
        var data = new URLSearchParams(new FormData(form));
        data.set('form', form.dataset.form);
        data.set('page', location.href.split('#')[0]);
        data.set('_order', [].map.call(form.elements, function (el) { return el.name; }).filter(Boolean).join(','));
        if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
        say('');
        fetch(FORM_ENDPOINT, { method: 'POST', body: data })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (j && j.reason === 'captcha') {
              if (btn) { btn.disabled = false; btn.innerHTML = label; }
              if (cap && window.grecaptcha) { try { grecaptcha.reset(widgets.indexOf(cap)); } catch (err) {} }
              say('Please check the "I\'m not a robot" box again, then resend.', true);
              return;
            }
            if (!j || !j.ok) throw new Error('not ok');
            form.reset();
            if (cap && window.grecaptcha) { try { grecaptcha.reset(widgets.indexOf(cap)); } catch (err) {} }
            if (btn) { btn.textContent = 'Sent ✓'; setTimeout(function () { btn.disabled = false; btn.innerHTML = label; }, 4000); }
            say('');
            successPopup();
          })
          .catch(function () {
            if (btn) { btn.disabled = false; btn.innerHTML = label; }
            say('Something went wrong sending the form. Please call us at (407) 258-2002.', true);
          });
      });
    });
  }

  /* ---- reCAPTCHA puzzle on phones ----------------------------------------
     When Google decides a visitor must solve a picture puzzle, it adds a
     400 x 580 box to the page and pins it next to the checkbox. On a phone
     that box is taller than the screen, and the slide-up form panel locks
     page scrolling, so most of the puzzle sat off screen and the form could
     not be sent. Whenever the puzzle would not fit, centre it on the screen
     and shrink it until it does. Taps still land correctly on a scaled box. */

  function fitCaptcha() {
    var SEL = 'iframe[src*="/recaptcha/api2/bframe"], iframe[src*="/recaptcha/enterprise/bframe"]';
    function place(frame) {
      var box = frame.parentElement, wrap = box && box.parentElement;
      if (!box || !wrap) return;
      var fitted = box.dataset.rlFitted === '1';
      /* Puzzle closed: hand the box back to Google exactly as it was. */
      if (getComputedStyle(wrap).visibility === 'hidden') {
        if (fitted) {
          ['position', 'top', 'left', 'transform', 'transform-origin', 'margin'].forEach(function (p) { box.style.removeProperty(p); });
          box.style.position = box.dataset.rlPos || '';
          box.style.top = box.dataset.rlTop || '';
          box.style.left = box.dataset.rlLeft || '';
          box.dataset.rlFitted = '';
        }
        return;
      }
      var w = frame.offsetWidth || 400, h = frame.offsetHeight || 580;
      var vw = window.innerWidth, vh = window.innerHeight;
      var r = frame.getBoundingClientRect();
      var off = r.top < 0 || r.left < 0 || r.bottom > vh || r.right > vw;
      /* On a computer, leave Google's placement alone unless it runs off screen. */
      if (!fitted && !MOBILE.matches && !off) return;
      if (!fitted) { box.dataset.rlPos = box.style.position; box.dataset.rlTop = box.style.top; box.dataset.rlLeft = box.style.left; box.dataset.rlFitted = '1'; }
      var k = Math.min(1, (vw - 16) / w, (vh - 16) / h);
      box.style.setProperty('position', 'fixed', 'important');
      box.style.setProperty('top', '50%', 'important');
      box.style.setProperty('left', '50%', 'important');
      box.style.setProperty('margin', '0', 'important');
      box.style.setProperty('transform-origin', 'center center', 'important');
      box.style.setProperty('transform', 'translate(-50%, -50%) scale(' + k.toFixed(3) + ')', 'important');
      box.querySelectorAll('.g-recaptcha-bubble-arrow').forEach(function (a) { a.style.display = 'none'; });
    }
    function watch(frame) {
      if (frame.dataset.rlFit) return;
      frame.dataset.rlFit = '1';
      place(frame);
      var wrap = frame.parentElement && frame.parentElement.parentElement;
      if (wrap) new MutationObserver(function () { place(frame); }).observe(wrap, { attributes: true, attributeFilter: ['style'] });
      if ('ResizeObserver' in window) new ResizeObserver(function () { place(frame); }).observe(frame);
      window.addEventListener('resize', function () { place(frame); });
    }
    function scan() { document.querySelectorAll(SEL).forEach(watch); }
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true });
  }

  function init() {
    contactBar();
    hamburger();
    heroVideo();
    fitCaptcha();
    leadForms();
    padForBar();
    window.addEventListener('resize', padForBar);
    var cards = document.querySelectorAll('.rl-expand');
    var lists = document.querySelectorAll('.rl-truncate');
    cards.forEach(buildCard);
    lists.forEach(buildList);
    function sync() { cards.forEach(syncCard); lists.forEach(syncList); padForBar(); }
    sync();
    if (MOBILE.addEventListener) MOBILE.addEventListener('change', sync);
    else MOBILE.addListener(sync);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
