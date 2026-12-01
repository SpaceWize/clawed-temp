/* Clawed Club — the site reacts (draft).
   - A blinking cursor sits at the end of the heading in whichever window you're looking at.
   - Section headings below the first screen type themselves in once, the first time you scroll to them.
     The full text stays in the page the whole time (the untyped part is see-through), so nothing jumps
     and screen readers read the whole heading.
   - Form fields get a green check once they're filled in correctly.
   Window lift, title-bar dots and key-press buttons are CSS only (styles.css, "the site reacts"). */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var still = reduce && reduce.matches;

  // ---- Cursor ----
  var caret = document.createElement('span');
  caret.className = 'rx-caret';
  caret.textContent = '▌';
  caret.setAttribute('aria-hidden', 'true');
  var windows = Array.prototype.slice.call(document.querySelectorAll('.window'));
  var active = null;

  // The cursor goes inside the glitch span on the big heading, so it sits after the last word
  function headingOf(win) {
    var h = win.querySelector('h1, h2');
    return h && (h.querySelector('.fx-glitch') || h);
  }

  function placeCaret() {
    if (!active) return;
    var h = headingOf(active);
    if (!h) return;
    var typed = h.querySelector('.rx-typed');
    if (typed) h.insertBefore(caret, typed.nextSibling);
    else if (caret.parentNode !== h || caret.nextSibling) h.appendChild(caret);
  }

  function findActive() {
    var y = window.innerHeight * 0.4, best = null;
    for (var i = 0; i < windows.length; i++) {
      var r = windows[i].getBoundingClientRect();
      if (r.top <= y && r.bottom >= y) { best = windows[i]; break; }
    }
    if (best && best !== active) { active = best; placeCaret(); }
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; findActive(); });
  }, { passive: true });
  window.addEventListener('resize', findActive);

  // ---- Headings type themselves in ----
  function typeIn(h) {
    var full = h.textContent;
    h.textContent = '';
    var typed = document.createElement('span'); typed.className = 'rx-typed';
    var rest = document.createElement('span'); rest.className = 'rx-rest'; rest.textContent = full;
    h.appendChild(typed); h.appendChild(rest);
    h._rxStart = function () {
      var i = 0;
      (function step() {
        i++;
        typed.textContent = full.slice(0, i);
        rest.textContent = full.slice(i);
        if (caret.parentNode === h) h.insertBefore(caret, rest);
        if (i < full.length) setTimeout(step, 18 + Math.random() * 38);
        else { h.textContent = full; if (active && headingOf(active) === h) h.appendChild(caret); }
      })();
    };
  }

  if (!still && 'IntersectionObserver' in window) {
    var pending = Array.prototype.slice.call(document.querySelectorAll('main .window h2')).filter(function (h) {
      return h.getBoundingClientRect().top > window.innerHeight;   // only ones you haven't seen yet
    });
    pending.forEach(typeIn);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        setTimeout(e.target._rxStart, 120);
      });
    }, { rootMargin: '0px 0px -20% 0px' });
    pending.forEach(function (h) { io.observe(h); });
  }

  findActive();

  // ---- Form fields: green check when filled in correctly ----
  var form = document.querySelector('form[data-apply]');
  if (form) {
    var check = function (el) {
      var field = el.closest('.field');
      if (!field || el.closest('.hp')) return;
      field.classList.toggle('rx-ok', el.value.trim() !== '' && el.checkValidity());
    };
    form.addEventListener('input', function (e) { if (e.target.matches('input, textarea, select')) check(e.target); });
    form.addEventListener('change', function (e) { if (e.target.matches('input, textarea, select')) check(e.target); });
    form.addEventListener('reset', function () {
      setTimeout(function () {
        Array.prototype.forEach.call(form.querySelectorAll('.rx-ok'), function (f) { f.classList.remove('rx-ok'); });
      });
    });
  }
})();
