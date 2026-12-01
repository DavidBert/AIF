/* anim-s50-faster: the cost of sampling counted in network calls, and the two distillations.
 * Strip: one column per Euler step from t = 0 to t = 1; with classifier-free guidance each step calls the network
 * twice (with and without the prompt). Arithmetic from the official defaults (FACTS.md 50-faster):
 * 50 steps × 2 = 100 calls → guidance-distilled (FLUX.1 [dev], w is an input) 50 calls → step-distilled
 * (FLUX.1 [schnell], FLUX.2 [klein] distilled) 4 calls.
 * Real images: lecture 1 run 2026-11-20, SiT-XL/2, class cat, guidance 4, Euler with N steps, same noise, NO
 * distillation (assets/img/run/sit_N*.jpg).
 * Steps: 0 the 100-call strip fills · 1 the unguided row folds into the guided one: 50 calls
 *        · 2 naive few-step sampling with the same model: 1, 2 vs 32 steps (real) · 3 step distillation: 4 calls. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 650, NS = 50, BW = 16, BH = 30, BG = 5, SX = 200, R1 = 98, R2 = 140;
  var SW = NS * (BW + BG) - BG, NB = 4, BIGW = 64;
  function colX(i) { return SX + i * (BW + BG); }
  function bigX(k) { return SX + (k + 0.5) * SW / NB - BIGW / 2; }
  function grp(i) { return Math.min(NB - 1, Math.floor(i * NB / NS)); }
  function ease(p) { return DL.ease(K.clamp(p, 0, 1)); }
  K.register('s50-faster', {
    steps: 4,
    size: [W, H],
    captions: [
      'Guided sampling: 2 network calls per step, tens of steps',
      '<b>Guidance distillation</b>: one call outputs the guided velocity',
      'Fewer steps with the same model? Blurry averages',
      '<b>Step distillation</b>: a student learns to take big steps'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      // ---- counter
      var cnt = K.label(R, SX + SW / 2, 40, '', 'an-b', 'c'); cnt.inner.style.fontSize = '36px';
      // ---- strip
      function box(x, y, w, dashed) {
        var b = K.box(R, x, y, w, BH, '');
        b.style.border = '3px ' + (dashed ? 'dashed' : 'solid') + ' var(--c-mod)'; b.style.borderRadius = '6px';
        b.style.background = K.tint('--c-mod', dashed ? 6 : 22);
        b.style.transition = 'opacity .3s'; return b;
      }
      var top = [], bot = [], big = [];
      for (var i = 0; i < NS; i++) { top.push(box(colX(i), R1, BW)); bot.push(box(colX(i), R2, BW, true)); }
      for (var k = 0; k < NB; k++) { var b = box(bigX(k), R1, BIGW); b.style.background = K.tint('--c-mod', 34); b.style.transition = 'none'; big.push(b); }
      var lTop = K.label(R, SX - 18, R1 + BH / 2, '', 'an-tiny an-b', 'r');
      var lBot = K.label(R, SX - 18, R2 + BH / 2, 'without prompt', 'an-tiny an-muted', 'r');
      var ax = K.path(svg, K.line(SX, 194, SX + SW, 194), { color: '--line', width: 3 });
      K.label(R, SX, 216, '<span class="c-noise">t = 0</span>', 'an-tiny an-b', 'c');
      K.label(R, SX + SW, 216, '<span class="c-data">t = 1</span>', 'an-tiny an-b', 'c');
      var hops = [];
      for (var h = 0; h < NB; h++) {
        var x1 = SX + h * SW / NB, x2 = SX + (h + 1) * SW / NB;
        var hp = K.path(svg, 'M' + x1 + ',192 C' + (x1 + 40) + ',156 ' + (x2 - 40) + ',156 ' + (x2 - 4) + ',190', { color: '--c-v', width: 4, arrow: true, arrowSize: 16 });
        hp.style.transitionDuration = '.6s'; hp._delay = (0.9 + 0.15 * h) + 's'; hops.push(hp);
      }
      var mod = K.label(R, SX + SW / 2, 230, '', 'an-tiny an-muted', 'c');
      // ---- real images (step 2+)
      var IS = 196, IG = 64, NIM = [1, 2, 32], IX0 = (W - 3 * IS - 2 * IG) / 2, IY = 300;
      var head = K.label(R, W / 2, IY - 30, 'same model, fewer Euler steps, no distillation', 'an-b', 'c');
      var ims = NIM.map(function (n, j) {
        var x = IX0 + j * (IS + IG);
        var im = K.h('img', { class: 'an-abs', src: 'assets/img/run/sit_N' + n + '.jpg', alt: 'SiT-XL/2 sample with ' + n + ' Euler steps' }, R);
        K.pos(im, x, IY, IS, IS); im.style.borderRadius = '10px'; im.style.border = '4px dashed var(--c-mod)';
        var l = K.label(R, x + IS / 2, IY + IS + 26, n + (n === 1 ? ' step' : ' steps'), 'an-b', 'c');
        im.style.transition = l.style.transition = 'opacity .6s';
        im.style.transitionDelay = l.style.transitionDelay = (0.25 * j) + 's';
        return [im, l];
      });
      var run = K.label(R, W / 2, IY + IS + 66, 'run 2026-11-20 · SiT-XL/2 · class cat · guidance 4 · same noise', 'an-mono an-muted an-tiny', 'c');
      var imgParts = [head, run].concat(ims[0], ims[1], ims[2]);

      var anim = null, cur = -1;
      function counter(s) {
        cnt.inner.innerHTML = s === 0 ? '50 steps × 2 calls = <span class="c-mod">100</span> network calls'
          : s <= 2 ? '50 steps × 1 call = <span class="c-mod">50</span> network calls'
          : '4 steps × 1 call = <span class="c-mod">4</span> network calls';
        lTop.inner.innerHTML = s === 0 ? '<span class="c-cond">with prompt</span>'
          : 'v<sub>θ</sub>(x, t, <span class="c-cond">c</span>, <span class="c-w">w</span>)';
        mod.inner.innerHTML = s === 0 ? '' : s <= 2 ? 'FLUX.1 [dev]: guidance-distilled, default 50 steps'
          : 'FLUX.1 [schnell]: 1 to 4 steps · FLUX.2 [klein]: 4 steps';
      }
      function restStrip(s) {
        top.forEach(function (b, i) { b.style.left = colX(i) + 'px'; b.style.opacity = s >= 3 ? '0' : '1'; });
        bot.forEach(function (b, i) { b.style.top = R2 + 'px'; b.style.opacity = s >= 1 ? '0' : '1'; });
        big.forEach(function (b) { b.style.opacity = s >= 3 ? '1' : '0'; b.style.transform = ''; });
        K.vis(lBot, s === 0);
        hops.forEach(function (hp) { hp.style.transitionDelay = s >= 3 ? hp._delay : '0s'; K.draw(hp, s >= 3); });
      }
      function active() { var sl = st.root.closest('.slide'); return !sl || sl.classList.contains('active'); }
      var played0 = false;
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          if (!active()) played0 = false;
          counter(s); restStrip(s);
          imgParts.forEach(function (e) { K.vis(e, s >= 2); });
          if (K.reduced()) return;
          if (s === 0 && active() && !played0 && from <= 0) {
            played0 = true;
            anim = DL.tween(1000, function (p) {
              var n = Math.round(p * NS);
              top.forEach(function (b, i) { b.style.opacity = i < n ? '1' : '0'; });
              bot.forEach(function (b, i) { b.style.opacity = i < n ? '1' : '0'; });
            });
          } else if (s === 1 && from === 0) {
            bot.forEach(function (b) { b.style.opacity = '1'; });
            anim = DL.tween(1400, function (p) {
              bot.forEach(function (b, i) {
                var q = ease((p - 0.006 * i) / 0.6);
                b.style.top = (R2 + (R1 - R2) * q) + 'px'; b.style.opacity = String(1 - q);
              });
            });
          } else if (s === 3 && from === 2) {
            top.forEach(function (b) { b.style.opacity = '1'; });
            big.forEach(function (b) { b.style.opacity = '0'; });
            anim = DL.tween(1800, function (p) {
              var q = ease(p / 0.75);
              top.forEach(function (b, i) {
                var tx = bigX(grp(i)) + BIGW / 2 - BW / 2;
                b.style.left = (colX(i) + (tx - colX(i)) * q) + 'px';
                b.style.opacity = String(1 - ease((p - 0.55) / 0.3));
              });
              big.forEach(function (b) { b.style.opacity = String(ease((p - 0.55) / 0.35)); });
            });
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
