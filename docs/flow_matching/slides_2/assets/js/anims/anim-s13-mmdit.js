/* anim-s13-mmdit: one MM-DiT block (SD3). Same token rows, in the same positions, as anim-s11-dit.js (slide 11):
 * text tokens left (magenta word pieces), image tokens right (teal, real crops of the noisy cat, t = 0.5, exact pixel
 * arithmetic). The block now spans BOTH rows: each modality keeps its own weights (two lanes: Q K V projections and
 * MLP), but attention runs once over the concatenated sequence [text | image], in both directions, so the text
 * tokens come out updated too. Token values and attention arcs are illustrative.
 * Steps: 0 both rows + an empty block · 1 two lanes, own weights · 2 one joint attention, both directions
 *        · 3 MLPs, both rows come out changed · 4 time (+ pooled text) modulates both lanes. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  /* ---- shared geometry with anim-s11-dit.js (keep identical) ---- */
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
  var CHX = 1296, CHY = 266, MID = (tx(NT - 1) + ix(0)) / 2;
  var FT = 3, FI = 2;                                         // focus: text token "cat", image token 2
  var AT = [0.05, 0.10, 0.08, 0.30, 0.17, 0.05, 0.25];        // illustrative weights: image token FI reads the text
  var AI = [0.12, 0.30, 0.22, 0.14, 0.10, 0.07, 0.05];        // illustrative weights: text token FT reads the image

  K.register('s13-mmdit', {
    steps: 5,
    size: [W, H],
    captions: [
      'Same tokens, but now <b>both</b> rows enter the block',
      'Two lanes: text and image keep <b>their own weights</b>',
      '<b>One joint attention</b> over [text | image], in both directions',
      'Own MLPs, and <b>both</b> rows come out updated',
      'Time (+ pooled text) scales and shifts both lanes · MM-DiT, SD3 (2024)'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var rng = K.rng('s11-vals');                       // same input values as slide 11
      function vals() { var v = []; for (var d = 0; d < D; d++) v.push(rng()); return v; }
      var rng2 = K.rng('s13-out');
      function vals2() { var v = []; for (var d = 0; d < D; d++) v.push(rng2()); return v; }
      function colour(col, v) { return K.tint(col, 12 + 80 * v); }
      function token(x, y, col) {
        var tk = K.box(R, x - TW / 2, y, TW, TH, '');
        tk.style.border = '2px solid var(' + col + ')'; tk.style.borderRadius = '9px'; tk.style.background = K.tint(col, 6);
        tk.cells = [];
        for (var c = 0; c < D; c++) { var ce = K.box(tk, PAD - 2, PAD - 2 + c * (CELL + CG), CELL, CELL, ''); ce.style.borderRadius = '3px'; tk.cells.push(ce); }
        tk.paint = function (v) { tk.cells.forEach(function (ce, i) { ce.style.background = colour(col, v[i]); }); };
        return tk;
      }
      // ---- the block spans both rows
      var block = K.box(R, LX0, BY, RX1 - LX0, BH, '');
      block.style.border = '4px solid var(--c-mod)'; block.style.borderRadius = '20px';
      function slab(x0, x1, y, h, html) {
        var s = K.box(R, x0, y, x1 - x0, h, 'an-cell');
        s.style.borderRadius = '12px'; s.style.background = K.tint('--c-mod', 10); s.style.border = '2px solid ' + K.tint('--c-mod', 45);
        s.style.fontFamily = 'var(--font-body)'; s.style.fontSize = '24px'; s.style.color = 'var(--c-mod)'; s.style.fontWeight = '700';
        s.innerHTML = html; return s;
      }
      var tw = '&nbsp;<span style="font-weight:400">· text weights</span>', iw = '&nbsp;<span style="font-weight:400">· image weights</span>';
      var lanes = [
        slab(LX0 + 14, MID - 8, PRY, PRH, 'Q, K, V' + tw), slab(MID + 8, RX1 - 14, PRY, PRH, 'Q, K, V' + iw),
        slab(LX0 + 14, MID - 8, MLPY, MLPH, 'MLP' + tw), slab(MID + 8, RX1 - 14, MLPY, MLPH, 'MLP' + iw)
      ];
      var band = K.box(R, LX0 + 14, ATY, RX1 - LX0 - 28, ATH, '');
      band.style.borderRadius = '12px'; band.style.background = K.tint('--c-mod', 7); band.style.border = '2px solid ' + K.tint('--c-mod', 45);
      var bandLab = K.label(R, MID, ATY + 22, 'one joint attention', 'an-b c-mod', 'c'); bandLab.inner.style.fontSize = '24px';
      // time (+ pooled) badges on the four lane slabs
      var badges = lanes.map(function (s, k) {
        var x = (k % 2 ? MID + 8 : LX0 + 14) + 22, y = (k < 2 ? PRY + PRH / 2 : MLPY + MLPH / 2);
        var b = K.box(R, x - 16, y - 16, 32, 32, 'an-cell');
        b.style.borderRadius = '50%'; b.style.border = '2px solid var(--muted)'; b.style.background = 'var(--surface)';
        b.style.fontFamily = 'var(--font-body)'; b.style.fontSize = '22px'; b.style.fontWeight = '700'; b.style.color = 'var(--muted)';
        b.textContent = 't'; return b;
      });
      // ---- stream lines
      var svg2 = st.layer();
      var ins = [], outs = [], xsAll = [];
      for (var i = 0; i < NT; i++) xsAll.push([tx(i), '--c-cond']);
      for (var j = 0; j < NI; j++) xsAll.push([ix(j), '--c-xt']);
      xsAll.forEach(function (q, k) {
        ins.push(K.path(svg, K.line(q[0], TY - 4, q[0], BY + BH + 4), { color: q[1], width: 2.5 }));
        var o = K.path(svg, K.line(q[0], BY - 4, q[0], OTY + TH + 6), { color: q[1], width: 2.5 });
        outs.push(o);
      });
      // ---- tokens (inputs: same values as slide 11)
      var tin = [], iin = [], tout = [], iout = [];
      WORDS.forEach(function (w, i) { var t = token(tx(i), TY, '--c-cond'); t.paint(vals()); tin.push(t); });
      WORDS.forEach(function (w, i) { K.label(R, tx(i), LBY, w, 'an-small c-cond', 'c'); });
      for (j = 0; j < NI; j++) { var a = token(ix(j), TY, '--c-xt'); a.paint(vals()); iin.push(a); }
      WORDS.forEach(function (w, i) { var t = token(tx(i), OTY, '--c-cond'); t.paint(vals2()); tout.push(t); });
      for (j = 0; j < NI; j++) { var b2 = token(ix(j), OTY, '--c-xt'); b2.paint(vals2()); iout.push(b2); }
      var outsAll = tout.concat(iout);
      outsAll.forEach(function (o) { o.style.transitionDuration = '.8s'; });
      var thumbs = [];
      for (j = 0; j < NI; j++) {
        var c = K.h('canvas', { class: 'an-abs' }, R); c.width = 32; c.height = 32;
        K.pos(c, ix(j) - THS / 2, LBY - THS / 2, THS, THS); c.style.borderRadius = '7px'; thumbs.push(c);
      }
      DL.cat(function (im) {
        var n = im.w * im.h * 3, eps = DL.noise(n, 'cat-eps'), full = document.createElement('canvas');
        full.width = im.w; full.height = im.h;
        DL.paint(full, im, [[0.5, eps], [0.5, im.px]]);
        var ps = im.w / 4;
        PATCH.forEach(function (p, k) { var r = Math.floor(p / 4), q = p % 4; thumbs[k].getContext('2d').drawImage(full, q * ps, r * ps, ps, ps, 0, 0, 32, 32); });
      });
      // focus rings on the two tokens that read the other modality
      function ring(x) { var r = K.box(R, x - TW / 2 - 7, TY - 7, TW + 14, TH + 14, ''); r.style.borderRadius = '13px'; return r; }
      var rT = ring(tx(FT)), rI = ring(ix(FI));
      rT.style.border = '3px solid var(--c-cond)'; rI.style.border = '3px solid var(--c-xt)';
      // ---- attention arcs inside the band (both directions) + a faint web of all pairs
      var AB = ATY + ATH - 8;
      function arc(x1, x2) { var h = Math.min(80, 26 + 0.11 * Math.abs(x2 - x1)); return 'M' + x1 + ',' + AB + ' C' + x1 + ',' + (AB - h) + ' ' + x2 + ',' + (AB - h) + ' ' + x2 + ',' + AB; }
      var web = [];
      for (var p = 0; p < xsAll.length; p++) for (var q = p + 1; q < xsAll.length; q++) {
        if ((p + 2 * q) % 5) continue;
        var wpath = K.path(svg2, arc(xsAll[p][0], xsAll[q][0]), { color: '--c-mod', width: 1.5 }); wpath._op = 0.35; wpath.style.transitionDuration = '.9s'; web.push(wpath);
      }
      var toI = [], toT = [];
      var am = Math.max.apply(null, AT), bm = Math.max.apply(null, AI);
      for (i = 0; i < NT; i++) { var pa = K.path(svg2, arc(tx(i), ix(FI)), { color: '--c-cond', width: 1.5 + 6 * AT[i] / am }); pa._op = 0.4 + 0.6 * AT[i] / am; pa.style.transitionDuration = '1s'; toI.push(pa); }
      for (j = 0; j < NI; j++) { var pb = K.path(svg2, arc(ix(j), tx(FT)), { color: '--c-xt', width: 1.5 + 6 * AI[j] / bm }); pb._op = 0.4 + 0.6 * AI[j] / bm; pb.style.transitionDuration = '1s'; toT.push(pb); }
      var dots = toI.concat(toT).map(function (pp, k) { return K.s('circle', { r: 7, style: 'fill:var(' + (k < NT ? '--c-cond' : '--c-xt') + ');stroke:var(--surface);stroke-width:2;transition:none;opacity:0' }, svg2); });
      // ---- time + pooled chip, arrows into the block
      var chip = K.box(R, CHX, CHY, 190, 56, 'an-tok an-cell');
      chip.style.borderColor = 'var(--muted)'; chip.style.borderWidth = '3px'; chip.style.fontFamily = 'var(--font-body)'; chip.style.fontSize = '26px';
      chip.innerHTML = '<span class="c-t an-b">t</span>&nbsp;+&nbsp;<span class="c-cond an-b">pooled</span>';
      var chipLab = K.label(R, CHX + 95, CHY - 26, 'scale, shift', 'an-small an-muted', 'c');
      var mods = [MLPY + MLPH / 2, PRY + PRH / 2].map(function (y) { return K.path(svg, K.hcurve(CHX - 4, CHY + 28, RX1 - 16, y, 0.6), { color: '--muted', width: 2.5, arrow: true, arrowSize: 14 }); });

      var anim = null, timers = [], cur = -1;
      function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
      function arcs(on, webOn) { toI.concat(toT).forEach(function (pp) { K.draw(pp, on); }); web.forEach(function (pp) { K.draw(pp, webOn); }); }
      function outputs(on, staged) {
        outsAll.forEach(function (o, k) {
          o.style.transitionDelay = (staged ? 0.6 + k * 0.04 : 0) + 's';
          o.style.opacity = on ? 1 : 0; o.style.transform = on ? 'none' : 'translateY(' + (BY - OTY) + 'px) scale(0.6)';
        });
        outs.forEach(function (pp) { K.draw(pp, on); });
      }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          timers.forEach(clearTimeout); timers = [];
          dots.forEach(function (d) { d.style.opacity = 0; });
          var from = cur; cur = s;
          ins.forEach(function (pp) { K.draw(pp, true); });
          lanes.forEach(function (l, k) {
            l.style.transitionDelay = (s === 1 && from === 0 ? 0.2 + 0.25 * (k % 2) + 0.4 * (k >> 1) : 0) + 's';
            K.vis(l, s >= 1);
          });
          K.vis(band, s >= 2); K.vis(bandLab, s >= 2);
          K.vis(rT, s === 2); K.vis(rI, s === 2);
          outputs(s >= 3, s === 3 && from === 2);
          K.vis(chip, s >= 4); K.vis(chipLab, s >= 4); mods.forEach(function (pp) { K.draw(pp, s >= 4); });
          badges.forEach(function (b, k) {
            b.style.transitionDelay = (s === 4 && from === 3 ? 0.9 + 0.15 * (1 - (k % 2)) : 0) + 's';
            K.vis(b, s >= 4);
          });
          if (s === 2 && from === 1) {
            arcs(false, false);
            later(40, function () { web.forEach(function (pp) { K.draw(pp, true); }); });
            var all = toI.concat(toT);
            anim = DL.tween(3200, function (p) {
              all.forEach(function (pp, k) {
                var dirI = k < NT, t0 = dirI ? 0.05 : 0.5, kk = dirI ? k : k - NT;
                var qd = K.clamp((p - t0 - 0.025 * kk) / 0.3, 0, 1);
                if (qd > 0 && pp.style.opacity === '0') K.draw(pp, true);
                var L = pp.getTotalLength(), pt = pp.getPointAtLength(DL.ease(qd) * L);
                dots[k].setAttribute('cx', pt.x); dots[k].setAttribute('cy', pt.y);
                dots[k].style.opacity = qd > 0 && qd < 1 ? 1 : 0;
              });
              rI.style.boxShadow = p > 0.32 && p < 0.5 ? '0 0 0 7px ' + K.tint('--c-xt', 28) : 'none';
              rT.style.boxShadow = p > 0.78 && p < 0.96 ? '0 0 0 7px ' + K.tint('--c-cond', 28) : 'none';
            }, function () { rI.style.boxShadow = 'none'; rT.style.boxShadow = 'none'; dots.forEach(function (d) { d.style.opacity = 0; }); });
          } else { arcs(s === 2, s >= 2); rI.style.boxShadow = 'none'; rT.style.boxShadow = 'none'; }
          if (s === 3 && from === 2) {
            lanes.slice(2).forEach(function (l, k) {
              later(150 + k * 200, function () { l.style.background = K.tint('--c-mod', 40); });
              later(650 + k * 200, function () { l.style.background = K.tint('--c-mod', 10); });
            });
          } else lanes.forEach(function (l) { l.style.background = K.tint('--c-mod', 10); });
          later(2600, function () { R.querySelectorAll('*').forEach(function (e) { if (e.style && e.style.transitionDelay) e.style.transitionDelay = ''; }); });
        },
        destroy: function () { if (anim) anim.stop(); timers.forEach(clearTimeout); }
      };
    }
  });
})();
