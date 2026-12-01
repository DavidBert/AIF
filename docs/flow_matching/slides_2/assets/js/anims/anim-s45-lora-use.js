/* anim-s45-lora-use: scale it, stack it, merge it.
 * Shared look of section 4: the frozen W = a large square grid of cells in muted orange-grey; a LoRA = a small bright
 * pair, B tall and thin (d x r), A wide and flat (r x d), drawn as an "L" around the square region where their product
 * B·A lives (same size as W). LoRA 1 in orange (--c-mod), LoRA 2 in violet (--q), each with its own scale slider.
 * Cell values are illustrative (seeded); the picture shows shapes and sizes only (16 x 16 grid, rank 2).
 * Steps: 0 W + one LoRA at scale 1 · 1 its scale sweeps 1 -> 0 -> 0.7 (the pair fades and comes back)
 *        · 2 a second LoRA stacks, scale 0.8 · 3 merge: each B·A fills its square, slides onto W and melts in;
 *        W stays one square, W' = W + a1 B1 A1 + a2 B2 A2, the add-ons are gone. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 620, DPR = 2;
  var N = 16, RK = 2, OS = 300, P = OS / N, CELL = P * 0.8, GAP = 10;
  var OY = 128, WX = 120;                       // W
  var PW = RK * P + GAP + OS;                   // width of one LoRA "L"
  var L1 = WX + OS + 110, L2 = L1 + PW + 100;    // left edge (B) of each pair
  var A1S = 0.7, A2S = 0.8;                      // resting scales

  function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
  function mixc(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function ez(p) { return DL.ease(K.clamp(p, 0, 1)); }
  function seg(u, a, b) { return K.clamp((u - a) / (b - a), 0, 1); }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  K.register('s45-lora-use', {
    steps: 4,
    size: [W, H],
    captions: [
      'A frozen <b>W</b> and one small <span class="c-mod an-b">LoRA</span> with its scale α₁',
      'α₁ = 0 gives back the base model; turn it up or down',
      'Stack a second LoRA (say, style + subject): each has its own scale',
      '<b>Merge</b>: add α·B·A into W once: no extra cost at sampling'
    ],
    build: function (st) {
      var R = st.root;
      var cv = K.h('canvas', { class: 'an-abs' }, R);
      cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'); g.scale(DPR, DPR);

      /* ---- seeded values ---- */
      var rw = K.rng('s45-w'), Wv = [], i, j, k;
      for (i = 0; i < N * N; i++) Wv.push(0.35 + 0.65 * rw());
      function lr(seed) {
        var r = K.rng(seed), B = [], A = [], D = [], m = 0;
        for (i = 0; i < N * RK; i++) B.push(r() * 2 - 1);
        for (i = 0; i < RK * N; i++) A.push(r() * 2 - 1);
        for (i = 0; i < N; i++) for (j = 0; j < N; j++) { var s = 0; for (k = 0; k < RK; k++) s += B[i * RK + k] * A[k * N + j]; D.push(s); m = Math.max(m, Math.abs(s)); }
        return { B: B, A: A, D: D.map(function (v) { return v / m; }) };
      }
      var LR = [lr('s45-lora-1'), lr('s45-lora-2')];

      /* ---- labels ---- */
      var lW = K.label(R, WX + OS / 2, OY - 34, '<b>W</b> <span class="an-muted">frozen</span>', 's45-h', 'c');
      var WC = (W - OS) / 2; // where the merged W ends (centred)
      var lW2 = K.label(R, WC + OS / 2, OY - 34, '<b>W′</b> <span class="an-muted">one matrix</span>', 's45-h', 'c');
      var plus1 = K.label(R, (WX + OS + L1) / 2, OY + OS / 2, '+', 's45-op', 'c');
      var plus2 = K.label(R, (L1 + PW + L2) / 2, OY + OS / 2, '+', 's45-op', 'c');
      var grp = [L1, L2].map(function (LX, n) {
        var o = {}, col = n ? 's45-c2' : 'c-mod', sub = n ? '₂' : '₁';
        o.el = K.h('div', { class: 'an-abs s45-grp' }, R); K.pos(o.el, 0, 0, W, H);
        K.label(o.el, LX + RK * P / 2, OY + OS + 26, '<b>B' + sub + '</b>', 's45-s ' + col, 'c');
        K.label(o.el, LX + PW + 14, OY - GAP - RK * P / 2, '<b>A' + sub + '</b>', 's45-s ' + col, 'l');
        // slider under the product region
        var TX = LX + RK * P + GAP + 40, TW = OS - 80, TY = OY + OS + 84;
        K.label(o.el, TX - 22, TY, 'α' + sub, 's45-s an-b ' + col, 'r');
        K.box(o.el, TX, TY - 4, TW, 8, 's45-track');
        o.fill = K.box(o.el, TX, TY - 4, 0, 8, 's45-fill ' + (n ? 's45-bg2' : 's45-bg1'));
        o.knob = K.box(o.el, TX - 13, TY - 13, 26, 26, 's45-knob ' + (n ? 's45-bd2' : 's45-bd1'));
        o.val = K.label(o.el, TX + TW + 30, TY, '1.00', 's45-s an-mono', 'l');
        o.TX = TX; o.TW = TW;
        return o;
      });
      var cost = K.label(R, WC + OS / 2, OY + OS + 60, 'same size, same cost as W', 's45-s an-muted', 'c');

      /* ---- colours ---- */
      var C = {};
      function readColours() { C.m = rgb('--c-mod'); C.q = rgb('--q'); C.mu = rgb('--muted'); C.bg = rgb('--surface'); C.line = rgb('--line'); C.fz = mixc(C.mu, C.m, 0.35); }
      readColours();

      /* ---- state ---- */
      // a[n]: scale; vis[n]: opacity of pair n; dx2: slide-in offset of pair 2; prod[n]: product square fill (0..1);
      // mv: merge travel 0..1 (product squares slide onto W); melt: tint absorbed into W (0..1)
      var S = { a: [1, A2S], vis: [1, 0], dx2: 0, prod: [1, 1], mv: 0, melt: 0, pairs: 1, wx: WX };

      function cells(x0, y0, rows, cols, f) { // f(i, j) -> [colour, alpha] or null
        for (var a = 0; a < rows; a++) for (var b = 0; b < cols; b++) {
          var c = f(a, b); if (!c || c[1] <= 0.003) continue;
          g.fillStyle = css(c[0], c[1]); rrect(g, x0 + b * P + (P - CELL) / 2, y0 + a * P + (P - CELL) / 2, CELL, CELL, CELL * 0.2); g.fill();
        }
      }
      function frame(x, y, w, h, col, al, dash) {
        g.save(); g.globalAlpha = al; g.strokeStyle = css(col); g.lineWidth = 2.5; if (dash) g.setLineDash(dash);
        rrect(g, x, y, w, h, 10); g.stroke(); g.restore();
      }
      function draw() {
        g.clearRect(0, 0, W, H);
        var cols = [C.m, C.q];
        // W, tinted by what has melted in
        cells(S.wx, OY, N, N, function (a, b) {
          var c = C.fz, v = Wv[a * N + b];
          for (var n = 0; n < 2; n++) { var d = LR[n].D[a * N + b] * S.a[n] * S.melt * (n === 1 ? (S.pairs > 1 ? 1 : 0) : 1); if (d > 0) c = mixc(c, cols[n], 0.9 * d); }
          return [c, 0.35 + 0.55 * v];
        });
        frame(S.wx - 8, OY - 8, OS + 16, OS + 16, C.fz, 1);
        for (var n = 0; n < 2; n++) {
          var vis = S.vis[n]; if (vis <= 0) continue;
          var LX = (n ? L2 : L1) + (n ? S.dx2 : 0), col = cols[n], av = 0.15 + 0.85 * S.a[n], fade = 1 - ez(seg(S.mv, 0.15, 0.7));
          var RX = LX + RK * P + GAP; // product region
          // B (tall) and A (flat)
          g.globalAlpha = vis * fade;
          cells(LX, OY, N, RK, function (a, b) { var v = LR[n].B[a * RK + b]; return [col, (0.35 + 0.65 * Math.abs(v)) * av]; });
          cells(RX, OY - GAP - RK * P, RK, N, function (a, b) { var v = LR[n].A[a * N + b]; return [col, (0.35 + 0.65 * Math.abs(v)) * av]; });
          g.globalAlpha = 1;
          // where B·A lives: a dashed square of the size of W
          frame(RX - 8, OY - 8, OS + 16, OS + 16, C.mu, 0.55 * vis * fade, [7, 9]);
          // the product, which slides onto W when merging
          if (S.prod[n] > 0) {
            var tx = RX + (WX - RX) * ez(S.mv), al = vis * S.prod[n] * (1 - ez(seg(S.mv, 0.75, 1)));
            g.globalAlpha = al;
            cells(tx, OY, N, N, function (a, b) { var d = LR[n].D[a * N + b] * S.a[n]; return d > 0.02 ? [col, 0.1 + 0.85 * d] : null; });
            g.globalAlpha = 1;
          }
        }
        grp.forEach(function (o, n) {
          var a = S.a[n];
          o.knob.style.left = (o.TX + a * o.TW - 13) + 'px'; o.fill.style.width = (a * o.TW) + 'px'; o.val.inner.textContent = a.toFixed(2);
        });
      }
      DL.onTheme(function () { readColours(); draw(); });

      function rest(s) {
        S.a = [s === 0 ? 1 : A1S, A2S];
        S.vis = [1, s >= 2 ? 1 : 0]; S.pairs = s >= 2 ? 2 : 1; S.dx2 = 0;
        S.prod = [1, 1]; S.mv = s === 3 ? 1 : 0; S.melt = s === 3 ? 1 : 0; S.wx = s === 3 ? WC : WX;
        if (s === 3) S.vis = [0, 0];
        K.vis(grp[0].el, s < 3); K.vis(grp[1].el, s === 2);
        K.vis(plus1, s < 3); K.vis(plus2, s === 2);
        K.vis(lW, s < 3); K.vis(lW2, s === 3); K.vis(cost, s === 3);
        grp.forEach(function (o) { o.el.style.transform = ''; });
      }
      var cur = 0, tw = null;
      function run(d, f) { var h = { done: false }; var t = DL.tween(d, f, function () { h.done = true; }); h.stop = function () { t.stop(); h.done = true; }; return h; }
      return {
        update: function (s) {
          if (s === cur && tw && !tw.done) return;
          if (tw) { tw.stop(); tw = null; }
          var was = cur; cur = s;
          rest(s);
          if (s === 1 && was === 0) {
            tw = run(3400, function (p) { S.a[0] = p < 0.45 ? 1 - ez(p / 0.45) : A1S * ez((p - 0.55) / 0.45); draw(); });
          } else if (s === 2 && was === 1) {
            tw = run(1400, function (p) { var e = ez(p); S.dx2 = 160 * (1 - e); S.vis[1] = e; grp[1].el.style.transform = 'translateX(' + S.dx2 + 'px)'; draw(); });
          } else if (s === 3 && was === 2) {
            S.vis = [1, 1]; K.vis(grp[0].el, true); K.vis(grp[1].el, true); K.vis(plus1, true); K.vis(plus2, true); K.vis(lW, true); K.vis(lW2, false); K.vis(cost, false);
            var labelsOff = false;
            tw = run(3600, function (p) {
              S.mv = seg(p, 0, 0.6); S.melt = ez(seg(p, 0.42, 0.7)); S.wx = WX + (WC - WX) * ez(seg(p, 0.72, 1));
              if (!labelsOff && p > 0.08) { labelsOff = true; K.vis(grp[0].el, false); K.vis(grp[1].el, false); K.vis(plus1, false); K.vis(plus2, false); }
              if (p > 0.9) { K.vis(lW, false); K.vis(lW2, true); K.vis(cost, true); }
              if (p >= 1) S.vis = [0, 0];
              draw();
            });
          } else draw();
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
