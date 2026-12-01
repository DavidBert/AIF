/* anim-s05-hook: a REAL sampling trajectory of SiT-XL/2 (flow matching, 256x256), LAB.md group 1:
 * assets/img/run2/traj_xt_k.jpg = decoded x_t at t = k/8 (k = 0..8), class 281 "tabby cat", seed 0, w = 4,
 * 32 Euler steps (a snapshot every 4 steps). Between two snapshots the big frame cross-fades (display only).
 * Steps: 0 big frame = decoded pure noise (t = 0, blue) · 1 plays the nine real frames (~4 s), ends on the cat
 * (gold) · 2 the strip of the nine frames with their t · 3 the sentence. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 660, N = 9, SRC = 'assets/img/run2/traj_xt_';
  var TL = ['0', '1/8', '1/4', '3/8', '1/2', '5/8', '3/4', '7/8', '1'];
  K.register('s05-hook', {
    steps: 4,
    size: [W, H],
    build: function (st) {
      var R = st.root, BS = 420, BX = (W - BS) / 2, BY = 0;
      var SS = 118, SG = 14, SW = N * SS + (N - 1) * SG, SX = (W - SW) / 2, SY = BS + 22;
      var ims = [], loaded = 0;
      for (var k = 0; k < N; k++) {
        var im = new Image(); im.onload = function () { loaded++; drawBig(cur.u); }; im.src = SRC + k + '.jpg'; ims.push(im);
      }
      /* colours */
      var CN, CT, CD;
      function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
      function readColours() { CN = rgb('--c-noise'); CT = rgb('--c-xt'); CD = rgb('--c-data'); }
      function lerp(a, b, u) { return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * u); }).join(',') + ')'; }
      function colAt(t) { return t <= 0.125 ? lerp(CN, CT, t / 0.125) : t < 0.875 ? lerp(CT, CT, 0) : lerp(CT, CD, (t - 0.875) / 0.125); }
      readColours();

      /* big frame */
      var fr = K.box(R, BX, BY, BS, BS);
      fr.style.cssText += ';border:5px solid var(--c-noise);border-radius:14px;overflow:hidden;background:#000';
      var cv = K.h('canvas', { width: 840, height: 840 }, fr); cv.style.cssText = 'display:block;width:100%;height:100%';
      var g = cv.getContext('2d');
      var cur = { u: 0 };
      function drawBig(u) { // u in [0, 8]
        cur.u = u;
        var i = Math.min(N - 2, Math.floor(u)), f = u - i, a = ims[i], b = ims[i + 1];
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        if (a.complete && a.naturalWidth) { g.globalAlpha = 1; g.drawImage(a, 0, 0, 840, 840); }
        if (f > 0 && b.complete && b.naturalWidth) { g.globalAlpha = f; g.drawImage(b, 0, 0, 840, 840); g.globalAlpha = 1; }
        fr.style.borderColor = colAt(u / 8);
        tl.inner.innerHTML = 't = ' + (u / 8).toFixed(2);
      }
      /* t readout (left of the big frame) and the run label (right) */
      var tl = K.label(R, BX - 40, BY + BS / 2, '', '', 'r');
      tl.inner.style.cssText += ';font:600 44px/1 var(--font-mono);color:var(--c-t)';
      var lab = K.box(R, BX + BS + 36, BY + BS - 132, 330, 132);
      lab.style.cssText += ';font:400 19px/1.4 var(--font-mono);color:var(--muted);display:flex;flex-direction:column;justify-content:flex-end';
      lab.innerHTML = '<div>run 2026-11-21</div><div>SiT-XL/2 (flow matching)</div><div>class "tabby cat"</div><div>32 Euler steps</div>';

      /* strip */
      var cells = [];
      for (var j = 0; j < N; j++) {
        var x = SX + j * (SS + SG), c = K.box(R, x, SY, SS, SS);
        var bc = j === 0 ? 'var(--c-noise)' : j === N - 1 ? 'var(--c-data)' : 'var(--c-xt)';
        c.style.cssText += ';border:3px solid ' + bc + ';border-radius:9px;overflow:hidden;background:#000';
        var im2 = K.h('img', { src: SRC + j + '.jpg', alt: 't = ' + TL[j] }, c); im2.style.cssText = 'display:block;width:100%;height:100%';
        var l = K.label(R, x + SS / 2, SY + SS + 8, 't = ' + TL[j], '', 't');
        l.inner.style.cssText += ';font:400 21px/1.2 var(--font-body);color:var(--c-t)';
        cells.push([c, l]);
      }
      var line = K.box(R, 0, H - 50, W, 50);
      line.style.cssText += ';text-align:center;font:400 34px/50px var(--font-body);color:var(--fg)';
      line.textContent = '32 small steps. At each step a network answers: which way?';

      DL.onTheme(function () { readColours(); drawBig(cur.u); });

      var step = -1, tw = null;
      function setStrip(on, animate) {
        cells.forEach(function (c, j) {
          [c[0], c[1]].forEach(function (e) { e.style.transitionDelay = (on && animate) ? (j * 0.09) + 's' : '0s'; K.vis(e, on); });
        });
      }
      return {
        update: function (s) {
          if (s === step && tw) return;
          if (tw) { tw.stop(); tw = null; }
          var was = step; step = s;
          setStrip(s >= 2, s === 2 && was === 1);
          K.vis(line, s >= 3);
          if (s === 1 && was === 0) {
            drawBig(0);
            tw = DL.tween(4200, function (p) { drawBig(8 * p); }, function () { tw = null; });
          } else drawBig(s >= 1 ? 8 : 0);
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
