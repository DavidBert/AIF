/* anim-s54-questions: calm image loop for the closing slide. FlowEdit (Kulikov et al. 2024, arXiv:2412.08629),
 * official project-page pairs (MEDIA.md, revision 2026-11-22): "Two penguins" -> "Two origami penguins",
 * "A horse in the field" -> "A pink toy horse in the field". Each image holds ~2.8 s, then cross-fades (1.2 s).
 * One step, no click. With data-autoplay it loops only while its slide is active; the rest frame (screenshots,
 * reduced motion, inactive slide) is the first source photo. */
(function () {
  var K = window.AnimKit;
  var S = 560, M = 'assets/media/r/', SEG = 4000, FADE = 1200, HOLD0 = 1000;
  var FR = [
    ['flowedit-penguins-before', 'Two penguins', false],
    ['flowedit-penguins-after', 'Two origami penguins', true],
    ['flowedit-horse-before', 'A horse in the field', false],
    ['flowedit-horse-after', 'A pink toy horse in the field', true]
  ];
  var CYCLE = SEG * FR.length;

  K.register('s54-questions', {
    steps: 1,
    size: [S, S],
    captions: null,
    build: function (st, opts) {
      var R = st.root;
      var frames = FR.map(function (f) {
        var d = K.box(R, 0, 0, S, S, 's54-fr');
        var im = K.h('img', { src: M + f[0] + '.jpg', alt: f[1], class: 's54-img' + (f[2] ? ' s54-edit' : '') }, d);
        K.h('div', { class: 's54-chip', html: (f[2] ? '<span class="s54-ar">→</span> ' : '') + '“' + f[1] + '”' }, d);
        return d;
      });
      var u = 0;
      function paint() {
        var t = u * CYCLE, i = Math.floor(t / SEG) % FR.length, r = t - i * SEG, f = 0;
        if (r > SEG - FADE) { f = (r - (SEG - FADE)) / FADE; f = f * f * (3 - 2 * f); }
        frames.forEach(function (d, k) {
          var o = k === i ? 1 : (k === (i + 1) % FR.length ? f : 0);
          d.style.opacity = o; d.style.zIndex = k === i ? 1 : 2;
        });
      }
      paint();

      var loop = !!opts.autoplay && !K.reduced(), running = false, raf = 0, t0 = null, mo = null;
      function host() { return R.closest('.slide'); }
      function tick(ts) {
        if (!running) return;
        if (t0 === null) t0 = ts + HOLD0;
        u = ts < t0 ? 0 : ((ts - t0) % CYCLE) / CYCLE; paint();
        raf = requestAnimationFrame(tick);
      }
      function sync() {
        var s = host(), on = loop && !!s && s.classList.contains('active');
        if (on === running) return;
        running = on;
        if (on) { t0 = null; raf = requestAnimationFrame(tick); }
        else { cancelAnimationFrame(raf); u = 0; paint(); }
      }
      if (loop) {
        mo = new MutationObserver(sync);
        setTimeout(function () { var s = host(); if (s) mo.observe(s, { attributes: true, attributeFilter: ['class'] }); sync(); }, 0);
      }
      return {
        update: function () { if (!running) { u = 0; paint(); } },
        destroy: function () { running = false; cancelAnimationFrame(raf); if (mo) mo.disconnect(); }
      };
    }
  });
})();
