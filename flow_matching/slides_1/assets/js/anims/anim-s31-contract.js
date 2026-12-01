/* anim-s31-contract: the signature of the network.  v_θ(x_t, t, c) has the shape of x_t.
 * x_t at t = 0.4 is computed exactly in the browser (same cat and noise seed as slide 23): x_t = 0.6·x0 + 0.4·x1.
 * The output image is the exact target x1 − x0 (shown ×0.35, grey = 0) standing in for the prediction.
 * Steps: 0 x_t → v_θ → v · 1 the time chip enters · 2 the prompt chip enters
 *        · 3 "same shape" bracket; the box label flips U-Net (2020) → Transformer (today) and rests on Transformer. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 650, T = 0.4, VSC = 0.35;
  K.register('s31-contract', {
    steps: 4,
    size: [W, H],
    captions: [
      'The network takes a noisy image and returns a velocity',
      'It must know the <span class="c-t">time t</span>',
      '… and what to draw: the <span class="c-cond">condition c</span>',
      'Same shape in, same shape out: any architecture with this signature works'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var S = 300, IY = 112, IX = 40, OX = W - 40 - S, CY = IY + S / 2;
      var BW = 300, BH = 260, BX = (W - BW) / 2, BY = CY - BH / 2;
      // input x_t
      var cin = DL.canvas(R, IX, IY, S, '');
      cin.style.border = '5px solid var(--c-xt)'; cin.style.borderRadius = '14px';
      K.label(R, IX + S / 2, IY - 34, '<span class="c-xt" style="font-size:36px">x<sub>t</sub></span>', 'an-b', 'c');
      K.label(R, IX + S / 2, IY + S + 30, 'H × W × C', 'an-mono an-muted', 'c');
      // output v
      var cout = DL.canvas(R, OX, IY, S, '');
      cout.style.border = '5px dashed var(--c-v)'; cout.style.borderRadius = '14px';
      K.label(R, OX + S / 2, IY - 34, '<span class="c-v" style="font-size:36px">v<sub>θ</sub></span>', 'an-b', 'c');
      K.label(R, OX + S / 2, IY + S + 30, 'H × W × C', 'an-mono an-muted', 'c');
      // the model
      var box = K.box(R, BX, BY, BW, BH, '');
      box.style.border = '4px solid var(--c-mod)'; box.style.borderRadius = '22px';
      box.style.background = K.tint('--c-mod', 7);
      K.label(R, BX + BW / 2, BY + 96, '<span class="c-mod" style="font-size:72px">v<sub>θ</sub></span>', 'an-b', 'c');
      // architecture label that flips (clipped window inside the box)
      var win = K.box(R, BX + 10, BY + BH - 78, BW - 20, 56, '');
      win.style.overflow = 'hidden';
      var arch = ['<span>U-Net <span class="an-muted">(2020)</span></span>', '<span>Transformer <span class="an-muted">(today)</span></span>'].map(function (h) {
        var d = K.box(win, 0, 0, BW - 20, 56, '');
        d.style.display = 'flex'; d.style.alignItems = 'center'; d.style.justifyContent = 'center';
        d.style.fontSize = '28px'; d.style.fontWeight = '700'; d.style.transitionDuration = '.6s';
        d.innerHTML = h; return d;
      });
      // main arrows
      var aIn = K.path(svg, K.line(IX + S + 12, CY, BX - 12, CY), { color: '--c-xt', width: 5, arrow: true, arrowSize: 20 });
      var aOut = K.path(svg, K.line(BX + BW + 12, CY, OX - 14, CY), { color: '--c-v', width: 5, arrow: true, arrowSize: 20 });
      // chips
      var CX = (IX + S + BX) / 2;
      function chip(y, html, cvar, w) {
        var c = K.box(R, CX - w / 2, y - 28, w, 56, 'an-tok');
        c.innerHTML = html; c.style.fontSize = '28px';
        c.style.borderColor = 'var(' + cvar + ')'; c.style.borderWidth = '3px';
        c.style.background = K.tint(cvar, 12); c.style.transitionDuration = '.9s';
        return c;
      }
      var tY = IY - 32, pY = IY + S + 34;
      var tChip = chip(tY, '<span class="c-t an-b">t = 0.4</span>', '--c-t', 150);
      var pChip = chip(pY, '<span class="c-cond an-b">"a tabby cat"</span>', '--c-cond', 236);
      var aT = K.path(svg, 'M' + CX + ',' + (tY + 32) + ' C' + CX + ',' + (BY + 50) + ' ' + (BX - 70) + ',' + (BY + 52) + ' ' + (BX - 12) + ',' + (BY + 52),
        { color: '--c-t', width: 4, arrow: true, arrowSize: 18 });
      var aP = K.path(svg, 'M' + CX + ',' + (pY - 32) + ' C' + CX + ',' + (BY + BH - 50) + ' ' + (BX - 70) + ',' + (BY + BH - 52) + ' ' + (BX - 12) + ',' + (BY + BH - 52),
        { color: '--c-cond', width: 4, arrow: true, arrowSize: 18 });
      [aT, aP].forEach(function (p) { p.style.transitionDuration = '.9s'; });
      // same-shape bracket
      var BRY = IY + S + 96;
      var br = K.path(svg, 'M' + (IX + S / 2) + ',' + (IY + S + 58) + ' L' + (IX + S / 2) + ',' + BRY + ' L' + (OX + S / 2) + ',' + BRY + ' L' + (OX + S / 2) + ',' + (IY + S + 58),
        { color: '--muted', width: 3 });
      br.style.transitionDuration = '1.1s';
      var brl = K.label(R, W / 2, BRY + 34, 'same shape', 'an-b an-muted', 'c');

      var img = null, eps = null, vel = null, timer = null;
      DL.cat(function (im) {
        img = im; var n = im.w * im.h * 3;
        eps = DL.noise(n, 'cat-eps'); vel = new Float32Array(n);
        for (var i = 0; i < n; i++) vel[i] = im.px[i] - eps[i];
        DL.paint(cin, im, [[1 - T, eps], [T, im.px]]);
        DL.paintSigned(cout, im, vel, VSC);
      });
      function setArch(k) { // k: -1 none, 0 U-Net, 1 Transformer
        arch.forEach(function (d, i) {
          d.style.opacity = i === k ? 1 : 0;
          d.style.transform = 'translateY(' + (i === k ? 0 : (i < k ? -56 : 56)) + 'px)';
        });
      }
      function slide(c, on) { c.style.opacity = on ? 1 : 0; c.style.transform = 'translateX(' + (on ? 0 : -90) + 'px)'; }
      var cur = -1;
      return {
        update: function (s) {
          if (timer) { clearTimeout(timer); timer = null; }
          K.draw(aIn, true); K.draw(aOut, true);
          aT.style.transitionDelay = (s === 1 && cur === 0) ? '.35s' : '0s';
          aP.style.transitionDelay = (s === 2 && cur === 1) ? '.35s' : '0s';
          slide(tChip, s >= 1); K.draw(aT, s >= 1);
          slide(pChip, s >= 2); K.draw(aP, s >= 2);
          K.draw(br, s >= 3); K.vis(brl, s >= 3);
          if (s === 3 && cur === 2) {
            setArch(0);
            timer = setTimeout(function () { timer = null; setArch(1); }, 1600);
          } else setArch(s >= 3 ? 1 : -1);
          cur = s;
        },
        destroy: function () { if (timer) clearTimeout(timer); }
      };
    }
  });
})();
