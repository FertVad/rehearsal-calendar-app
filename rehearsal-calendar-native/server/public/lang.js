/* ============================================================
   Rehearsly landing — the language, settled before anything is drawn.

   Loaded in <head>, ahead of the body, so `html[data-lang]` is there for the
   first layout. The phones hold every language's screenshots and show the
   one this names (cinema.js reads it): decided any later, the browser has already
   asked for the English hero by the time i18n.js hides it. A script of its
   own because the server's policy refuses inline ones.
   ============================================================ */
(function () {
  'use strict';

  var STORE_KEY = 'rehearsly-lang';   // shared with i18n.js and legal.js
  var LANGS = ['en', 'ru', 'es', 'de'];   // same four the app itself speaks

  function pick() {
    // ?lang=de wins over everything, so a link can be shared in one language
    // regardless of what the reader's browser or last visit says.
    var q = /[?&]lang=([a-z]{2})/i.exec(location.search);
    if (q && LANGS.indexOf(q[1].toLowerCase()) >= 0) return q[1].toLowerCase();

    var saved = null;
    try { saved = localStorage.getItem(STORE_KEY); } catch (e) { /* private mode */ }
    // legal.js writes the same key but knows four locales; anything this page
    // cannot show falls back to English rather than to the browser's guess.
    if (saved) return LANGS.indexOf(saved) >= 0 ? saved : 'en';
    var prefix = (navigator.language || 'en').toLowerCase().slice(0, 2);
    return LANGS.indexOf(prefix) >= 0 ? prefix : 'en';
  }

  var lang = pick();
  var root = document.documentElement;
  root.setAttribute('data-lang', lang);
  root.lang = lang;

  // The cinematic pages (cinema.css, cinema.js) are written as a plain,
  // readable run of sections: their markup carries `no-3d`, so that is what
  // a reader without JavaScript gets. The scene puts the words of every
  // section in one place on the screen, which reads only while cinema.js is
  // fading all but one — so that layout is entered here, with everything
  // but the first screen hidden (`cinema-wait`), and handed back to the
  // readable one if the scene does not come: the module or three.js fails
  // to load, a script throws before the first frame, or nothing has arrived
  // in WAIT_MS. cinema.js itself returns to it when there is no WebGL.
  // Not entered at all where the scene would not run: reduced motion, or a
  // browser without module scripts.
  var WAIT_MS = 8000;
  var cl = root.classList;
  var reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* no matchMedia */ }
  if (cl.contains('no-3d') && !reduced && 'noModule' in HTMLScriptElement.prototype) {
    var waiting = function () { return cl.contains('cinema-wait') || cl.contains('cinema-start'); };
    var readable = function () {
      cl.remove('cinema-wait');
      cl.remove('cinema-start');
      cl.add('no-3d');
    };
    cl.remove('no-3d');
    cl.add('cinema-wait');
    // A script that fails to load says so on its own element, and that event
    // does not bubble: it is caught on the way down. A module whose import
    // failed reports the same way.
    document.addEventListener('error', function (e) {
      var el = e.target;
      if (waiting() && el && el.tagName === 'SCRIPT' && /cinema\.js/.test(el.src || '')) readable();
    }, true);
    // A script that loaded and threw.
    window.addEventListener('error', function (e) {
      if (waiting() && e.target === window) readable();
    });
    // cinema.js replaces `cinema-wait` with `cinema-start` the moment it runs,
    // so this only ends a wait for a script that never came.
    setTimeout(function () { if (cl.contains('cinema-wait')) readable(); }, WAIT_MS);
  }
})();
