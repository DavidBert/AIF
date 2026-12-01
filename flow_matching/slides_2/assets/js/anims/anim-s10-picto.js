/* anim-s10-picto: divider 01 pictogram (The backbone, MMDiT). Same look as anim-sdv-picto.js: square design 360,
 * one canvas at 4x, the same stroke widths, one step, loop only with data-autoplay while the slide is active.
 * Picture: a row of text tokens (magenta, top) and a row of image tokens (teal, bottom) joined by ONE attention
 * band (orange). Loop: rest (all connections drawn, tokens in their updated state) · connections fade, tokens go
 * back to their input values · magenta dots travel down (image tokens read the text, they update) · teal dots
 * travel up (text tokens read the image, they update too) · connections back. Token values are illustrative. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var S = 360, DPR = 4, CYCLE = 6200, HOLD0 = 1500;
  var LW = 1.7, LF = 3;
  var NT = 5, NI = 8, TW = 26, TH = 58, NC = 3;
  var TY = 34, IY = S - 34 - TH, BY = 148, BH = 64, BX = 22, BW = S - 44;

  function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function mixc(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  function seg(u, a, b) { return K.clamp((u - a) / (b - a), 0, 1); }
  function ez(p) { return DL.ease(K.clamp(p, 0, 1)); }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  var tg = (S - 2 * 70 - NT * TW) / (NT - 1), ig = (S - 2 * 26 - NI * TW) / (NI - 1);
  function tx(i) { return 70 + i * (TW + tg) + TW / 2; }
  function ix(j) { return 26 + j * (TW + ig) + TW / 2; }
  var r = K.rng('s10-picto');
  function vals(n) { var o = []; for (var i = 0; i < n; i++) { var v = []; for (var c = 0; c < NC; c++) v.push(r()); o.push(v); } return o; }
  var T0 = vals(NT), T1 = vals(NT), I0 = vals(NI), I1 = vals(NI);
  // which connections carry a travelling dot (each image token reads 2 text tokens; each text token reads 2 image tokens)
  var down = [], up = [];
  for (var j = 0; j < NI; j++) down.push([Math.floor(r() * NT), j], [Math.floor(r() * NT), j]);
  for (var i = 0; i < NT; i++) up.push([i, Math.floor(r() * NI)], [i, Math.floor(r() * NI)]);

  K.register('s10-picto', {
    steps: 1,
    size: [S, S],
    captions: null,
    build: function (st, opts) {
      var R = st.root;
      var cv = K.h('canvas', { class: 'an-abs' }, R);
      cv.width = S * DPR; cv.height = S * DPR; cv.style.width = S + 'px'; cv.style.height = S + 'px'; cv.style.left = '0px'; cv.style.top = '0px';
      var g = cv.getContext('2d'), C = {}, u = 0;
      function readColours() { C.t = rgb('--c-cond'); C.i = rgb('--c-xt'); C.m = rgb('--c-mod'); C.bg = rgb('--surface'); }
      readColours();
      function token(x, y, col, v0, v1, k) {
        g.fillStyle = css(mixc(C.bg, col, 0.10)); g.strokeStyle = css(col); g.lineWidth = 2;
        rrect(g, x - TW / 2, y, TW, TH, 6); g.fill(); g.stroke();
        var ch = (TH - 10 - (NC - 1) * 3) / NC;
        for (var c = 0; c < NC; c++) {
          var v = v0[c] + (v1[c] - v0[c]) * k;
          g.fillStyle = css(mixc(C.bg, col, 0.15 + 0.8 * v)); rrect(g, x - TW / 2 + 5, y + 5 + c * (ch + 3), TW - 10, ch, 3); g.fill();
        }
      }
      function lineEnds(i, j) { return [tx(i), TY + TH + 3, ix(j), IY - 3]; }
      function paint() {
        g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, S, S);
        // phases
        var fade = seg(u, 0.30, 0.37), dn = seg(u, 0.40, 0.62), upp = seg(u, 0.64, 0.86), back = ez(seg(u, 0.86, 0.96));
        var la = u < 0.30 ? 1 : (u < 0.40 ? 1 - fade : back);
        var kI = u < 0.30 ? 1 : (u < 0.40 ? 1 - fade : ez(seg(u, 0.55, 0.64)));
        var kT = u < 0.30 ? 1 : (u < 0.40 ? 1 - fade : ez(seg(u, 0.79, 0.88)));
        // attention band
        g.fillStyle = css(C.m, 0.13); g.strokeStyle = css(C.m); g.lineWidth = LF;
        rrect(g, BX, BY, BW, BH, 10); g.fill(); g.stroke();
        // all connections (faint)
        if (la > 0) {
          g.strokeStyle = css(C.m, 0.42 * la); g.lineWidth = LW * 0.7; g.beginPath();
          for (var a = 0; a < NT; a++) for (var b = 0; b < NI; b++) { var e = lineEnds(a, b); g.moveTo(e[0], e[1]); g.lineTo(e[2], e[3]); }
          g.stroke();
        }
        // travelling dots: text -> image (down), then image -> text (up), with their connection drawn
        function travel(list, p, col, dirDown) {
          if (p <= 0 || p >= 1) return;
          list.forEach(function (q, k) {
            var s0 = (k / list.length) * 0.35, pk = ez(K.clamp((p - s0) / 0.65, 0, 1));
            if (pk <= 0) return;
            var e = lineEnds(q[0], q[1]), x0 = dirDown ? e[0] : e[2], y0 = dirDown ? e[1] : e[3], x1 = dirDown ? e[2] : e[0], y1 = dirDown ? e[3] : e[1];
            var x = x0 + (x1 - x0) * pk, y = y0 + (y1 - y0) * pk;
            g.strokeStyle = css(col, 0.55); g.lineWidth = LW; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
            if (pk < 1) { g.fillStyle = css(col); g.beginPath(); g.arc(x, y, 3.6, 0, 6.2832); g.fill(); }
          });
        }
        travel(down, dn, C.t, true);
        travel(up, upp, C.i, false);
        for (var i2 = 0; i2 < NT; i2++) token(tx(i2), TY, C.t, T0[i2], T1[i2], kT);
        for (var j2 = 0; j2 < NI; j2++) token(ix(j2), IY, C.i, I0[j2], I1[j2], kI);
      }
      paint();
      DL.onTheme(function () { readColours(); paint(); });

      var loop = !!opts.autoplay && !K.reduced(), running = false, raf = 0, t0 = null, mo = null;
      function host() { return cv.closest('.slide'); }
      function shouldRun() { var s = host(); return !!s && s.classList.contains('active'); }
      function tick(ts) {
        if (!running) return;
        if (t0 === null) t0 = ts + HOLD0;
        u = ts < t0 ? 0 : ((ts - t0) % CYCLE) / CYCLE; paint();
        raf = requestAnimationFrame(tick);
      }
      function sync() {
        var on = loop && shouldRun();
        if (on === running) return;
        running = on;
        if (on) { t0 = null; raf = requestAnimationFrame(tick); }
        else { cancelAnimationFrame(raf); u = 0; paint(); }
      }
      if (loop) {
        mo = new MutationObserver(sync);
        setTimeout(function () { var s = host(); if (s) mo.observe(s, { attributes: true, attributeFilter: ['class'] }); sync(); }, 0);
      }
      cv._picto = function (v) { running = false; cancelAnimationFrame(raf); u = v; paint(); };
      return {
        update: function () { if (!running) { u = 0; paint(); } },
        destroy: function () { running = false; cancelAnimationFrame(raf); if (mo) mo.disconnect(); }
      };
    }
  });
})();
