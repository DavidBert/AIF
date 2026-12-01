/* anim-s12-encoders: the prompt becomes a sequence of text tokens.
 * The prompt is cut into word pieces (a simple illustrative split, no token ids), a frozen text encoder turns each
 * piece into a vector (magenta; values illustrative). Three generations of encoders with the models that use them
 * (FACTS.md 12-text-encoders). Last step: in SD3 and FLUX.1 a pooled CLIP vector is added to the time embedding
 * (modulation) while the sequence goes to attention; FLUX.2 has no pooled vector.
 * Steps: 0 prompt + word pieces · 1 encoder -> text tokens · 2 encoder generations · 3 pooled vector + sequence. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1500, H = 690;
  var PROMPT = 'a tabby cat reading a newspaper';
  var WORDS = ['a', 'tab', 'by', 'cat', 'reading', 'a', 'newspaper'];
  var PCX = 370, PY = 24, PH = 64, CY = 152, CH = 56, EY = 282, EH = 76, VY = 446;
  var D = 4, CELL = 18, CG = 3, PAD = 6, TW = CELL + 2 * PAD, TH = D * CELL + (D - 1) * CG + 2 * PAD;
  var GX = [905, 1125, 1345], GW = 190, GY = EY + 8, GH = 60;
  var GEN = [
    { n: 'CLIP', e: 'SD 1.x, SDXL' },
    { n: 'T5-XXL', e: 'SD3, FLUX.1' },
    { n: 'LLM / VLM', e: 'Qwen-Image, FLUX.2' }
  ];
  var PVX = 760, MCX = 990;    // pooled vector, modulation chip

  K.register('s12-encoders', {
    steps: 4,
    size: [W, H],
    captions: [
      'The prompt is cut into <b>word pieces</b>',
      'A frozen <b>text encoder</b> turns each piece into a <span class="c-cond">text token</span>',
      'Encoders keep getting stronger: CLIP, then T5, now language models',
      'SD3, FLUX.1: a <b>pooled vector</b> joins time; the sequence goes to attention'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      // ---- prompt
      var pchip = K.box(R, PCX - 300, PY, 600, PH, 'an-tok');
      pchip.style.borderColor = 'var(--c-cond)'; pchip.style.borderWidth = '3px'; pchip.style.fontFamily = 'var(--font-body)';
      pchip.style.fontSize = '32px'; pchip.style.color = 'var(--fg)'; pchip.textContent = PROMPT;
      // ---- word-piece chips (widths from the text)
      var ctx = document.createElement('canvas').getContext('2d'); ctx.font = '28px ' + getComputedStyle(R).fontFamily;
      var ws = WORDS.map(function (w) { return Math.max(44, ctx.measureText(w).width + 26); }), GP = 12;
      var tot = ws.reduce(function (a, b) { return a + b; }, 0) + GP * (WORDS.length - 1), acc = PCX - tot / 2;
      var cx = ws.map(function (w) { var c = acc + w / 2; acc += w + GP; return c; });
      var pa = K.path(svg, K.line(PCX, PY + PH + 6, PCX, CY - 8), { color: '--muted', width: 3, arrow: true, arrowSize: 14 });
      var chips = WORDS.map(function (w, i) {
        var b = K.box(R, cx[i] - ws[i] / 2, CY, ws[i], CH, 'an-tok');
        b.style.borderColor = 'var(--c-cond)'; b.style.background = K.tint('--c-cond', 10); b.style.borderRadius = '12px';
        b.style.fontFamily = 'var(--font-body)'; b.style.fontSize = '28px'; b.style.color = 'var(--c-cond)'; b.textContent = w;
        return b;
      });
      // ---- encoder (grey, frozen)
      var enc = K.box(R, PCX - 220, EY, 440, EH, 'an-card an-cell');
      enc.style.borderColor = 'var(--muted)'; enc.style.borderWidth = '3px'; enc.style.zIndex = 3;
      enc.style.fontFamily = 'var(--font-body)'; enc.style.whiteSpace = 'nowrap';
      enc.innerHTML = '<span style="font-size:30px">text encoder <span class="an-muted" style="font-size:24px">· frozen</span></span>';
      var ea = K.path(svg, K.line(PCX, CY + CH + 6, PCX, EY - 8), { color: '--muted', width: 3, arrow: true, arrowSize: 14 });
      var eb = K.path(svg, K.line(PCX, EY + EH + 6, PCX, VY - 10), { color: '--muted', width: 3, arrow: true, arrowSize: 14 });
      // ghosts of the chips travelling into the encoder
      var ghosts = WORDS.map(function (w, i) {
        var g = K.box(R, cx[i] - ws[i] / 2, CY, ws[i], CH, 'an-tok');
        g.style.borderColor = 'var(--c-cond)'; g.style.background = K.tint('--c-cond', 18); g.style.borderRadius = '12px'; g.style.zIndex = 2;
        g.style.fontFamily = 'var(--font-body)'; g.style.fontSize = '28px'; g.style.color = 'var(--c-cond)'; g.textContent = w;
        g.style.transition = 'none'; g.style.opacity = 0; return g;
      });
      // ---- text-token vectors, one per piece, under its chip
      var rng = K.rng('s12-vals');
      var vecs = WORDS.map(function (w, i) {
        var tk = K.box(R, cx[i] - TW / 2, VY, TW, TH, '');
        tk.style.border = '2px solid var(--c-cond)'; tk.style.borderRadius = '9px'; tk.style.background = K.tint('--c-cond', 6);
        for (var c = 0; c < D; c++) { var ce = K.box(tk, PAD - 2, PAD - 2 + c * (CELL + CG), CELL, CELL, ''); ce.style.borderRadius = '3px'; ce.style.background = K.tint('--c-cond', 12 + 80 * rng()); }
        return tk;
      });
      var seqLab = K.label(R, PCX, VY + TH + 30, 'sequence → attention', 'an-b c-cond', 'c');
      // ---- generations
      var gl = K.label(R, GX[0] - GW / 2, GY - 30, 'what is inside the box', 'an-small an-muted', 'l');
      var gens = GEN.map(function (g, k) {
        var b = K.box(R, GX[k] - GW / 2, GY, GW, GH, 'an-card an-cell');
        b.style.borderColor = 'var(--muted)'; b.style.borderWidth = '3px'; b.style.fontFamily = 'var(--font-body)'; b.style.fontSize = '28px';
        b.innerHTML = '<b>' + g.n + '</b>';
        var e = K.label(R, GX[k], GY + GH + 26, g.e, 'an-small an-muted', 'c');
        return [b, e];
      });
      var gdash = K.path(svg, K.line(PCX + 226, EY + EH / 2, GX[0] - GW / 2 - 8, GY + GH / 2), { color: '--muted', width: 2.5, dashed: '6 7' });
      var garr = [0, 1].map(function (k) { return K.path(svg, K.line(GX[k] + GW / 2 + 6, GY + GH / 2, GX[k + 1] - GW / 2 - 8, GY + GH / 2), { color: '--muted', width: 3, arrow: true, arrowSize: 14 }); });
      // ---- pooled vector + time -> modulation
      var pool = K.box(R, PVX - TW / 2, VY, TW, TH, '');
      pool.style.border = '3px solid var(--c-cond)'; pool.style.borderRadius = '9px'; pool.style.background = K.tint('--c-cond', 6);
      for (var c2 = 0; c2 < D; c2++) { var ce2 = K.box(pool, PAD - 3, PAD - 3 + c2 * (CELL + CG), CELL, CELL, ''); ce2.style.borderRadius = '3px'; ce2.style.background = K.tint('--c-cond', 30 + 50 * rng()); }
      var poolLab = K.label(R, PVX, VY + TH + 30, 'pooled CLIP vector', 'an-small c-cond an-b', 'c');
      var pp = K.path(svg, 'M' + (PCX + 170) + ',' + (EY + EH + 4) + ' C' + (PCX + 170) + ',' + (EY + EH + 50) + ' ' + PVX + ',' + (EY + EH + 20) + ' ' + PVX + ',' + (VY - 10), { color: '--c-cond', width: 3, arrow: true, arrowSize: 14 });
      var plus = K.label(R, PVX + 64, VY + TH / 2, '+', 'an-b', 'c'); plus.inner.style.fontSize = '40px';
      var tchip = K.box(R, PVX + 96, VY + TH / 2 - 28, 64, 56, 'an-tok an-cell');
      tchip.style.borderColor = 'var(--muted)'; tchip.style.borderWidth = '3px'; tchip.style.fontFamily = 'var(--font-body)'; tchip.style.fontSize = '28px';
      tchip.innerHTML = '<span class="c-t an-b">t</span>';
      var ma = K.path(svg, K.line(PVX + 168, VY + TH / 2, MCX + 40, VY + TH / 2), { color: '--muted', width: 3, arrow: true, arrowSize: 14 });
      var mod = K.label(R, MCX + 54, VY + TH / 2, 'scale, shift <span class="an-muted">(every block)</span>', 'an-b', 'l'); mod.inner.style.fontSize = '26px';
      var f2 = K.label(R, PVX - TW / 2, VY + TH + 72, 'FLUX.2 has no pooled vector', 'an-small an-muted', 'l');
      var dot = K.s('circle', { r: 8, style: 'fill:var(--c-cond);stroke:var(--surface);stroke-width:2.5;transition:none;opacity:0' }, svg);

      var anim = null, cur = -1, clr = 0;
      // transition delays are only for the reveal: clear them afterwards (else a theme change is delayed too)
      function clearDelays() { R.querySelectorAll('*').forEach(function (e) { if (e.style && e.style.transitionDelay) e.style.transitionDelay = ''; }); }
      function setVecs(on, staged) {
        vecs.forEach(function (v, i) {
          v.style.transitionDelay = (staged ? 0.9 + i * 0.07 : 0) + 's';
          v.style.opacity = on ? 1 : 0; v.style.transform = on ? 'none' : 'translateY(-70px) scale(0.7)';
        });
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          clearTimeout(clr); clr = setTimeout(clearDelays, 2600);
          ghosts.forEach(function (g) { g.style.opacity = 0; }); dot.style.opacity = 0;
          var from = cur; cur = s;
          K.draw(pa, true);
          K.vis(enc, s >= 1); K.draw(ea, s >= 1); K.draw(eb, s >= 1);
          setVecs(s >= 1, s === 1 && from === 0);
          gens.forEach(function (g, k) {
            var d = (s === 2 && from === 1 ? 0.15 + k * 0.35 : 0) + 's';
            g[0].style.transitionDelay = d; g[1].style.transitionDelay = d;
            K.vis(g[0], s >= 2); K.vis(g[1], s >= 2);
          });
          garr.forEach(function (p, k) { p.style.transitionDelay = (s === 2 && from === 1 ? 0.4 + k * 0.35 : 0) + 's'; K.draw(p, s >= 2); });
          K.draw(gdash, s >= 2); K.vis(gl, s >= 2);
          var p3 = s >= 3, st3 = s === 3 && from === 2;
          K.draw(pp, p3);
          [pool, poolLab, plus, tchip, mod, f2, seqLab].forEach(function (e, k) { e.style.transitionDelay = (st3 ? 0.9 + 0.15 * k : 0) + 's'; K.vis(e, p3); });
          ma.style.transitionDelay = (st3 ? 1.5 : 0) + 's'; K.draw(ma, p3);
          if (s === 1 && from === 0) {
            anim = DL.tween(1100, function (p) {
              var q = DL.ease(p);
              ghosts.forEach(function (g, i) {
                var x = (cx[i] - ws[i] / 2) * (1 - q) + (PCX - ws[i] / 2) * q, y = CY + (EY + EH / 2 - CH / 2 - CY) * q;
                g.style.left = x + 'px'; g.style.top = y + 'px'; g.style.opacity = p < 0.95 ? 0.9 * (1 - 0.6 * q) : 0;
              });
            }, function () { ghosts.forEach(function (g) { g.style.opacity = 0; }); });
          } else if (st3) {
            var L = pp.getTotalLength();
            anim = DL.tween(1300, function (p) {
              var q = K.clamp((p - 0.15) / 0.75, 0, 1), pt = pp.getPointAtLength(DL.ease(q) * L);
              dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); dot.style.opacity = q > 0 && q < 1 ? 1 : 0;
            }, function () { dot.style.opacity = 0; });
          }
        },
        destroy: function () { if (anim) anim.stop(); clearTimeout(clr); }
      };
    }
  });
})();
