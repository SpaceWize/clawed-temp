/* Clawed Club — gremlin traces (draft).
   Something lives here, but you never see it. Each page load leaves two small signs:
   - a note it left in the code (signed -g), in a different section each time
   - two eyes that blink once in the footer, then are gone
   (The prints, scratches, crooked tab and gnawed corner were removed; glitches replace them.)
   Preview from the console: clawedClub.traces() moves the note, clawedClub.eyes() shows the eyes now. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  var NOTES = [
    "// don't touch this. it works. -g",
    "// TODO: eat the bugs -g",
    "// fixed it. you're welcome. -g",
    "// who keeps turning the lights on -g",
    "// tasted the css. needs salt. -g",
    "// was here -g",
    "// left you a semicolon. ; -g",
    "// shh. building. -g"
  ];

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function place() {
    all('.tr-note').forEach(function (el) { el.remove(); });
    var sections = shuffle(all('main .window'));

    // 1. A note left in the code: one section, under its last line
    var noteHome = sections.find(function (s) { return s.id !== 'apply'; });
    if (noteHome) {
      var body = noteHome.querySelector('.body');
      if (body) {
        var note = document.createElement('p');
        note.className = 'tr-note';
        note.setAttribute('aria-hidden', 'true');
        note.textContent = pick(NOTES);
        body.appendChild(note);
      }
    }

  }

  // 6. Eyes in the footer: once per visit, a little while after the footer comes into view
  var eyes;
  function buildEyes() {
    var footer = document.querySelector('footer.site');
    if (!footer) return null;
    var el = document.createElement('div');
    el.className = 'tr-eyes';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span></span><span></span>';
    footer.appendChild(el);
    // They don't like being looked at: they leave if the pointer comes close
    document.addEventListener('pointermove', function (e) {
      if (!el.classList.contains('is-open')) return;
      var r = el.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (dx * dx + dy * dy < 160 * 160) hideEyes();
    }, { passive: true });
    return el;
  }
  function hideEyes() { if (eyes) eyes.classList.remove('is-open'); }
  function showEyes() {
    if (!eyes) eyes = buildEyes();
    if (!eyes || eyes.classList.contains('is-open')) return;
    eyes.style.setProperty('--tr-ex', (6 + Math.random() * 18).toFixed(0) + '%');
    eyes.classList.add('is-open');
    setTimeout(hideEyes, 3200);
  }
  function watchFooter() {
    var footer = document.querySelector('footer.site');
    if (!footer || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      if (reduce && reduce.matches) return;
      setTimeout(showEyes, 1500 + Math.random() * 2500);
    }, { threshold: 1 });
    io.observe(footer);
  }

  place();
  watchFooter();

  window.clawedClub = window.clawedClub || {};
  window.clawedClub.traces = place;     // re-roll the traces
  window.clawedClub.eyes = showEyes;    // show the eyes now
})();
