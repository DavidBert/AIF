/* anim-g3-flows: a normalizing flow is a network you can run backwards.
 * REAL run (GENREAL, 2026-11-21): RealNVP-style flow, 10 affine coupling layers, max likelihood on MNIST.
 * Everything shown is real: GENREAL.flow.roundtrip[k] (x, z = f(x) shown as grey = 0, black/white = ∓3, f⁻¹(z),
 * max round-trip error), GENREAL.flow.samples[k].t10 (decoded from fixed z ~ N(0, I), seed 2026),
 * GENREAL.metrics (judge classifier, crude proxy). The noise picture of step 3 is drawn in the browser (seeded),
 * with the same grey scale as z; the cross-fade while the image is inside the stack is a display device
 * (the intermediate layer outputs are not shown).
 * Steps: 0 digit + stack · 1 forward: x → z · 2 backward: z → x exactly, then 2 quick round trips
 *        · 3 noise backwards → new digits · 4 pipeline shrinks left, trilemma triangle */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 650;
  var S = 220, IY = 100, CY = IY + S / 2;            // big image slots
  var XL = 180, NL = 10, LW = 24, LG = 22;           // left slot, layers
  var SX0 = XL + S + 100, SW = NL * LW + (NL - 1) * LG, SX1 = SX0 + SW;
  var XR = SX1 + 100;                                // right slot
  var LH = 300, LY = CY - LH / 2;                    // layer height
  var GS = 170;                                      // ghost size inside the stack
  var RS = 100, RG = 20, RN = 8, RY = 448;           // samples row
  var RX0 = W / 2 - (RN * RS + (RN - 1) * RG) / 2;
  var BIG = 8, ROW = [0, 1, 2, 3, 6, 7, 9, 10];      // which real samples
  var FLICK = [1, 2];                                // extra round trips in step 2
  var SHRINK = 'translate(-104px, 40px) scale(0.8)';

  K.register('g3-flows', {
    steps: 5,
    size: [W, H],
    captions: [
      'A real digit, and a stack of 10 <span class="c-mod an-b">invertible layers</span>',
      '<b>Forward</b>: 784 numbers in, 784 out, and it looks like <span class="c-noise an-b">noise</span>',
      '<b>Backward</b> through the same layers: the digit comes back exactly',
      'Fresh <span class="c-noise an-b">noise</span>, run backwards: new digits, readable but grainy',
      'One pass, every image covered, but the quality lags'
    ],
    build: function (st) {
      var R = st.root, G = window.GENREAL, F = G.flow, M = G.metrics;
      var RT = F.roundtrip;

      /* ---- noise picture (browser, seeded), same grey scale as z: black = −3, white = +3 ---- */
      var nc = document.createElement('canvas'); nc.width = 28; nc.height = 28;
      var ng = nc.getContext('2d'), id = ng.createImageData(28, 28), gz = DL.gauss(2026);
      for (var i = 0; i < 784; i++) { var v = Math.round(255 * K.clamp(0.5 + gz() / 6, 0, 1)); id.data[4 * i] = id.data[4 * i + 1] = id.data[4 * i + 2] = v; id.data[4 * i + 3] = 255; }
      ng.putImageData(id, 0, 0);
      var NOISE = nc.toDataURL();

      /* ---- everything of the pipeline lives in one wrapper (shrinks at step 4) ---- */
      var wrap = K.box(R, 0, 0, W, H, '');
      wrap.style.transformOrigin = '0 0'; wrap.style.transition = 'transform .9s cubic-bezier(.45,.05,.25,1)';
      var svg = K.s('svg', { class: 'an-svg', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H }, wrap);

      function frame(el, col, dashed, bw) {
        el.style.border = (bw || 5) + 'px ' + (dashed ? 'dashed' : 'solid') + ' var(' + col + ')';
      }
      function pic(x, y, s, col) {
        var i = K.h('img', { class: 'an-abs', alt: '' }, wrap); K.pos(i, x, y, s, s);
        i.style.imageRendering = 'pixelated'; i.style.borderRadius = '12px'; i.style.background = '#000';
        frame(i, col, false); i.style.transition = 'opacity .25s';
        return i;
      }
      function src(img, s) { if (img._src !== s) { img._src = s; img.src = s; } }

      var Limg = pic(XL, IY, S, '--c-data');
      var Rimg = pic(XR, IY, S, '--c-noise');

      /* ghost travelling through the stack: A underneath, B (cross-fading) on top */
      var ghost = K.box(wrap, 0, 0, S, S, ''); ghost.style.transition = 'none';
      ghost.style.borderRadius = '12px'; ghost.style.overflow = 'hidden'; ghost.style.border = '4px solid var(--muted)'; ghost.style.background = '#000';
      var gA = K.h('img', { class: 'an-abs', alt: '' }, ghost), gB = K.h('img', { class: 'an-abs', alt: '' }, ghost);
      [gA, gB].forEach(function (g) { g.style.left = g.style.top = '0'; g.style.width = g.style.height = '100%'; g.style.imageRendering = 'pixelated'; });

      /* the 10 layers, on top of the ghost */
      var layers = [];
      for (var k = 0; k < NL; k++) {
        var L = K.box(wrap, SX0 + k * (LW + LG), LY, LW, LH, '');
        L.style.borderRadius = '9px'; L.style.border = '3px solid var(--c-mod)';
        L.style.transition = 'background-color .12s, box-shadow .12s';
        L._c = SX0 + k * (LW + LG) + LW / 2;
        layers.push(L);
      }
      function light(idx) {
        layers.forEach(function (L, k) {
          var on = k === idx;
          L.style.background = on ? 'var(--c-mod)' : K.tint('--c-mod', 16);
          L.style.boxShadow = on ? '0 0 22px var(--c-mod)' : 'none';
        });
      }
      /* double-headed arrow over the stack, "10 invertible layers" under it */
      var arr = K.path(svg, K.line(SX0 - 10, LY - 26, SX1 + 10, LY - 26), { color: '--c-mod', width: 4, arrow: true, arrowStart: true, arrowSize: 18 });
      var fL = K.label(wrap, SX1 + 4, LY - 34, '<i>f</i>', 'c-mod an-b', 'b'); fL.inner.style.fontSize = '30px';
      var fiL = K.label(wrap, SX0 - 4, LY - 34, '<i>f</i><sup>−1</sup>', 'c-mod an-b', 'b'); fiL.inner.style.fontSize = '30px';
      var stackL = K.label(wrap, (SX0 + SX1) / 2, LY + LH + 14, '10 invertible layers', 'an-muted', 't'); stackL.inner.style.fontSize = '27px';

      /* labels over the slots */
      var lab = { x: '<i>x</i>', back: '<i>f</i><sup>−1</sup>(<i>z</i>)', z: '<i>z</i> = <i>f</i>(<i>x</i>)', n: '<i>z</i> ~ N(0, I)' };
      var Llab = K.label(wrap, XL + S / 2, IY - 14, '', 'c-data an-b', 'b'); Llab.inner.style.fontSize = '32px';
      var Rlab = K.label(wrap, XR + S / 2, IY - 14, '', 'c-noise an-b', 'b'); Rlab.inner.style.fontSize = '32px';
      function setLab(p, html) { if (p._h !== html) { p._h = html; p.inner.innerHTML = html; } }

      /* numbers under the slots and under the stack */
      function num(x, big) {
        var l = K.label(wrap, x, IY + S + 22, '<span class="an-b an-display" style="font-size:44px">' + big + '</span><br><span class="an-muted" style="font-size:26px">numbers</span>', '', 't');
        l.inner.style.textAlign = 'center'; l.inner.style.lineHeight = '1.05'; return l;
      }
      var nL = num(XL + S / 2, '784'), nR = num(XR + S / 2, '784');
      var keep = K.label(wrap, (SX0 + SX1) / 2, RY + 20, 'nothing thrown away', 'an-b', 't'); keep.inner.style.fontSize = '32px';
      var shown = [0].concat(FLICK), errMax = Math.max.apply(null, shown.map(function (k) { return RT[k].max_abs_err; }));
      var ex = Math.floor(Math.log10(errMax)), mant = (errMax / Math.pow(10, ex)).toFixed(1);
      var err = K.label(wrap, (SX0 + SX1) / 2, RY + 20, 'round-trip error ≤ ' + mant + ' × 10<sup>' + String(ex).replace('-', '−') + '</sup>',
        'an-mono an-b', 't'); err.inner.style.fontSize = '32px';
      var errU = K.label(wrap, (SX0 + SX1) / 2, RY + 66, 'pixels in [0, 1]', 'an-muted', 't'); errU.inner.style.fontSize = '24px';

      /* samples row (real, dashed = produced by the model) */
      var row = ROW.map(function (k, j) {
        var i = K.h('img', { class: 'an-abs', alt: '', src: F.samples[k].t10 }, wrap); K.pos(i, RX0 + j * (RS + RG), RY, RS, RS);
        i.style.imageRendering = 'pixelated'; i.style.borderRadius = '9px'; i.style.background = '#000'; frame(i, '--c-data', true, 4);
        return i;
      });
      // preload
      RT.forEach(function (r) { [r.input, r.z_img, r.back].forEach(function (s) { (new Image()).src = s; }); });
      (new Image()).src = F.samples[BIG].t10;

      /* run label + triangle (outside the wrapper) */
      var runL = K.label(R, 24, 584, 'run 2026-11-21 · RealNVP-style flow on MNIST, ' + F.layers + ' layers', 'an-mono an-muted', 'l');
      runL.inner.style.fontSize = '20px';
      var T = window.Trilemma.make(st, 1200, 330, 300);
      var pct = function (v) { return Math.round(100 * v) + '%'; };
      var tri = K.label(R, 1200, 520, '1 network pass · exact inverse<br>' + pct(M.flow.recognised) + ' of samples recognised (GAN: ' + pct(M.gan.recognised) + ')', 'an-muted', 't');
      tri.inner.style.fontSize = '24px'; tri.inner.style.textAlign = 'center'; tri.inner.style.lineHeight = '1.35';

      /* ---- one render function: step s, progress p of the move into s (p = 1: rest) ---- */
      function lerp(a, b, t) { return a + (b - a) * t; }
      function seg(p, a, b) { return K.clamp((p - a) / (b - a), 0, 1); }
      // v = position from the left slot (0) to the right slot (1); null = no ghost
      function travel(v, aSrc, bSrc) {
        if (v === null) { ghost.style.opacity = 0; light(-1); return; }
        var cx = lerp(XL + S / 2, XR + S / 2, v), sz = S - (S - GS) * Math.sin(Math.PI * v);
        K.pos(ghost, cx - sz / 2, CY - sz / 2, sz, sz); ghost.style.opacity = 1;
        src(gA, aSrc); src(gB, bSrc);
        gB.style.opacity = K.clamp((cx - SX0) / (SX1 - SX0), 0, 1);
        var idx = -1;
        layers.forEach(function (L, k) { if (Math.abs(cx - L._c) <= (LW + LG) / 2) idx = k; });
        light(idx);
      }
      function render(s, p) {
        var Ls = null, Ldash = false, Rs = null, v = null, a = null, b = null, rowA = 0;
        var Lt = lab.x, Rt = lab.z, nums = false, keepOn = false, errOn = false;
        if (s === 0) { Ls = RT[0].input; }
        else if (s === 1) {
          var u = DL.ease(p); Ls = RT[0].input;
          if (p < 1) { v = u; a = RT[0].input; b = RT[0].z_img; } else { Rs = RT[0].z_img; nums = keepOn = true; }
        } else if (s === 2) {
          nums = true;
          if (p < 0.55) {                                        // the main digit, backward, then a short hold
            var q = seg(p, 0, 0.4); Rs = RT[0].z_img;
            if (q < 1) { Ls = RT[0].input; v = 1 - DL.ease(q); a = RT[0].back; b = RT[0].z_img; }
            else { Ls = RT[0].back; Ldash = true; Lt = lab.back; errOn = true; }
          } else {                                               // two quick round trips
            errOn = true;
            var j = p < 0.775 ? 0 : 1, a0 = j ? 0.775 : 0.55, q2 = seg(p, a0, a0 + 0.225), r = RT[FLICK[j]];
            if (q2 < 0.45) {
              var uf = DL.ease(q2 / 0.45); Ls = r.input;
              if (uf < 1) { v = uf; a = r.input; b = r.z_img; } else Rs = r.z_img;
            } else if (q2 < 0.9) {
              var ub = DL.ease((q2 - 0.45) / 0.45); Rs = r.z_img;
              if (ub < 1) { Ls = r.input; v = 1 - ub; a = r.back; b = r.z_img; } else { Ls = r.back; Ldash = true; Lt = lab.back; }
            } else { Rs = r.z_img; Ls = r.back; Ldash = true; Lt = lab.back; }
          }
        } else {                                                 // 3 and 4: generate
          Rs = NOISE; Rt = lab.n; Lt = lab.back;
          var g = s === 3 ? p : 1, q3 = seg(g, 0, 0.6);
          if (q3 < 1) { v = 1 - DL.ease(q3); a = F.samples[BIG].t10; b = NOISE; }
          else { Ls = F.samples[BIG].t10; Ldash = true; }
          rowA = g;
        }
        // slots
        if (Ls) { src(Limg, Ls); Limg.style.opacity = 1; } else Limg.style.opacity = 0;
        frame(Limg, '--c-data', Ldash);
        if (Rs) { src(Rimg, Rs); Rimg.style.opacity = 1; } else Rimg.style.opacity = 0;
        setLab(Llab, Lt); K.vis(Llab, !!Ls);
        setLab(Rlab, Rt); K.vis(Rlab, !!Rs);
        travel(v, a, b);
        K.vis(nL, nums); K.vis(nR, nums); K.vis(keep, keepOn); K.vis(err, errOn); K.vis(errU, errOn);
        row.forEach(function (i, j) { i.style.opacity = K.clamp((rowA - 0.6 - 0.04 * j) / 0.1, 0, 1); });
        // step 4: shrink the pipeline, show the triangle
        wrap.style.transform = s === 4 ? SHRINK : 'none';
        T.show(s === 4); T.set(s === 4 ? { quality: false, speed: true, diversity: true } : null);
        K.vis(tri, s === 4);
      }

      var cur = -1, tw = null, DUR = { 1: 2000, 2: 3000, 3: 2600 };
      return {
        update: function (s) {
          if (tw) { tw.stop(); tw = null; }
          var was = cur; cur = s;
          if (s === was + 1 && DUR[s]) { render(s, 0); tw = DL.tween(DUR[s], function (p) { render(s, p); }); }
          else render(s, 1);
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
