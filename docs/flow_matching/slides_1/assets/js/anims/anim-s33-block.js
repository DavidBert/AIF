/* anim-s33-block: one Transformer block on 8 image tokens (the two middle rows of the 4 × 4 patches of x_t, t = 0.4,
 * same crops as slide 32). Token values: a fixed random linear map of the patch pixels (as on slide 32), then an
 * illustrative attention mix and an illustrative per-token MLP (weights are not from a trained model).
 * Steps: 0 tokens + one block (self-attention, MLP) · 1 the eye token gathers from all others, then every token does
 *        · 2 MLP: each token transformed on its own · 3 the block is stacked × 28, tokens come out the top. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 650, T = 0.4, NT = 8, D = 5, Q = 1;          // Q = the token on the cat's left eye
  var ATT = [0.10, 0.20, 0.13, 0.27, 0.05, 0.13, 0.07, 0.05];    // illustrative attention weights of token Q
  K.register('s33-block', {
    steps: 4,
    size: [W, H],
    captions: [
      'Image tokens enter a Transformer block',
      '<b>Self-attention</b>: each token gathers information from all the others',
      '<b>MLP</b>: then each token is transformed on its own',
      'Stack 28 blocks: the tokens come out the top'
    ],
    build: function (st) {
      var R = st.root;
      var GAP = 120, cx = function (k) { return W / 2 + (k - (NT - 1) / 2) * GAP; };
      var CELL = 18, CG = 3, PAD = 6, TW = CELL + 2 * PAD, TH = D * CELL + (D - 1) * CG + 2 * PAD;
      var THS = 50, THY = 596 - THS, TY = THY - 12 - TH, OTY = 12;
      var BX = cx(0) - 64, BW = cx(NT - 1) - cx(0) + 128, BY = 150, BH = TY - 18 - 150;
      var MY = BY + 16, MH = 64, AY = MY + MH + 14, AH = BY + BH - 12 - (MY + MH + 14);
      // stack ghosts (behind the block)
      var ghosts = [1, 2].map(function () {
        var g = K.box(R, BX, BY, BW, BH, ''); g.style.border = '3px solid var(--c-mod)'; g.style.borderRadius = '20px';
        g.style.background = 'var(--surface)'; g.style.transitionDuration = '.9s'; return g;
      }).reverse();
      var block = K.box(R, BX, BY, BW, BH, '');
      block.style.border = '4px solid var(--c-mod)'; block.style.borderRadius = '20px'; block.style.background = 'var(--surface)';
      var mlpBand = K.box(R, BX + 14, MY, BW - 28, MH, ''); mlpBand.style.borderRadius = '12px'; mlpBand.style.background = K.tint('--c-mod', 8);
      var attBand = K.box(R, BX + 14, AY, BW - 28, AH, ''); attBand.style.borderRadius = '12px'; attBand.style.background = K.tint('--c-mod', 8);
      K.label(R, BX - 22, MY + MH / 2, 'MLP', 'an-b c-mod', 'r');
      K.label(R, BX - 22, AY + AH / 2, 'self-attention', 'an-b c-mod', 'r');
      var x28 = K.label(R, BX + BW + 60, BY + BH / 2 - 10, '× 28', 'an-b c-mod', 'l'); x28.inner.style.fontSize = '48px';
      x28.style.transitionDuration = '.8s';
      // per-token MLP boxes
      var mlps = [];
      for (var k = 0; k < NT; k++) {
        var m = K.box(R, cx(k) - 23, MY + 9, 46, 46, ''); m.style.border = '3px solid var(--c-mod)'; m.style.borderRadius = '10px';
        m.style.background = 'var(--surface)'; m.style.transitionDuration = '.3s'; mlps.push(m);
      }
      // svg layer above the bands for the attention arcs and the per-token lines
      var svg = st.layer();
      var arcs = [], webs = [], ups = [];
      function arc(i, j) { var x1 = cx(i), x2 = cx(j), h = 72 + 0.17 * Math.abs(x2 - x1), y = TY - 4; return 'M' + x1 + ',' + y + ' C' + x1 + ',' + (y - h) + ' ' + x2 + ',' + (y - h) + ' ' + x2 + ',' + y; }
      var amax = Math.max.apply(null, ATT);
      for (var j = 0; j < NT; j++) {
        if (j === Q) { arcs.push(null); continue; }
        var p = K.path(svg, arc(j, Q), { color: '--c-xt', width: 2 + 6 * ATT[j] / amax });
        p._op = 0.25 + 0.75 * ATT[j] / amax; p.style.transitionDuration = '1.1s'; arcs.push(p);
      }
      for (var a = 0; a < NT; a++) for (var b = a + 1; b < NT; b++) {
        if (a === Q || b === Q) continue;
        var w = K.path(svg, arc(a, b), { color: '--c-xt', width: 2 });
        w._op = 0.16 + 0.12 * K.rng('w' + a + b)(); w.style.transitionDuration = '.9s'; webs.push(w);
      }
      for (var u = 0; u < NT; u++) {
        var up = K.path(svg, K.line(cx(u), TY - 6, cx(u), MY + 58), { color: '--c-mod', width: 3 });
        up._op = 0.7; up.style.transitionDuration = '.6s'; up.style.transitionDelay = (u * 0.08) + 's'; ups.push(up);
      }
      // tokens, thumbnails, output tokens
      function token(x, y) {
        var tk = K.box(R, x - TW / 2, y, TW, TH, '');
        tk.style.border = '2px solid var(--c-xt)'; tk.style.borderRadius = '9px'; tk.style.background = K.tint('--c-xt', 6);
        tk.cells = [];
        for (var c = 0; c < D; c++) {
          var ce = K.box(tk, PAD - 2, PAD - 2 + c * (CELL + CG), CELL, CELL, ''); ce.style.borderRadius = '3px'; ce.style.transitionDuration = '.8s'; tk.cells.push(ce);
        }
        return tk;
      }
      var toks = [], thumbs = [], outs = [];
      for (var t = 0; t < NT; t++) {
        toks.push(token(cx(t), TY));
        var th = K.box(R, cx(t) - THS / 2, THY, THS, THS, ''); th.style.borderRadius = '6px';
        th.style.backgroundSize = '400% 400%';
        var r = 1 + Math.floor(t / 4), c = t % 4;
        th.style.backgroundPosition = (c * 100 / 3) + '% ' + (r * 100 / 3) + '%';
        th.style.backgroundColor = 'var(--line)';
        thumbs.push(th);
        var o = token(cx(t), OTY); o.style.transitionDuration = '.9s'; outs.push(o);
      }
      var ring = K.box(R, cx(Q) - THS / 2 - 6, THY - 6, THS + 12, THS + 12, '');
      ring.style.border = '3px solid var(--c-xt)'; ring.style.borderRadius = '10px';

      // values
      var V0 = null, V1 = null, V2 = null, V3 = null;
      function colour(v) { return K.tint('--c-xt', 10 + 85 * (0.5 + 0.5 * Math.tanh(1.3 * v))); }
      function paint(tk, v) { tk.cells.forEach(function (ce, i) { ce.style.background = colour(v[i]); }); }
      DL.cat(function (im) {
        var n = im.w * im.h * 3, eps = DL.noise(n, 'cat-eps'), xt = new Float32Array(n);
        for (var q = 0; q < n; q++) xt[q] = (1 - T) * eps[q] + T * im.px[q];
        var cv = document.createElement('canvas'); cv.width = im.w; cv.height = im.h;
        DL.paint(cv, im, [[1, xt]]);
        var url = 'url(' + cv.toDataURL() + ')';
        thumbs.forEach(function (th) { th.style.backgroundImage = url; });
        var ps = im.w / 4, fan = ps * ps * 3, g = DL.gauss('s33-proj');
        var Wm = []; for (var d = 0; d < D; d++) { var row = new Float32Array(fan); for (var f = 0; f < fan; f++) row[f] = g() / Math.sqrt(fan) * 1.6; Wm.push(row); }
        V0 = [];
        for (var t2 = 0; t2 < NT; t2++) {
          var r2 = 1 + Math.floor(t2 / 4), c2 = t2 % 4, v = [];
          for (var d2 = 0; d2 < D; d2++) {
            var s = 0, i2 = 0;
            for (var y = 0; y < ps; y++) for (var x = 0; x < ps; x++) {
              var base = 3 * ((r2 * ps + y) * im.w + c2 * ps + x);
              s += Wm[d2][i2++] * xt[base] + Wm[d2][i2++] * xt[base + 1] + Wm[d2][i2++] * xt[base + 2];
            }
            v.push(s);
          }
          V0.push(v);
        }
        // illustrative attention mix and MLP
        V1 = V0.map(function (vi, i) {
          var ws = i === Q ? ATT : K.softmax(V0.map(function (vj, j) { return -0.6 * Math.abs(i - j) + (i === j ? 1 : 0); }));
          return vi.map(function (x0, d3) { var m = 0; for (var j2 = 0; j2 < NT; j2++) m += ws[j2] * V0[j2][d3]; return 0.4 * x0 + 1.4 * m; });
        });
        var gm = DL.gauss('s33-mlp'), M = []; for (var a2 = 0; a2 < D; a2++) { var mr = []; for (var b2 = 0; b2 < D; b2++) mr.push(gm() * 0.9); M.push(mr); }
        V2 = V1.map(function (vi) { return M.map(function (mr) { var s2 = 0; for (var e = 0; e < D; e++) s2 += mr[e] * vi[e]; return Math.tanh(s2) * 1.4; }); });
        V3 = V2.map(function (vi) { return M.map(function (mr) { var s3 = 0; for (var e = 0; e < D; e++) s3 += mr[e] * vi[e]; return Math.tanh(s3) * 1.4; }); });
        rest(cur < 0 ? 0 : cur);
      });

      var timers = [], cur = -1;
      function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
      function tokVals(s, i) { return s >= 2 ? V2[i] : s >= 1 ? V1[i] : V0[i]; }
      function setTok(i, v) { if (V0) paint(toks[i], v); }
      function showArcs(strong, web) {
        arcs.forEach(function (p) { if (p) K.draw(p, strong); });
        webs.forEach(function (p) { K.draw(p, web); });
      }
      function rest(s) {   // the resting state of step s (no timers)
        showArcs(s === 1, s === 1);
        ups.forEach(function (p) { K.draw(p, s >= 2); });
        mlps.forEach(function (m) { m.style.background = 'var(--surface)'; });
        if (V0) for (var i = 0; i < NT; i++) { paint(toks[i], tokVals(s, i)); paint(outs[i], V3[i]); }
      }
      function stack(s) {
        ghosts.forEach(function (g, i) {
          var on = s >= 3, d = (ghosts.length - i);
          g.style.transform = on ? 'translate(' + (13 * d) + 'px,' + (-9 * d) + 'px)' : 'none';
          g.style.opacity = on ? 1 : 0;
        });
        K.vis(x28, s >= 3);
        outs.forEach(function (o, i) {
          var on = s >= 3;
          o.style.transitionDelay = on && cur === 2 ? (0.5 + i * 0.05) + 's' : '0s';
          o.style.opacity = on ? 1 : 0;
          o.style.transform = on ? 'none' : 'translateY(' + (BY - OTY) + 'px) scale(0.6)';
        });
      }
      return {
        update: function (s) {
          timers.forEach(clearTimeout); timers = [];
          stack(s);
          K.vis(ring, s >= 1); toks[Q].style.borderWidth = s >= 1 ? '4px' : '2px';
          if (s === 1 && cur === 0 && V0) {
            showArcs(false, false); ups.forEach(function (p) { K.draw(p, false); });
            for (var i = 0; i < NT; i++) setTok(i, V0[i]);
            later(30, function () { arcs.forEach(function (p) { if (p) K.draw(p, true); }); });
            later(1200, function () { setTok(Q, V1[Q]); });
            later(1900, function () { webs.forEach(function (p) { K.draw(p, true); }); });
            later(2500, function () { for (var j = 0; j < NT; j++) if (j !== Q) setTok(j, V1[j]); });
          } else if (s === 2 && cur === 1 && V0) {
            showArcs(false, false);
            for (var i2 = 0; i2 < NT; i2++) setTok(i2, V1[i2]);
            later(400, function () { ups.forEach(function (p) { K.draw(p, true); }); });
            mlps.forEach(function (m, k) {
              later(900 + k * 110, function () { m.style.background = K.tint('--c-mod', 55); });
              later(1250 + k * 110, function () { m.style.background = 'var(--surface)'; setTok(k, V2[k]); });
            });
          } else rest(s);
          if (V3) outs.forEach(function (o, i) { paint(o, V3[i]); });
          cur = s;
        },
        destroy: function () { timers.forEach(clearTimeout); }
      };
    }
  });
})();
