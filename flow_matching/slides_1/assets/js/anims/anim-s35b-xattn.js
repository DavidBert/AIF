/* anim-s35b-xattn: a zoom into the cross-attention of slide 35 (joint attention is the next slide, anim-s35c-mmdit.js).
 * Same prompt and tokens as anim-s35-text.js: word pieces of "a tabby cat on a sofa" (magenta text tokens) and
 * image tokens that are real crops of the noisy cat x_t (t = 0.5, exact pixel arithmetic, same 7 crops).
 * Ported from lecture 2 (anim-s11-dit.js, steps 3-6; matrix look of window.AttnMatrix, slide 14).
 * Token values are illustrative (seeded) 4-d vectors; everything after that is computed here, exactly:
 *   Q = x W_Q (image), K = c W_K, V = c W_V (text), A = row-softmax(Q K^T / sqrt(d)), x <- x + A V.
 * Steps: 0 the stage · 1 image tokens -> W_Q -> queries · 2 text tokens -> W_K, W_V -> keys, values
 *        · 3 the matrix fills row by row (framed row: the eye patch looks at "cat") · 4 row x V added to the patch */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 680;
  var WORDS = ['a', 'tabby', 'cat', 'on', 'a', 'sofa'];
  var NT = WORDS.length, NI = 7, D = 4, HI = 1, CAT = 2;
  var PATCH = [4, 5, 6, 7, 8, 9, 10];        // same crops as slide 35 (4 x 4 grid, raster order)
  var SEED = '1720';                          // chosen so that the eye patch (HI) attends mostly to "cat"
  /* ---- geometry ---- */
  var CW = 70, CH = 42, INS = 3;             // matrix pitch (column, row), cell inset
  var MX = 330, MY = 326;                     // top-left of the image-reads-text block
  function cx(k) { return MX + CW / 2 + k * CW; }          // text column k
  function ry(j) { return MY + CH / 2 + j * CH; }          // image row j
  // left column: thumbnail, token vector, W_Q, Q
  var THX = 48, THS = 36, TVX = 94, CC = 16, CG = 3, TP = 5, TVW = D * CC + (D - 1) * CG + 2 * TP, TVH = CC + 2 * TP;
  var WQX = 200, WBW = 36, WBH = 28, QX = 254;
  var SC = 11, SG = 2, SP = 4, SVW = D * SC + (D - 1) * SG + 2 * SP, SVH = SC + 2 * SP;   // small Q, K, V (horizontal)
  // top: V row, W_V, text chips, W_K, K row
  var VY = 22, WVY = 70, CHIPY = 112, CHIPH = 46, CHIPW = 66, WKY = 182, KY = 232;
  var LBX = MX - 16;                          // right edge of the row labels on the left

  K.register('s35b-xattn', {
    steps: 5,
    size: [W, H],
    captions: [
      'Inside cross-attention: <span class="c-xt">image tokens</span> on the left, <span class="c-cond">text tokens</span> on top',
      '<b>Queries</b> come from the <span class="c-xt">image tokens</span>: what am I looking for?',
      '<b>Keys and values</b> come from the <span class="c-cond">text tokens</span>',
      'Every query meets every key: <b>one softmax per row</b>',
      '<span class="c-xt">Image tokens</span> are updated; <span class="c-cond">text tokens</span> are not'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      /* ================= the numbers (illustrative vectors, exact arithmetic) ================= */
      var rng = K.rng('s35b-' + SEED);
      function vals() { var v = []; for (var d = 0; d < D; d++) v.push(rng()); return v; }
      var TV = [], IV = [], k, j;
      for (k = 0; k < NT; k++) TV.push(vals());
      for (j = 0; j < NI; j++) IV.push(vals());
      function wmat(seed, a) { var g = K.rng(seed), M = []; for (var p = 0; p < D; p++) { M.push([]); for (var q = 0; q < D; q++) M[p].push((g() * 2 - 1) * a); } return M; }
      function proj(x, M) { var o = []; for (var q = 0; q < D; q++) { var s = 0; for (var p = 0; p < D; p++) s += (2 * x[p] - 1) * M[p][q]; o.push(s); } return o; }
      function dot(a, b) { var s = 0; for (var d = 0; d < D; d++) s += a[d] * b[d]; return s; }
      var WQ = wmat('q' + SEED, 2.2), WK = wmat('k' + SEED, 2.2), WV = wmat('v' + SEED, 0.5);
      var Q = IV.map(function (x) { return proj(x, WQ); });
      var KK = TV.map(function (x) { return proj(x, WK); });
      var VV = TV.map(function (x) { return proj(x, WV); });
      var A = Q.map(function (q) { return K.softmax(KK.map(function (kk) { return dot(q, kk) / Math.sqrt(D); })); });
      var OUT = A.map(function (row) { var o = []; for (var d = 0; d < D; d++) { var s = 0; row.forEach(function (w, i) { s += w * VV[i][d]; }); o.push(s); } return o; });
      var IVN = IV.map(function (x, i) { return x.map(function (v, d) { return K.clamp(v + OUT[i][d], 0, 1); }); });
      R._s35b = { Q: Q, K: KK, V: VV, A: A, OUT: OUT };   // for inspection

      /* ================= helpers ================= */
      function tint(col, v) { return K.tint(col, 12 + 80 * v); }
      function shade(col, w) { return K.tint(col, 8 + 88 * Math.pow(w, 0.7)); }   // cell shade: monotone in the weight
      function squash(v) { return 1 / (1 + Math.exp(-1.6 * v)); }
      function lab(x, y, html, cls, anchor, size) { var l = K.label(R, x, y, html, cls || '', anchor); if (size) l.inner.style.fontSize = size + 'px'; return l; }
      function tex(s) {
        try { return window.katex.renderToString(s, { macros: window.DeckMacros || {}, trust: true, strict: false, throwOnError: false }); }
        catch (e) { return s; }
      }
      // horizontal vector of D cells; filled = V style (solid tinted background), else outlined (K, Q, tokens)
      function hvec(x, y, col, cell, gap, pad, filled) {
        var w = D * cell + (D - 1) * gap + 2 * pad, h = cell + 2 * pad;
        var b = K.box(R, x, y, w, h, '');
        b.style.borderRadius = '7px'; b.style.border = '2px solid var(' + col + ')';
        b.style.background = filled ? K.tint(col, 45) : 'var(--surface)';
        b.cells = [];
        for (var c = 0; c < D; c++) { var ce = K.box(b, pad - 2 + c * (cell + gap), pad - 2, cell, cell, ''); ce.style.borderRadius = '3px'; b.cells.push(ce); }
        b.paint = function (v, raw) { b.cells.forEach(function (ce, i) { ce.style.background = tint(col, raw ? squash(v[i]) : v[i]); }); };
        return b;
      }
      function wbox(x, y, w, h) {
        var b = K.box(R, x, y, w, h, ''); b.style.borderRadius = '7px';
        b.style.background = K.tint('--c-mod', 18); b.style.border = '2px solid var(--c-mod)'; return b;
      }
      function chip(x, y, w, h, word, fs) {
        var b = K.box(R, x, y, w, h, 'an-tok');
        b.style.borderColor = 'var(--c-cond)'; b.style.borderWidth = '3px'; b.style.background = K.tint('--c-cond', 14); b.style.borderRadius = '12px';
        b.style.fontFamily = 'var(--font-body)'; b.style.fontSize = fs + 'px'; b.style.padding = '0'; b.style.color = 'var(--c-cond)';
        b.textContent = word; return b;
      }

      /* ================= frame ================= */
      var frame = K.box(R, 14, 2, W - 28, 626, '');
      frame.style.border = '2px solid ' + K.tint('--c-mod', 45); frame.style.borderRadius = '22px';
      var fLab1 = lab(W - 36, 30, 'inside <b>cross-attention</b>', 'an-small c-mod', 'r');

      /* ================= matrix: the image-reads-text block ================= */
      var qIT = K.box(R, MX, MY, NT * CW, NI * CH, '');
      qIT.style.borderRadius = '8px'; qIT.style.border = '2px solid var(--line)'; qIT.style.background = 'var(--surface)';
      var cIT = [];
      for (j = 0; j < NI; j++) for (k = 0; k < NT; k++) {
        var ce0 = K.box(qIT, k * CW + INS - 2, j * CH + INS - 2, CW - 2 * INS, CH - 2 * INS, '');
        ce0.style.borderRadius = '7px'; ce0.style.background = 'var(--surface-2)'; ce0._r = j; ce0._c = k; cIT.push(ce0);
      }

      /* ================= image tokens (left column): crop, token vector, W_Q, Q ================= */
      var thumbs = [], itok = [], wq = [], qv = [], qlines = [];
      for (j = 0; j < NI; j++) {
        var c = K.h('canvas', { class: 'an-abs' }, R); c.width = 32; c.height = 32;
        K.pos(c, THX, ry(j) - THS / 2, THS, THS); c.style.borderRadius = '7px'; c.style.border = '2px solid var(--c-xt)';
        c.style.transition = 'transform .9s cubic-bezier(.45,.05,.25,1), opacity .55s';
        thumbs.push(c);
        var t = hvec(TVX, ry(j) - TVH / 2, '--c-xt', CC, CG, TP, false); t.paint(IV[j]); itok.push(t);
        qlines.push(K.path(svg, K.line(TVX + TVW + 2, ry(j), WQX - 2, ry(j)), { color: '--c-xt', width: 2.5 }));
        qlines.push(K.path(svg, K.line(WQX + WBW + 2, ry(j), QX - 3, ry(j)), { color: '--c-xt', width: 2.5, arrow: true, arrowSize: 10 }));
        wq.push(wbox(WQX, ry(j) - WBH / 2, WBW, WBH));
        var q = hvec(QX, ry(j) - SVH / 2, '--c-xt', SC, SG, SP, false); q.paint(Q[j], true); q.style.transitionDuration = '.8s'; qv.push(q);
      }
      DL.cat(function (im) {
        var n = im.w * im.h * 3, eps = DL.noise(n, 'cat-eps'), full = document.createElement('canvas');
        full.width = im.w; full.height = im.h;
        DL.paint(full, im, [[0.5, eps], [0.5, im.px]]);
        var ps = im.w / 4;
        PATCH.forEach(function (p, i) {
          var r = Math.floor(p / 4), qq = p % 4;
          thumbs[i].getContext('2d').drawImage(full, qq * ps, r * ps, ps, ps, 0, 0, 32, 32);
        });
      });
      var hiRing = K.box(R, THX - 7, ry(HI) - THS / 2 - 7, TVX + TVW - THX + 14, THS + 14, '');
      hiRing.style.borderRadius = '12px'; hiRing.style.border = '3px solid var(--c-xt)';
      var flash = K.box(R, TVX - 8, ry(HI) - TVH / 2 - 8, TVW + 16, TVH + 16, '');
      flash.style.borderRadius = '12px'; flash.style.border = '4px solid var(--c-xt)'; flash.style.opacity = 0; flash.style.transition = 'none';

      /* ================= text tokens (top): chip, W_K -> K below, W_V -> V above ================= */
      var chips = [], wk = [], wv = [], kv = [], vv = [], klines = [], vlines = [];
      for (k = 0; k < NT; k++) {
        var ch = chip(cx(k) - CHIPW / 2, CHIPY, CHIPW, CHIPH, WORDS[k], 22);
        ch.style.transitionDuration = '.9s'; chips.push(ch);
        klines.push(K.path(svg, K.line(cx(k), CHIPY + CHIPH + 2, cx(k), WKY - 2), { color: '--c-cond', width: 2.5 }));
        klines.push(K.path(svg, K.line(cx(k), WKY + WBH + 2, cx(k), KY - 3), { color: '--c-cond', width: 2.5, arrow: true, arrowSize: 10 }));
        vlines.push(K.path(svg, K.line(cx(k), CHIPY - 2, cx(k), WVY + WBH + 2), { color: '--c-cond', width: 2.5 }));
        vlines.push(K.path(svg, K.line(cx(k), WVY - 2, cx(k), VY + SVH + 3), { color: '--c-cond', width: 2.5, arrow: true, arrowSize: 10 }));
        wk.push(wbox(cx(k) - WBW / 2, WKY, WBW, WBH));
        wv.push(wbox(cx(k) - WBW / 2, WVY, WBW, WBH));
        var kk = hvec(cx(k) - SVW / 2, KY, '--c-cond', SC, SG, SP, false); kk.paint(KK[k], true); kk.style.transitionDuration = '.8s'; kv.push(kk);
        var v2 = hvec(cx(k) - SVW / 2, VY, '--c-cond', SC, SG, SP, true); v2.paint(VV[k], true); v2.style.transitionDuration = '.8s'; vv.push(v2);
      }
      /* ================= labels ================= */
      var Lchip = lab(LBX, CHIPY + CHIPH / 2, '<span class="c-cond an-b">text tokens</span>', '', 'r', 22);
      var Limg = lab(THX + (TVX + TVW - THX) / 2, MY - 22, '<span class="c-xt an-b">image tokens</span>', '', 'c', 22);
      var LWQ = lab(WQX + WBW / 2, MY - 22, '<span class="c-mod an-b">W<sub>Q</sub></span>', '', 'c', 22);
      var LQ = lab(QX + SVW / 2, MY - 22, '<span class="c-xt an-b">Q</span> <span class="an-muted">queries</span>', '', 'c', 22);
      var LWK = lab(LBX, WKY + WBH / 2, '<span class="c-mod an-b">W<sub>K</sub></span>', '', 'r', 22);
      var LK = lab(LBX, KY + SVH / 2, '<span class="c-cond an-b">K</span> <span class="an-muted">keys</span>', '', 'r', 22);
      var LWV = lab(LBX, WVY + WBH / 2, '<span class="c-mod an-b">W<sub>V</sub></span>', '', 'r', 22);
      var LV = lab(LBX, VY + SVH / 2, '<span class="c-cond an-b">V</span> <span class="an-muted">values</span>', '', 'r', 22);
      var never = lab(MX + NT * CW + 22, CHIPY + CHIPH / 2, 'not updated', 'an-muted an-b', 'l', 22);
      var RX = MX + NT * CW + 34;
      var form = lab(RX, MY + 24, tex('\\mathrm{softmax}\\!\\left(\\XT{Q}\\,\\C{K}^{\\top} / \\sqrt{d}\\right)'), '', 'l', 30);
      var sumL = lab(RX, MY + 72, 'one row per image token, each sums to 1', 'an-muted', 'l', 22);
      var noteA = lab(RX, ry(HI) + 70, 'the eye patch looks mostly at <b class="c-cond">“cat”</b>', '', 'l', 26);
      var noteB = lab(RX, ry(HI) + 70, 'its update: row × <b class="c-cond">V</b>, added to the patch', '', 'l', 26);
      var outF = lab(RX, ry(HI) + 120, tex('\\XT{x}_i \\leftarrow \\XT{x}_i + \\textstyle\\sum_k a_{ik}\\,\\C{V}_k'), '', 'l', 28);
      // the framed row and its numbers
      var rowFrame = K.box(R, MX - 6, MY + HI * CH - 4, NT * CW + 12, CH + 8, '');
      rowFrame.style.borderRadius = '11px'; rowFrame.style.border = '4px solid var(--fg)';
      var nums = A[HI].map(function (w, i) {
        var l = lab(cx(i), ry(HI), w.toFixed(2).replace(/^0/, ''), 'an-mono an-b', 'c', 22);
        l.inner.style.color = w > 0.45 ? 'var(--surface)' : 'var(--fg)'; return l;
      });
      // pulse dots (step 4): values -> down the columns to the framed row -> along the row to the image token
      var play = st.layer(), pd = [];
      for (k = 0; k < NT; k++) pd.push(K.s('circle', { r: 4 + 14 * Math.sqrt(A[HI][k]), style: 'fill:var(--c-cond);stroke:var(--surface);stroke-width:2;transition:none;opacity:0' }, play));

      var anim = null, cur = -1, timer = null;
      // after a staged animation, drop every transition delay so later changes (theme, jumps) apply at once
      function clearDelays() { R.querySelectorAll('*').forEach(function (e) { if (e.style && e.style.transitionDelay) e.style.transitionDelay = '0s'; }); }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          if (timer) { clearTimeout(timer); timer = null; }
          pd.forEach(function (c) { c.style.opacity = 0; });
          flash.style.opacity = 0;
          var from = cur; cur = s;
          var fwd = s === from + 1;
          K.vis(hiRing, s >= 3 && s <= 4);
          // ---- step 1: queries
          var q1 = s >= 1, d1 = s === 1 && fwd ? 0.1 : 0;
          wq.forEach(function (b, i) { b.style.transitionDelay = (d1 ? d1 + 0.04 * i : 0) + 's'; K.vis(b, q1); });
          qlines.forEach(function (p, i) { p.style.transitionDelay = (d1 ? d1 + (i % 2 ? 0.45 : 0) : 0) + 's'; K.draw(p, q1); });
          qv.forEach(function (q, i) {
            q.style.transitionDelay = (d1 ? 0.75 + 0.06 * i : 0) + 's';
            q.style.opacity = q1 ? 1 : 0; q.style.transform = q1 ? 'none' : 'translateX(' + (WQX - QX) + 'px) scale(0.3)';
          });
          [LWQ, LQ].forEach(function (l) { l.style.transitionDelay = (d1 ? 0.5 : 0) + 's'; K.vis(l, q1); });
          // ---- step 2: keys and values
          var k1 = s >= 2, d2 = s === 2 && fwd ? 0.1 : 0;
          wk.concat(wv).forEach(function (b) { b.style.transitionDelay = d2 + 's'; K.vis(b, k1); });
          klines.concat(vlines).forEach(function (p, i) { p.style.transitionDelay = (d2 ? d2 + (i % 2 ? 0.45 : 0) : 0) + 's'; K.draw(p, k1); });
          kv.forEach(function (v, i) {
            v.style.transitionDelay = (d2 ? 0.75 + 0.06 * i : 0) + 's';
            v.style.opacity = k1 ? 1 : 0; v.style.transform = k1 ? 'none' : 'translateY(' + (WKY - KY) + 'px) scale(0.3)';
          });
          vv.forEach(function (v, i) {
            v.style.transitionDelay = (d2 ? 0.75 + 0.06 * i : 0) + 's';
            v.style.opacity = k1 ? 1 : 0; v.style.transform = k1 ? 'none' : 'translateY(' + (WVY - VY) + 'px) scale(0.3)';
          });
          [LWK, LK, LWV, LV].forEach(function (l) { l.style.transitionDelay = (d2 ? 0.5 : 0) + 's'; K.vis(l, k1); });
          // ---- step 3: the matrix fills row by row (image-reads-text block)
          var m1 = s >= 3, fill = s === 3 && fwd;
          cIT.forEach(function (ce) {
            ce.style.transitionDelay = fill ? (250 + ce._r * 200 + ce._c * 25) + 'ms' : '0ms';
            ce.style.transitionDuration = '.45s';
            ce.style.background = m1 ? shade('--c-cond', A[ce._r][ce._c]) : 'var(--surface-2)';
          });
          var dn = fill ? 1.9 : 0;
          rowFrame.style.transitionDelay = dn + 's'; K.vis(rowFrame, m1);
          nums.forEach(function (l) { l.style.transitionDelay = dn + 's'; K.vis(l, m1); });
          form.style.transitionDelay = (fill ? 0.2 : 0) + 's'; K.vis(form, m1);
          sumL.style.transitionDelay = dn + 's'; K.vis(sumL, m1);
          noteA.style.transitionDelay = dn + 's'; K.vis(noteA, s === 3);
          // ---- step 4: row x V added to the image tokens; text tokens unchanged
          var o1 = s === 4, pulse = o1 && fwd;
          noteB.style.transitionDelay = outF.style.transitionDelay = (pulse ? 0.3 : 0) + 's';
          K.vis(noteB, o1); K.vis(outF, o1);
          never.style.transitionDelay = (pulse ? 2.2 : 0) + 's'; K.vis(never, o1);
          itok.forEach(function (t, i) {
            t.cells.forEach(function (ce) { ce.style.transitionDelay = (pulse ? 1.5 + 0.06 * i : 0) + 's'; ce.style.transitionDuration = '.7s'; });
            t.paint(o1 ? IVN[i] : IV[i]);
          });
          if (pulse && !K.reduced()) {
            var yv = VY + SVH / 2, yr = ry(HI), xe = TVX + TVW + 6;
            anim = DL.tween(2000, function (p) {
              pd.forEach(function (c, i) {
                var a1 = K.clamp((p - 0.03 * i) / 0.42, 0, 1), a2 = K.clamp((p - 0.47) / 0.4, 0, 1), x, y;
                if (a2 <= 0) { x = cx(i); y = yv + DL.ease(a1) * (yr - yv); }
                else { x = cx(i) + (xe - cx(i)) * DL.ease(a2); y = yr; }
                c.setAttribute('cx', x); c.setAttribute('cy', y);
                c.style.opacity = a1 > 0 && a2 < 1 ? 0.9 : 0;
              });
              flash.style.opacity = p > 0.82 ? Math.sin((p - 0.82) / 0.18 * Math.PI) : 0;
            }, function () { pd.forEach(function (c) { c.style.opacity = 0; }); flash.style.opacity = 0; });
          }
          if (fwd) timer = setTimeout(clearDelays, 3200);
        },
        destroy: function () { if (anim) anim.stop(); if (timer) clearTimeout(timer); }
      };
    }
  });
})();
