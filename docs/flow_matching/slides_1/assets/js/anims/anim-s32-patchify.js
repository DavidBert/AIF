/* anim-s32-patchify: x_t (t = 0.4, exact, same cat and noise as slides 23 and 31) is cut into 4 × 4 patches that
 * fly into one row; each patch becomes a token by a real linear map (fixed seeded random 6 × 3072 matrix applied to
 * the patch pixels); positions 1…16 are added (sinusoidal position code added to the token values).
 * Steps: 0 the image with its grid · 1 the patches fly into a row · 2 each patch → a token (column of cells)
 *        · 3 positions added · 4 counter: 16 here → 256 tokens of width 1152 in SiT-XL/2. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 650, T = 0.4, N = 4, D = 6;
  K.register('s32-patchify', {
    steps: 5,
    size: [W, H],
    captions: [
      'The noisy image <span class="c-xt">x<sub>t</sub></span>, cut into a 4 × 4 grid of patches',
      'The patches line up: the image becomes a sequence',
      'Each patch is flattened and projected linearly: one <b>token</b> per patch',
      'A position is added, so each token knows where it came from',
      'Same recipe in the real model, with many more tokens'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var IS = 280, IX = (W - IS) / 2, IY = 14, P = IS / N;
      var GAP = 82, PS = 64, RY = 336, SS = 44, SY = 322;      // row of patches, then small patches above tokens
      var CELL = 18, CG = 3, PAD = 6, TW = CELL + 2 * PAD, TH = D * CELL + (D - 1) * CG + 2 * PAD, TY = 382;
      var NY = TY + TH + 28;
      var cx = function (i) { return W / 2 + (i - 7.5) * GAP; };
      // frame and label of the image
      var frame = K.box(R, IX - 8, IY - 8, IS + 16, IS + 16, '');
      frame.style.border = '5px solid var(--c-xt)'; frame.style.borderRadius = '14px';
      var ghost = K.box(R, IX, IY, IS, IS, ''); ghost.style.borderRadius = '6px'; ghost.style.backgroundSize = '100% 100%';
      var xl = K.label(R, IX - 40, IY + IS / 2, '<span class="c-xt" style="font-size:44px">x<sub>t</sub></span><br><span class="c-t" style="font-size:30px">t = 0.4</span>', 'an-b', 'r');
      xl.inner.style.textAlign = 'right';
      // the 16 patches (one div each, crop of the same data URL)
      var patches = [], toks = [], nums = [];
      for (var i = 0; i < N * N; i++) {
        var r = Math.floor(i / N), c = i % N;
        var p = K.box(R, 0, 0, 10, 10, '');
        p.style.backgroundSize = (N * 100) + '% ' + (N * 100) + '%';
        p.style.backgroundPosition = (c * 100 / (N - 1)) + '% ' + (r * 100 / (N - 1)) + '%';
        p.style.backgroundColor = 'var(--line)';
        p.style.transitionDuration = '1s';
        patches.push(p);
        // token: a column of D cells in a teal rounded frame
        var tk = K.box(R, cx(i) - TW / 2, TY, TW, TH, '');
        tk.style.border = '2px solid var(--c-xt)'; tk.style.borderRadius = '9px';
        tk.style.background = K.tint('--c-xt', 6); tk.style.transitionDuration = '.7s';
        tk.cells = [];
        for (var k = 0; k < D; k++) {
          var ce = K.box(tk, PAD - 2, PAD - 2 + k * (CELL + CG), CELL, CELL, '');
          ce.style.borderRadius = '3px'; ce.style.transitionDuration = '.9s';
          tk.cells.push(ce);
        }
        toks.push(tk);
        var nl = K.label(R, cx(i), NY, String(i + 1), 'an-b an-mono', 'c');
        nl.inner.style.fontSize = '26px'; nl.inner.style.color = 'var(--c-t)';
        nl.style.transitionDuration = '.6s';
        nums.push(nl);
      }
      var plus = K.label(R, cx(0) - 52, NY, '+', 'an-b an-muted', 'c'); plus.inner.style.fontSize = '30px';
      // counter
      var cnt = K.label(R, IX + IS + 70, IY + IS / 2, '', '', 'l');
      cnt.style.transitionDuration = '.6s';
      function setCount(n) {
        cnt.inner.innerHTML = '<span class="c-xt an-b" style="font-size:72px">' + n + '</span><span class="an-b" style="font-size:34px"> tokens</span>' +
          '<br><span class="an-muted" style="font-size:26px">SiT-XL/2: 32 × 32 latent, patch 2</span>' +
          '<br><span class="an-muted" style="font-size:26px">each token: width 1152</span>';
      }
      setCount(256);

      // values: real linear projection of the patch pixels, then + position code
      var vals = null, valsPos = null;
      function colour(v) { return K.tint('--c-xt', 10 + 85 * (0.5 + 0.5 * Math.tanh(1.3 * v))); }
      function paintTokens(withPos) {
        if (!vals) return;
        toks.forEach(function (tk, i) {
          var a = withPos ? valsPos[i] : vals[i];
          tk.cells.forEach(function (ce, k) { ce.style.background = colour(a[k]); });
        });
      }
      var curStep = 0;
      DL.cat(function (im) {
        var n = im.w * im.h * 3, eps = DL.noise(n, 'cat-eps'), xt = new Float32Array(n);
        for (var j = 0; j < n; j++) xt[j] = (1 - T) * eps[j] + T * im.px[j];
        var cv = document.createElement('canvas'); cv.width = im.w; cv.height = im.h;
        DL.paint(cv, im, [[1, xt]]);
        var url = 'url(' + cv.toDataURL() + ')';
        patches.forEach(function (p) { p.style.backgroundImage = url; }); ghost.style.backgroundImage = url;
        // linear projection 6 × (32·32·3), seeded Gaussian weights / sqrt(fan-in)
        var ps = im.w / N, fan = ps * ps * 3, g = DL.gauss('s32-proj'), Wm = [];
        for (var k = 0; k < D; k++) { var row = new Float32Array(fan); for (var q = 0; q < fan; q++) row[q] = g() / Math.sqrt(fan) * 1.6; Wm.push(row); }
        vals = []; valsPos = [];
        for (var i = 0; i < N * N; i++) {
          var r = Math.floor(i / N), c = i % N, v = [], vp = [];
          for (var k2 = 0; k2 < D; k2++) {
            var s = 0, q2 = 0;
            for (var y = 0; y < ps; y++) for (var x = 0; x < ps; x++) {
              var base = 3 * ((r * ps + y) * im.w + c * ps + x);
              s += Wm[k2][q2++] * xt[base] + Wm[k2][q2++] * xt[base + 1] + Wm[k2][q2++] * xt[base + 2];
            }
            var f = 1 / Math.pow(4, Math.floor(k2 / 2)), pe = (k2 % 2 ? Math.cos : Math.sin)((i + 1) * f);
            v.push(s); vp.push(s + 0.9 * pe);
          }
          vals.push(v); valsPos.push(vp);
        }
        paintTokens(curStep >= 3);
      });

      var anim = null, cur = -1;
      function place(p, x, y, s, rad) { K.pos(p, x, y, s, s); p.style.borderRadius = rad + 'px'; }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var fwd = s >= cur;
          patches.forEach(function (p, i) {
            var r = Math.floor(i / N), c = i % N, ord = fwd ? i : N * N - 1 - i;
            // stagger only the transition that is happening now
            var moving = (s === 1 && cur === 0) || (s === 2 && cur === 1);   // staggered flight forward only
            p.style.transitionDelay = moving ? (ord * 0.06) + 's' : '0s';
            p.style.transitionDuration = moving ? '1s' : '.45s';
            if (s === 0) place(p, IX + c * P + 1.5, IY + r * P + 1.5, P - 3, 3);
            else if (s === 1) place(p, cx(i) - PS / 2, RY, PS, 8);
            else place(p, cx(i) - SS / 2, SY, SS, 6);
          });
          frame.style.opacity = s === 0 ? 1 : 0.35; ghost.style.opacity = s === 0 ? 0 : 0.18;
          toks.forEach(function (tk, i) {
            var on = s >= 2, ord = fwd ? i : N * N - 1 - i;
            tk.style.transitionDelay = (s === 2 && cur === 1) ? (0.25 + ord * 0.07) + 's' : '0s';
            tk.style.opacity = on ? 1 : 0;
            tk.style.transform = on ? 'none' : 'translateY(-40px) scale(0.4)';
          });
          nums.forEach(function (nl, i) {
            var on = s >= 3;
            nl.style.transitionDelay = (s === 3 && cur === 2) ? (i * 0.05) + 's' : '0s';
            nl.style.opacity = on ? 1 : 0;
            nl.style.transform = on ? 'none' : 'translateY(36px)';
          });
          K.vis(plus, s >= 3);
          paintTokens(s >= 3);
          toks.forEach(function (tk, i) { tk.cells.forEach(function (ce) { ce.style.transitionDelay = (s === 3 && cur === 2) ? (0.3 + i * 0.05) + 's' : '0s'; }); });
          K.vis(cnt, s >= 4);
          if (s === 4 && cur === 3) {
            setCount(16);
            anim = DL.tween(1800, function (q) { setCount(Math.round(16 + 240 * DL.ease(q))); });
          } else setCount(256);
          cur = s; curStep = s;
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
