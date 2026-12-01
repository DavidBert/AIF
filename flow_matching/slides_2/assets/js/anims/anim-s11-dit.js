/* anim-s11-dit: the DiT of lecture 1, seen as one stream of image tokens, then a zoom into its cross-attention layer.
 * Steps 0-2 use the same token rows, in the same positions, as anim-s13-mmdit.js (slide 13): text tokens on the left
 * (magenta, the word pieces of slide 12), image tokens on the right (teal, real crops of the noisy cat, t = 0.5, exact
 * pixel arithmetic). Token values are illustrative (seeded) 4-d vectors; from step 3 on they are used for real:
 * Q = x W_Q (image), K = c W_K, V = c W_V (text), A = row-softmax(Q K^T / sqrt(d)), output x + A V, all computed here.
 * The rectangular matrix (rows = image queries, columns = text keys) is drawn like window.AttnMatrix (slide 14):
 * same cell size (48), inset, radii and colours (cells tinted by the column group, text = magenta).
 * Steps: 0 image tokens + block · 1 time / class vector · 2 text tokens, read through cross-attention
 *        · 3 zoom: image tokens -> W_Q -> queries · 4 text tokens -> W_K, W_V -> keys, values
 *        · 5 the attention matrix, row by row · 6 each image token gets its row x V; text tokens never change. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  /* ---- shared geometry with anim-s13-mmdit.js (keep identical) ---- */
  var W = 1500, H = 690;
  var WORDS = ['a', 'tab', 'by', 'cat', 'reading', 'a', 'newspaper'];
  var NT = WORDS.length, NI = 7, SP = 82, GAPC = 120, X0 = 110;
  var D = 4, CELL = 18, CG = 3, PAD = 6, TW = CELL + 2 * PAD, TH = D * CELL + (D - 1) * CG + 2 * PAD;
  var TY = 466, OTY = 18, LBY = 600, THS = 48;
  var BY = 136, BH = 290, MLPY = 150, MLPH = 58, ATY = 220, ATH = 132, PRY = 364, PRH = 50;
  var PATCH = [4, 5, 6, 7, 8, 9, 10];
  function tx(i) { return X0 + i * SP; }
  function ix(j) { return X0 + (NT - 1) * SP + GAPC + j * SP; }
  var LX0 = tx(0) - 50, LX1 = tx(NT - 1) + 50, RX0 = ix(0) - 50, RX1 = ix(NI - 1) + 50;
  /* ------------------------------------------------------------------ */
  var CHX = 1300, CHY = 266;   // time chip
  /* ---- zoomed cross-attention layout (steps 3-6) ---- */
  var C = 48, MX = 500, MY = 284, MW = NT * C, MH = NI * C, INS = 3;   // matrix: rows = image queries, cols = text keys
  function cx(k) { return MX + C / 2 + k * C; }          // column centre (text token k)
  function ry(j) { return MY + C / 2 + j * C; }          // row centre (image token j)
  var TT = 56;                                            // top of the text tokens once moved
  var PBY = 162, PBH = 26, PBW = 36;                      // W_K, W_V boxes (one per text token)
  var SC = 10, SG = 2, SPD = 4, SVW = SC + 2 * SPD, SVH = D * SC + (D - 1) * SG + 2 * SPD;   // small vectors (Q, K, V)
  var KVY = 206;                                          // top of the K and V vectors
  var QX = MX - 22 - SVH, WQX = QX - 22 - 32, IMX = WQX - 18 - TH / 2, THX = IMX - TH / 2 - 30;
  var HI = 1, CAT = 3;                                    // highlighted patch (the cat's left eye), the word "cat"
  var ZOOM = '1.1s';

  K.register('s11-dit', {
    steps: 7,
    size: [W, H],
    captions: [
      'DiT: the sequence is made of <span class="c-xt">image tokens</span> only',
      'Time (or class) enters from the side: <b>scale and shift</b>',
      'Text is read through <b>cross-attention</b>, one way',
      '<b>Queries</b> come from the <span class="c-xt">image tokens</span>: what am I looking for?',
      '<b>Keys and values</b> come from the <span class="c-cond">text tokens</span>',
      'Every query meets every key: <b>one softmax per row</b>',
      'Image tokens are updated; <span class="c-cond">text tokens</span> never are'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var rng = K.rng('s11-vals');
      function vals() { var v = []; for (var d = 0; d < D; d++) v.push(rng()); return v; }
      function colour(col, v) { return K.tint(col, 12 + 80 * v); }
      function token(x, y, col) {
        var tk = K.box(R, x - TW / 2, y, TW, TH, '');
        tk.style.border = '2px solid var(' + col + ')'; tk.style.borderRadius = '9px'; tk.style.background = K.tint(col, 6);
        tk.cells = [];
        for (var c = 0; c < D; c++) { var ce = K.box(tk, PAD - 2, PAD - 2 + c * (CELL + CG), CELL, CELL, ''); ce.style.borderRadius = '3px'; tk.cells.push(ce); }
        tk.paint = function (v) { tk.cells.forEach(function (ce, i) { ce.style.background = colour(col, v[i]); }); };
        return tk;
      }
      // small vector (Q, K or V): 4 cells, vertical or horizontal; v in R, shown through a logistic squash
      function small(x, y, col, horiz) {
        var w = horiz ? SVH : SVW, h = horiz ? SVW : SVH;
        var sv = K.box(R, x, y, w, h, '');
        sv.style.border = '2px solid var(' + col + ')'; sv.style.borderRadius = '6px'; sv.style.background = K.tint(col, 6);
        sv.cells = [];
        for (var c = 0; c < D; c++) {
          var o = SPD - 2 + c * (SC + SG);
          var ce = K.box(sv, horiz ? o : SPD - 2, horiz ? SPD - 2 : o, SC, SC, ''); ce.style.borderRadius = '2px'; sv.cells.push(ce);
        }
        sv.paint = function (v) { sv.cells.forEach(function (ce, i) { ce.style.background = colour(col, 1 / (1 + Math.exp(-1.6 * v[i]))); }); };
        return sv;
      }
      // ---- the zoom frame: the cross-attention slab grows into the frame of the detailed view (created first: behind)
      var ZF = [THX - 62, 4, W - 2 * (THX - 62), 628];
      // ---- block (image lane only) and its slabs
      var block = K.box(R, RX0, BY, RX1 - RX0, BH, '');
      block.style.border = '4px solid var(--c-mod)'; block.style.borderRadius = '20px';
      function slab(y, h, txt) {
        var s = K.box(R, RX0 + 14, y, RX1 - RX0 - 28, h, 'an-cell');
        s.style.borderRadius = '12px'; s.style.background = K.tint('--c-mod', 10); s.style.border = '2px solid ' + K.tint('--c-mod', 45);
        s.style.fontFamily = 'var(--font-body)'; s.style.fontSize = '24px'; s.style.color = 'var(--c-mod)'; s.style.fontWeight = '700';
        s.textContent = txt; return s;
      }
      var sMLP = slab(MLPY, MLPH, 'MLP'), sX = slab(ATY + 30, ATH - 60, 'cross-attention'), sSA = slab(PRY, PRH, 'self-attention');
      sX.style.transitionDuration = ZOOM;
      var sXo = [RX0 + 14, ATY + 30, RX1 - RX0 - 28, ATH - 60];
      var dit = K.label(R, RX0 - 16, BY + 18, '<span class="c-mod an-b">DiT block</span>', 'an-small', 'r');
      var zlab = K.label(R, ZF[0] + ZF[2] - 22, ZF[1] + 30, 'inside <b>cross-attention</b>', 'an-small c-mod', 'r');
      // ---- stream lines (input -> block)
      var ins = [];
      for (var j = 0; j < NI; j++) ins.push(K.path(svg, K.line(ix(j), TY - 4, ix(j), BY + BH + 4), { color: '--c-xt', width: 2.5 }));
      // ---- tokens (same seeded values as before; the second draw per image token keeps the stream of numbers unchanged)
      var tin = [], iin = [], TV = [], IV = [];
      WORDS.forEach(function (w, i) {
        var t = token(tx(i), TY, '--c-cond'); TV.push(vals()); t.paint(TV[i]); t.style.transitionDuration = ZOOM; tin.push(t);
      });
      var words = WORDS.map(function (w, i) { var l = K.label(R, tx(i), LBY, w, 'an-small c-cond', 'c'); l.style.transitionDuration = ZOOM; return l; });
      for (j = 0; j < NI; j++) {
        var a = token(ix(j), TY, '--c-xt'); IV.push(vals()); vals(); a.paint(IV[j]); a.style.transitionDuration = ZOOM; iin.push(a);
      }
      // thumbnails: crops of the noisy cat x_t (t = 0.5), same crops as lecture 1 slide 35
      var thumbs = [];
      for (j = 0; j < NI; j++) {
        var c = K.h('canvas', { class: 'an-abs' }, R); c.width = 32; c.height = 32;
        K.pos(c, ix(j) - THS / 2, LBY - THS / 2, THS, THS); c.style.borderRadius = '7px'; c.style.transitionDuration = ZOOM; thumbs.push(c);
      }
      DL.cat(function (im) {
        var n = im.w * im.h * 3, eps = DL.noise(n, 'cat-eps'), full = document.createElement('canvas');
        full.width = im.w; full.height = im.h;
        DL.paint(full, im, [[0.5, eps], [0.5, im.px]]);
        var ps = im.w / 4;
        PATCH.forEach(function (p, k) { var r = Math.floor(p / 4), q = p % 4; thumbs[k].getContext('2d').drawImage(full, q * ps, r * ps, ps, ps, 0, 0, 32, 32); });
      });
      // ---- time / class chip and its arrows into the three slabs
      var chip = K.box(R, CHX, CHY, 150, 56, 'an-tok an-cell');
      chip.style.borderColor = 'var(--muted)'; chip.style.borderWidth = '3px'; chip.style.fontFamily = 'var(--font-body)'; chip.style.fontSize = '26px';
      chip.innerHTML = '<span class="c-t an-b">t</span>&nbsp;<span class="an-muted">or</span>&nbsp;<b>class</b>';
      var chipLab = K.label(R, CHX + 75, CHY - 26, 'scale, shift', 'an-small an-muted', 'c');
      var mods = [MLPY + MLPH / 2, ATY + ATH / 2, PRY + PRH / 2].map(function (y, k) {
        var p = K.path(svg, K.hcurve(CHX - 4, CHY + 28, RX1 - 16, y, 0.6), { color: '--muted', width: 2.5, arrow: true, arrowSize: 14 });
        p.style.transitionDelay = (k * 0.12) + 's'; return p;
      });
      // ---- cross-attention: curves from each text token into the cross-attention slab (one way)
      var XY = ATY + ATH / 2, xs = [], dots = [];
      WORDS.forEach(function (w, i) {
        var y2 = XY - 24 + i * 8;
        var d = 'M' + tx(i) + ',' + (TY - 8) + ' C' + tx(i) + ',' + (y2 + 10) + ' ' + (RX0 - 160) + ',' + y2 + ' ' + (RX0 + 10) + ',' + y2;
        var p = K.path(svg, d, { color: '--c-cond', width: 2.5, arrow: true, arrowSize: 14 });
        p._op = 0.75; p.style.transitionDuration = '1s'; p.style.transitionDelay = (i * 0.06) + 's';
        xs.push(p);
        dots.push(K.s('circle', { r: 7, style: 'fill:var(--c-cond);stroke:var(--surface);stroke-width:2;transition:none;opacity:0' }, svg));
      });

      /* ================= the numbers (illustrative vectors, exact arithmetic) ================= */
      function wmat(seed, a) { var g = K.rng(seed), M = []; for (var p = 0; p < D; p++) { M.push([]); for (var q = 0; q < D; q++) M[p].push((g() * 2 - 1) * a); } return M; }
      function proj(x, M) { var o = []; for (var q = 0; q < D; q++) { var s = 0; for (var p = 0; p < D; p++) s += (2 * x[p] - 1) * M[p][q]; o.push(s); } return o; }
      var WQ = wmat('q1376', 2.2), WK = wmat('k1376', 2.2), WV = wmat('v1376', 0.4);
      var Q = IV.map(function (x) { return proj(x, WQ); });
      var KK = TV.map(function (x) { return proj(x, WK); });
      var VV = TV.map(function (x) { return proj(x, WV); });
      var A = Q.map(function (q) {
        return K.softmax(KK.map(function (k) { var s = 0; for (var d = 0; d < D; d++) s += q[d] * k[d]; return s / Math.sqrt(D); }));
      });
      var OUT = A.map(function (row) { var o = []; for (var d = 0; d < D; d++) { var s = 0; row.forEach(function (w, k) { s += w * VV[k][d]; }); o.push(s); } return o; });
      var IVN = IV.map(function (x, j) { return x.map(function (v, d) { return K.clamp(v + OUT[j][d], 0, 1); }); });
      st.root._s11 = { Q: Q, K: KK, V: VV, A: A, OUT: OUT };   // for inspection

      /* ================= zoomed view (steps 3-6) ================= */
      var lay = st.layer();
      // image side: token -> W_Q -> Q
      var wq = [], qv = [], qlines = [];
      for (j = 0; j < NI; j++) {
        qlines.push(K.path(lay, K.line(IMX + TH / 2 + 2, ry(j), WQX - 2, ry(j)), { color: '--c-xt', width: 2.5 }));
        qlines.push(K.path(lay, K.line(WQX + 34, ry(j), QX - 2, ry(j)), { color: '--c-xt', width: 2.5, arrow: true, arrowSize: 10 }));
        var b = K.box(R, WQX, ry(j) - 15, 32, 30, ''); b.style.borderRadius = '7px';
        b.style.background = K.tint('--c-mod', 18); b.style.border = '2px solid var(--c-mod)'; wq.push(b);
        var q = small(QX, ry(j) - SVW / 2, '--c-xt', true); q.paint(Q[j]); q.style.transitionDuration = '.8s'; qv.push(q);
      }
      // text side: token -> W_K, W_V -> K, V
      var wkv = [], kv = [], vv = [], klines = [];
      for (var k = 0; k < NT; k++) {
        klines.push(K.path(lay, K.line(cx(k), TT + TH + 2, cx(k), PBY - 2), { color: '--c-cond', width: 2.5 }));
        klines.push(K.path(lay, 'M' + (cx(k) - 6) + ',' + (PBY + PBH + 2) + ' L' + (cx(k) - SVW / 2 - 2) + ',' + (KVY - 3), { color: '--c-cond', width: 2.5 }));
        klines.push(K.path(lay, 'M' + (cx(k) + 6) + ',' + (PBY + PBH + 2) + ' L' + (cx(k) + SVW / 2 + 2) + ',' + (KVY - 3), { color: '--c-cond', width: 2.5 }));
        var bb = K.box(R, cx(k) - PBW / 2, PBY, PBW, PBH, ''); bb.style.borderRadius = '7px';
        bb.style.background = K.tint('--c-mod', 18); bb.style.border = '2px solid var(--c-mod)'; wkv.push(bb);
        var kk = small(cx(k) - SVW - 2, KVY, '--c-cond', false); kk.paint(KK[k]); kk.style.transitionDuration = '.8s'; kv.push(kk);
        var v2 = small(cx(k) + 2, KVY, '--c-cond', false); v2.paint(VV[k]); v2.style.transitionDuration = '.8s'; vv.push(v2);
      }
      function lab(x, y, html, cls, anchor, size) { var l = K.label(R, x, y, html, cls, anchor); if (size) l.inner.style.fontSize = size + 'px'; return l; }
      var Lq = [
        lab(IMX - 22, MY - 16, '<span class="c-xt an-b">image tokens</span>', '', 'c', 22),
        lab(WQX + 16, MY - 16, '<span class="c-mod an-b">W<sub>Q</sub></span>', '', 'c', 22),
        lab(QX + SVH / 2, MY - 16, '<span class="c-xt an-b">Q</span>', '', 'c', 24)
      ];
      var Lk = [
        lab(MX - 22, PBY + PBH / 2, '<span class="c-mod an-b">W<sub>K</sub>, W<sub>V</sub></span>', '', 'r', 22),
        lab(MX - 22, KVY + SVH / 2, '<span class="c-cond an-b">K</span> <span class="an-muted">left</span>, <span class="c-cond an-b">V</span> <span class="an-muted">right</span>', '', 'r', 21)
      ];
      var Ltt = lab(MX - 22, TT + TH / 2 - 14, '<span class="c-cond an-b">text tokens</span>', '', 'r', 22);
      var never = lab(MX - 22, TT + TH / 2 + 16, 'never updated', 'an-muted an-b', 'r', 22);
      // the matrix (rows = image queries, columns = text keys), drawn like window.AttnMatrix
      var mat = K.box(R, MX, MY, MW, MH, '');
      mat.style.borderRadius = '8px'; mat.style.border = '2px solid var(--line)'; mat.style.background = 'var(--surface)';
      mat.style.transitionDuration = '.6s';
      var cells = [];
      for (j = 0; j < NI; j++) for (k = 0; k < NT; k++) {
        var ce = K.box(mat, k * C + INS - 2, j * C + INS - 2, C - 2 * INS, C - 2 * INS, 'an-cell');
        ce.style.borderRadius = '7px'; ce.style.background = 'var(--surface-2)'; ce.style.transitionDuration = '.45s';
        ce._w = A[j][k]; ce._j = j; ce._k = k; cells.push(ce);
      }
      var rowFrame = K.box(R, MX - 5, MY + HI * C - 5, MW + 10, C + 10, '');
      rowFrame.style.borderRadius = '12px'; rowFrame.style.border = '4px solid var(--fg)';
      var nums = A[HI].map(function (w, k) {
        var l = lab(cx(k), ry(HI), String(w.toFixed(2)).replace(/^0/, ''), 'an-mono an-b', 'c', 20);
        l.inner.style.color = w > 0.45 ? 'var(--surface)' : 'var(--fg)'; return l;
      });
      function tex(s) {
        try { return window.katex.renderToString(s, { macros: window.DeckMacros || {}, trust: true, strict: false, throwOnError: false }); }
        catch (e) { return s; }
      }
      var RX = MX + MW + 34;
      var form = lab(RX, MY + 20, tex('\\mathrm{softmax}\\!\\left(\\XT{Q}\\,\\C{K}^{\\top} / \\sqrt{d}\\right)'), '', 'l', 28);
      var sumL = lab(RX, MY + 70, 'each row sums to 1', 'an-muted', 'l', 22);
      var noteA = lab(RX, ry(HI) + 64, 'this patch looks mostly at <b class="c-cond">“cat”</b>', '', 'l', 24);
      var noteB = lab(RX, ry(HI) + 64, 'its update: row × <b class="c-cond">V</b>, added to the patch', '', 'l', 24);
      var outF = lab(RX, ry(HI) + 108, tex('\\XT{x}_i \\leftarrow \\XT{x}_i + \\textstyle\\sum_k a_{ik}\\,\\C{V}_k'), '', 'l', 26);
      // pulse dots (step 6): from the values, down to the highlighted row, then along it to the image token
      var play = st.layer(), pd = [];
      for (k = 0; k < NT; k++) pd.push(K.s('circle', { r: 4 + 14 * Math.sqrt(A[HI][k]), style: 'fill:var(--c-cond);stroke:var(--surface);stroke-width:2;transition:none;opacity:0' }, play));
      var ring = K.box(R, IMX - TH / 2 - 8, ry(HI) - TW / 2 - 8, TH + 16, TW + 16, '');
      ring.style.borderRadius = '14px'; ring.style.border = '4px solid var(--c-xt)'; ring.style.opacity = 0;

      function setZoom(on, delayed) {
        // image tokens: rotate into a column on the left (one row of the matrix each); text tokens: up, one per column
        iin.forEach(function (t, j) {
          t.style.transitionDelay = '0s';
          t.style.transform = on ? 'translate(' + (IMX - ix(j)) + 'px,' + (ry(j) - TY - TH / 2) + 'px) rotate(-90deg)' : 'none';
        });
        thumbs.forEach(function (t, j) {
          t.style.transform = on ? 'translate(' + (THX - ix(j)) + 'px,' + (ry(j) - LBY) + 'px) scale(0.8)' : 'none';
          t.style.outline = on && delayed === 'hi' && j === HI ? '4px solid var(--fg)' : 'none';
        });
        tin.forEach(function (t, k) { t.style.transform = on ? 'translate(' + (cx(k) - tx(k)) + 'px,' + (TT - TY) + 'px)' : 'none'; });
        words.forEach(function (l, k) {
          l.style.transform = on ? 'translate(' + (cx(k) - tx(k)) + 'px,' + ((k % 2 ? 14 : 39) - LBY) + 'px)' : 'none';
          l.inner.style.fontWeight = on && delayed === 'hi' && k === CAT ? '800' : '';
        });
        var g = on ? ZF : sXo;
        K.pos(sX, g[0], g[1], g[2], g[3]);
        sX.style.background = on ? 'transparent' : K.tint('--c-mod', 10);
        sX.style.color = on ? 'transparent' : 'var(--c-mod)';
        sX.style.borderRadius = on ? '22px' : '12px';
      }
      var anim = null, cur = -1, timers = [];
      function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          timers.forEach(clearTimeout); timers = [];
          dots.forEach(function (c) { c.style.opacity = 0; });
          pd.forEach(function (c) { c.style.opacity = 0; });
          var from = cur; cur = s;
          var z = s >= 3, fwd = s === from + 1;
          // ---- the DiT picture (steps 0-2)
          K.vis(block, !z); K.vis(sMLP, !z); K.vis(sSA, !z); K.vis(dit, !z);
          K.vis(chip, s >= 1 && !z); K.vis(chipLab, s >= 1 && !z); mods.forEach(function (p) { K.draw(p, s >= 1 && !z); });
          K.vis(sX, s >= 2); xs.forEach(function (p) { K.draw(p, s === 2); });
          tin.forEach(function (t) { K.vis(t, s >= 2); }); words.forEach(function (l) { K.vis(l, s >= 2); });
          ins.forEach(function (p) { K.draw(p, !z); });
          setZoom(z, s >= 5 ? 'hi' : '');
          K.vis(zlab, z);
          // ---- step 3: queries (they emerge from W_Q once the zoom has settled)
          var dq = s === 3 && from === 2 ? 1.1 : 0;
          wq.forEach(function (b, j) { b.style.transitionDelay = (dq ? dq - 0.2 + 0.04 * j : 0) + 's'; K.vis(b, z); });
          qlines.forEach(function (p, i) { p.style.transitionDelay = (dq ? dq + (i % 2 ? 0.3 : 0) : 0) + 's'; K.draw(p, z); });
          qv.forEach(function (q, j) {
            q.style.transitionDelay = (dq ? dq + 0.3 + 0.05 * j : 0) + 's';
            q.style.opacity = z ? 1 : 0; q.style.transform = z ? 'none' : 'translateX(' + (WQX - QX) + 'px) scale(0.3)';
          });
          Lq.forEach(function (l) { l.style.transitionDelay = dq ? dq + 's' : '0s'; K.vis(l, z); });
          Ltt.style.transitionDelay = zlab.style.transitionDelay = (dq ? 0.8 : 0) + 's'; K.vis(Ltt, z);
          // ---- step 4: keys and values
          var kOn = s >= 4, dk = s === 4 && fwd ? 0.1 : 0;
          wkv.forEach(function (b) { b.style.transitionDelay = dk + 's'; K.vis(b, kOn); });
          klines.forEach(function (p, i) { p.style.transitionDelay = (dk ? dk + (i % 3 ? 0.4 : 0) : 0) + 's'; K.draw(p, kOn); });
          kv.concat(vv).forEach(function (v, i) {
            var k = i % NT;
            v.style.transitionDelay = (dk ? 0.6 + 0.05 * k : 0) + 's';
            v.style.opacity = kOn ? 1 : 0; v.style.transform = kOn ? 'none' : 'translateY(' + (PBY - KVY) + 'px) scale(0.3)';
          });
          Lk.forEach(function (l) { l.style.transitionDelay = (dk ? 0.6 : 0) + 's'; K.vis(l, kOn); });
          // ---- step 5: the matrix fills row by row
          var mOn = s >= 5, fill = s === 5 && from === 4;
          K.vis(mat, mOn);
          cells.forEach(function (ce) {
            ce.style.transitionDelay = fill ? (300 + ce._j * 190 + ce._k * 22) + 'ms' : '0ms';
            ce.style.background = mOn ? K.tint('--c-cond', 10 + 85 * ce._w) : 'var(--surface-2)';
          });
          var dn = fill ? 1.9 : 0;
          rowFrame.style.transitionDelay = dn + 's'; K.vis(rowFrame, mOn);
          nums.forEach(function (l) { l.style.transitionDelay = dn + 's'; K.vis(l, mOn); });
          form.style.transitionDelay = (fill ? 0.2 : 0) + 's'; K.vis(form, mOn);
          sumL.style.transitionDelay = dn + 's'; K.vis(sumL, mOn);
          noteA.style.transitionDelay = dn + 's'; K.vis(noteA, s === 5);
          // ---- step 6: the output; the image tokens change, the text tokens do not
          var oOn = s >= 6, pulse = s === 6 && from === 5;
          K.vis(noteB, oOn); K.vis(outF, oOn); K.vis(never, oOn);
          noteB.style.transitionDelay = outF.style.transitionDelay = (pulse ? 0.3 : 0) + 's';
          never.style.transitionDelay = (pulse ? 2.2 : 0) + 's';
          iin.forEach(function (t, j) {
            t.cells.forEach(function (ce) { ce.style.transitionDelay = (pulse ? 1.5 + 0.06 * j : 0) + 's'; ce.style.transitionDuration = '.7s'; });
            t.paint(oOn ? IVN[j] : IV[j]);
          });
          ring.style.transition = 'none'; ring.style.opacity = 0;
          if (pulse && !K.reduced()) {
            var yv = KVY + SVH / 2, yr = ry(HI), xe = IMX + TH / 2 + 10;
            anim = DL.tween(1900, function (p) {
              pd.forEach(function (c, k) {
                var x0 = cx(k) + SVW / 2 + 2, q1 = K.clamp((p - 0.03 * k) / 0.4, 0, 1), q2 = K.clamp((p - 0.45) / 0.4, 0, 1), x, y;
                if (q2 <= 0) { x = x0; y = yv + DL.ease(q1) * (yr - yv); }
                else { x = cx(k) + (xe - cx(k)) * DL.ease(q2); y = yr; }
                c.setAttribute('cx', x); c.setAttribute('cy', y);
                c.style.opacity = q1 > 0 && q2 < 1 ? 0.9 : 0;
              });
              ring.style.opacity = p > 0.82 ? Math.sin((p - 0.82) / 0.18 * Math.PI) : 0;
            }, function () { pd.forEach(function (c) { c.style.opacity = 0; }); ring.style.opacity = 0; });
          }
          // ---- step 2 (unchanged): dots run along the cross-attention curves
          if (s === 2 && from === 1) {
            anim = DL.tween(2400, function (p) {
              xs.forEach(function (path, k) {
                var q = K.clamp((p - 0.35 - 0.04 * k) / 0.45, 0, 1), L = path.getTotalLength(), pt = path.getPointAtLength(DL.ease(q) * L);
                dots[k].setAttribute('cx', pt.x); dots[k].setAttribute('cy', pt.y);
                dots[k].style.opacity = q > 0 && q < 1 ? 1 : 0;
              });
              sX.style.boxShadow = p > 0.75 && p < 0.97 ? '0 0 0 7px ' + K.tint('--c-cond', 25) : 'none';
            }, function () { sX.style.boxShadow = 'none'; dots.forEach(function (c) { c.style.opacity = 0; }); });
          } else sX.style.boxShadow = 'none';
        },
        destroy: function () { if (anim) anim.stop(); timers.forEach(clearTimeout); }
      };
    }
  });
})();
