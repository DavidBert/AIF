/* anim-s16-time-shift: why high-resolution models shift t towards noise. Exact pixel arithmetic in the browser.
 * Small image: the 128 × 128 cat (DL.cat) averaged over 4 × 4 blocks → 32 × 32. Both resolutions get their own
 * independent Gaussian noise per pixel and the same x_t = (1 − t)·noise + t·image; both are shown at the same size
 * (the small one with nearest-neighbour upscaling).
 * Shift (SD3 Eq. 23, rewritten in this deck's convention, t = 0 noise): t' = t / (α − (α − 1)·t), α = √(m/n);
 * 32² → 128² is 16× more pixels, α = 4: t = 0.5 → t' = 0.5 / 2.5 = 0.2.
 * Steps: 0 the 32 × 32 cat at t = 0.5 · 1 the 128 × 128 cat appears; both play t from 0 to 0.5
 *        · 2 the large one's t slides to the shifted t' = 0.2: now as hard as the small one; the formula. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 650, S = 360, GAP = 220, T = 0.5, ALPHA = 4;
  var TSH = T / (ALPHA - (ALPHA - 1) * T);
  var XL = (W - 2 * S - GAP) / 2, XR = XL + S + GAP, IY = 24;
  var BY = IY + S + 92;                      // time bar y
  K.register('s16-time-shift', {
    steps: 3,
    size: [W, H],
    captions: [
      'A 32 × 32 cat at t = 0.5: nothing left to see',
      'Same t, 128 × 128: the cat is still clearly there',
      'Shift the large image towards noise: now equally hard'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      // ---- canvases
      var cS = K.h('canvas', { class: 'an-abs' }, R); cS.width = 32; cS.height = 32;
      K.pos(cS, XL, IY, S, S); cS.style.imageRendering = 'pixelated';
      var cB = DL.canvas(R, XR, IY, S, '');
      [cS, cB].forEach(function (c) { c.style.border = '5px solid var(--c-xt)'; c.style.borderRadius = '12px'; c.style.transition = 'opacity .6s'; });
      var lS = K.label(R, XL + S / 2, IY + S + 34, '32 × 32 pixels', 'an-b', 'c');
      var lB = K.label(R, XR + S / 2, IY + S + 34, '128 × 128 pixels', 'an-b', 'c');
      // ---- time bars
      function bar(x0) {
        var o = {};
        o.line = K.path(svg, K.line(x0, BY, x0 + S, BY), { color: '--line', width: 4 });
        o.d0 = K.s('circle', { cx: x0, cy: BY, r: 9, style: 'fill:var(--c-noise)' }, svg);
        o.d1 = K.s('circle', { cx: x0 + S, cy: BY, r: 9, style: 'fill:var(--c-data)' }, svg);
        o.l0 = K.label(R, x0 - 18, BY, '<span class="c-noise">noise</span>', 'an-tiny an-b', 'r');
        o.l1 = K.label(R, x0 + S + 18, BY, '<span class="c-data">data</span>', 'an-tiny an-b', 'l');
        o.ghost = K.s('circle', { cx: x0, cy: BY, r: 11, style: 'fill:none;stroke:var(--c-xt);stroke-width:3;stroke-dasharray:4 4;transition:none' }, svg);
        o.knob = K.s('circle', { cx: x0, cy: BY, r: 14, style: 'fill:var(--c-xt);stroke:var(--surface);stroke-width:3;transition:none' }, svg);
        o.tl = K.label(R, x0, BY + 40, '', 'an-b c-xt', 'c'); o.tl.style.transition = 'none';
        o.x0 = x0;
        o.parts = [o.line, o.d0, o.d1, o.l0, o.l1, o.knob, o.tl];
        return o;
      }
      var bS = bar(XL), bB = bar(XR);
      // ---- formula (step 2)
      var fx = K.label(R, W / 2, BY + 100,
        '<span class="an-formula"><i>t</i>′ = <i>t</i> / (α − (α − 1) <i>t</i>), &nbsp; α = √(128² / 32²) = 4</span>',
        'an-muted', 'c');
      fx.inner.style.fontSize = '26px';

      var img = null, small = null, eS = null, eB = null, tS = T, tB = T, anim = null, cur = -1;
      function paint() {
        if (!img) return;
        DL.paint(cS, small, [[1 - tS, eS], [tS, small.px]]);
        DL.paint(cB, img, [[1 - tB, eB], [tB, img.px]]);
      }
      function knobs(showShift) {
        [[bS, tS], [bB, tB]].forEach(function (q) {
          var b = q[0], t = q[1];
          b.knob.setAttribute('cx', b.x0 + S * t);
          b.tl.style.left = (b.x0 + S * t) + 'px';
          b.tl.inner.innerHTML = (b === bB && showShift ? 't′ = ' : 't = ') + t.toFixed(2);
        });
        bB.ghost.setAttribute('cx', bB.x0 + S * T);
      }
      DL.cat(function (im) {
        img = im;
        var px = new Float32Array(32 * 32 * 3);
        for (var y = 0; y < 32; y++) for (var x = 0; x < 32; x++) for (var c = 0; c < 3; c++) {
          var s = 0;
          for (var dy = 0; dy < 4; dy++) for (var dx = 0; dx < 4; dx++) s += im.px[3 * ((4 * y + dy) * 128 + 4 * x + dx) + c];
          px[3 * (y * 32 + x) + c] = s / 16;
        }
        small = { w: 32, h: 32, px: px };
        eS = DL.noise(32 * 32 * 3, 's16-noise-32');
        eB = DL.noise(128 * 128 * 3, 's16-noise-128');
        paint();
      });
      function vis(s) {
        K.vis(cB, s >= 1); K.vis(lB, s >= 1);
        bB.parts.forEach(function (p) { if (p.tagName === 'path') K.draw(p, s >= 1); else K.vis(p, s >= 1); });
        K.vis(bB.ghost, s >= 2); K.vis(bS.ghost, false); K.vis(fx, s >= 2);
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          vis(s);
          tS = T; tB = s >= 2 ? TSH : T;
          knobs(s >= 2); paint();
          if (s === 1 && from === 0) {
            tS = 0; tB = 0; knobs(false); paint();
            anim = DL.tween(2600, function (p) {
              var e = DL.ease(K.clamp((p - 0.15) / 0.85, 0, 1));
              tS = tB = T * e; knobs(false); paint();
            });
          } else if (s === 2 && from === 1) {
            tB = T; knobs(true); paint();
            anim = DL.tween(2000, function (p) {
              var e = DL.ease(K.clamp((p - 0.1) / 0.9, 0, 1));
              tB = T + (TSH - T) * e; knobs(true); paint();
            });
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
