/* anim-s41-copies: fine-tuning everything is heavy.
 * A big block of weights (FLUX.1 [dev], 12 billion parameters, FACTS 41) and its size in bf16 (12e9 x 2 bytes = 24 GB;
 * the official file is 23.8 GB). Full fine-tuning lights up every weight; one full copy per concept piles up
 * (6 x 24 GB = 144 GB). Last step: the copies shrink to thin add-ons next to one frozen model ("can we train much less?").
 * The cells are illustrative (seeded values); the numbers are arithmetic on FACTS.md.
 * Steps: 0 the model and its parameter count · 1 bytes -> 24 GB · 2 fine-tune: every weight changes ·
 *        3 one copy per concept, total counter · 4 one frozen model + small add-ons? */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1500, H = 680, DPR = 2;
  var NG = 16, OX = 70, OY = 150, OS = 320;              // original block: 16 x 16 cells, 320 px
  var NC = 6, CS = 140, CX0 = 500, CP = 162, CY = 238;    // six copies
  var CONCEPTS = ['my cat', 'watercolour', 'my dog', 'pixel art', 'my face', 'a product'];
  var GB = 24, PARAMS = '12,000,000,000';

  function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
  function mixc(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  K.register('s41-copies', {
    steps: 5,
    size: [W, H],
    captions: [
      'One modern image model: <b>12 billion</b> weights',
      'Stored in bf16, 2 bytes per weight: <b>24 GB</b>',
      'Fine-tune it on a new subject: <span class="c-mod">every weight changes</span>',
      'One <b>full copy</b> per subject or style',
      'Keep <b>one frozen model</b> and train much less?'
    ],
    build: function (st) {
      var R = st.root, C = {};
      function readColours() { C.m = rgb('--c-mod'); C.mu = rgb('--muted'); C.bg = rgb('--surface'); C.fz = mixc(C.mu, C.m, 0.35); }
      readColours();
      var G = K.box(R, 0, 0, W, H, ''); G.style.transition = 'transform 1s cubic-bezier(.3,.7,.3,1)';
      var DXO = (W - OS) / 2 - OX;                       // the original sits centred until the copies appear
      function canvas(x, y, s) {
        var c = K.h('canvas', { class: 'an-abs' }, G); c.width = s * DPR; c.height = s * DPR;
        K.pos(c, x, y, s, s); return c;
      }
      // values
      var vals = [], rr = K.rng('s41-w'), i;
      for (i = 0; i < NG * NG; i++) vals.push(0.3 + 0.55 * rr());
      var cvals = [];
      for (var c = 0; c < NC; c++) { var r2 = K.rng('s41-c' + c), v = []; for (i = 0; i < NG * NG; i++) v.push(0.35 + 0.65 * r2()); cvals.push(v); }
      // grid painter: wave in [0,1] = share of cells already turned bright (diagonal order)
      function paintGrid(cv, s, v, wave, frozenFrame) {
        var g = cv.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, s, s);
        var pad = s * 0.035, p = (s - 2 * pad) / NG, cs = p * 0.84;
        for (var a = 0; a < NG; a++) for (var b = 0; b < NG; b++) {
          var d = (a + b) / (2 * NG - 2), on = K.clamp((wave * 1.25 - d) / 0.25, 0, 1);
          var col = mixc(C.fz, C.m, on), al = v[a * NG + b] * (1 - on) + (0.35 + 0.65 * v[a * NG + b]) * on;
          g.fillStyle = css(col, al); rrect(g, pad + b * p, pad + a * p, cs, cs, Math.max(1.5, cs * 0.18)); g.fill();
        }
        g.strokeStyle = css(wave > 0.5 && !frozenFrame ? C.m : C.fz, 0.95); g.lineWidth = Math.max(2, s / 110);
        rrect(g, 1.5, 1.5, s - 3, s - 3, s * 0.035); g.stroke();
      }
      // original
      var cO = canvas(OX, OY, OS);
      var tName = K.label(G, OX + OS / 2, OY - 40, 'FLUX.1 [dev]', 'an-display an-b', 'c'); tName.inner.style.fontSize = '38px';
      var tParam = K.label(G, OX + OS / 2, OY + OS + 46, '<span class="an-b">' + PARAMS + '</span> <span class="an-muted">weights</span>', '', 'c'); tParam.inner.style.fontSize = '32px';
      var tBytes = K.label(G, OX + OS / 2, OY + OS + 98, '', '', 'c'); tBytes.inner.style.fontSize = '30px';
      var tFrozen = K.label(G, OX + OS / 2, OY + OS / 2, 'frozen', 'an-b', 'c');
      tFrozen.inner.style.cssText += ';font-size:34px;color:var(--muted);background:var(--surface);padding:2px 14px;border-radius:10px';
      // copies
      var copies = [];
      for (c = 0; c < NC; c++) {
        var x = CX0 + c * CP;
        var wrap = K.box(R, x, CY, CS, CS, ''); wrap.style.transformOrigin = '50% 50%';
        wrap.style.transition = 'transform .9s cubic-bezier(.3,.7,.3,1), opacity .6s';
        var cv = K.h('canvas', { class: 'an-abs' }, wrap); cv.width = CS * DPR; cv.height = CS * DPR; K.pos(cv, 0, 0, CS, CS);
        var chip = K.box(R, x - 4, CY - 62, CS + 8, 44, 'an-tok'); chip.innerHTML = CONCEPTS[c];
        chip.style.fontFamily = 'var(--font-body)'; chip.style.fontSize = '25px'; chip.style.borderColor = 'var(--c-mod)';
        var sz = K.label(R, x + CS / 2, CY + CS + 30, '24 GB', 'an-b', 'c'); sz.inner.style.fontSize = '28px';
        var q = K.label(R, x + CS / 2, CY + CS / 2 + 48, '?', 'an-b c-mod', 'c'); q.inner.style.fontSize = '30px';
        copies.push({ wrap: wrap, cv: cv, chip: chip, sz: sz, q: q, dx: (OX + OS / 2) - (x + CS / 2), dy: (OY + OS / 2) - (CY + CS / 2) });
      }
      var tot = K.label(R, CX0 + ((NC - 1) * CP + CS) / 2, CY + CS + 110, '', '', 'c'); tot.inner.style.fontSize = '38px';
      var arrow = K.path(st.svg, 'M' + (OX + OS + 14) + ',' + (OY + OS / 2) + ' L' + (CX0 - 20) + ',' + (OY + OS / 2), { color: '--c-mod', width: 3, arrow: true, arrowSize: 16 });

      var wave = 0, cur = -1, anims = [], nShown = 0;
      function bytesTxt(f) {
        var gb = GB * f;
        tBytes.inner.innerHTML = '<span class="an-muted">× 2 bytes =</span> <span class="an-b c-mod" style="font-size:40px">' + Math.round(gb) + ' GB</span>';
      }
      function totTxt(n) { tot.inner.innerHTML = n ? '<span class="an-muted">' + n + ' × 24 GB =</span> <span class="an-b c-mod" style="font-size:52px">' + (n * GB) + ' GB</span>' : ''; }
      function paintAll() {
        paintGrid(cO, OS, vals, cur >= 4 ? 0 : wave, cur >= 4);
        copies.forEach(function (o, k) { paintGrid(o.cv, CS, cvals[k], 1); });
      }
      DL.onTheme(function () { readColours(); paintAll(); });
      function stopAll() { anims.forEach(function (a) { a.stop(); }); anims = []; }
      function placeCopy(o, k, mode) {   // mode: 0 hidden at the original, 1 in its slot, 2 shrunk to a thin add-on
        o.wrap.style.opacity = mode ? 1 : 0;
        o.wrap.style.transform = mode === 0 ? 'translate(' + o.dx + 'px,' + o.dy + 'px) scale(' + (OS / CS) + ')' : mode === 2 ? 'scale(0.2)' : 'none';
      }
      return {
        update: function (s) {
          stopAll(); var prev = cur; cur = s;
          G.style.transform = s >= 3 ? 'none' : 'translateX(' + DXO + 'px)';
          K.vis(tBytes, s >= 1); K.vis(tFrozen, s >= 4);
          if (s === 1 && prev === 0) anims.push(DL.tween(1100, function (p) { bytesTxt(DL.ease(p)); }));
          else bytesTxt(1);
          // fine-tune wave
          if (s === 2 && prev === 1) { wave = 0; anims.push(DL.tween(1500, function (p) { wave = p; paintGrid(cO, OS, vals, wave, false); })); }
          else wave = (s >= 2 && s <= 3) ? 1 : 0;
          paintAll();
          // copies
          K.draw(arrow, s === 3);
          K.vis(tot, s === 3);
          copies.forEach(function (o, k) {
            K.vis(o.chip, s >= 3); K.vis(o.sz, s === 3); K.vis(o.q, s >= 4);
            if (s < 3) { o.wrap.style.transition = 'none'; placeCopy(o, k, 0); }
            else if (s === 3) {
              if (prev === 2) {
                o.wrap.style.transition = 'none'; placeCopy(o, k, 0); K.vis(o.chip, false); K.vis(o.sz, false);
                void o.wrap.offsetWidth;
                (function (o2, k2) {
                  var id = setTimeout(function () {
                    o2.wrap.style.transition = 'transform .9s cubic-bezier(.3,.7,.3,1), opacity .4s'; placeCopy(o2, k2, 1);
                    K.vis(o2.chip, true); K.vis(o2.sz, true); totTxt(k2 + 1);
                  }, 150 + k2 * 330);
                  anims.push({ stop: function () { clearTimeout(id); } });
                })(o, k);
              } else { o.wrap.style.transition = 'transform .9s cubic-bezier(.3,.7,.3,1), opacity .6s'; placeCopy(o, k, 1); }
            } else { o.wrap.style.transition = 'transform .9s cubic-bezier(.3,.7,.3,1), opacity .6s'; placeCopy(o, k, 2); }
          });
          if (s === 3 && prev === 2) totTxt(0); else totTxt(NC);
          if (s === 3 && prev === 2) { // make sure the final state is exact even if timers were cut short
            anims.push({ stop: function () { copies.forEach(function (o, k) { placeCopy(o, k, cur === 3 ? 1 : (cur > 3 ? 2 : 0)); }); } });
          }
        },
        destroy: stopAll
      };
    }
  });
})();
