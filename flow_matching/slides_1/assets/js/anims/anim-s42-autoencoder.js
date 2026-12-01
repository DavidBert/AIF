/* anim-s42-autoencoder: the autoencoder of latent models, real run on the real cat photo (CC0).
 * Run 2026-11-20: the SD VAE (ft-ema) shipped with facebook/DiT-XL-2-256 (÷8 per side, 4 channels), latent = posterior mean × 0.18215.
 * Files: assets/img/cat256.jpg (input), assets/img/run/vae_c0..c3.png (the 4 latent channels, 32 × 32), assets/img/run/vae_recon.jpg.
 * Numbers: 256·256·3 = 196,608 → 32·32·4 = 4,096 (48× fewer); reconstruction PSNR 27.41 dB.
 * Adapted from ref/anims/anim-vae-run.js (same run, same numbers; fewer labels, larger objects, motion).
 * Steps: 0 the image · 1 encode → 4 channels · 2 decode → reconstruction · 3 the numbers · 4 zoom: still a small image, patches work */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 640;
  var IY = 120, S = 300, CY = IY + S / 2;
  var AX = 50;                                   // input image
  var EX0 = AX + S + 40, EX1 = EX0 + 120;         // encoder trapezoid
  var LG = 18, LC = 152, LW = 2 * LC + LG, LX = EX1 + 40, LY = CY - LW / 2; // latent 2 × 2 grid
  var DX0 = LX + LW + 40, DX1 = DX0 + 120;        // decoder trapezoid
  var BX = DX1 + 40;                              // reconstruction
  var NY = IY + S + 52;                           // numbers row
  var ZOOM = 1.5;
  K.register('s42-autoencoder', {
    steps: 5,
    size: [W, H],
    captions: [
      'Our cat: 256 × 256 pixels, 3 colours',
      'The <b>encoder</b> E shrinks each side by 8 and keeps 4 channels',
      'The <b>decoder</b> D maps the latent back to an image',
      '<b>48×</b> fewer numbers, and the picture is almost unchanged',
      'The latent is still a small image: patches and tokens work unchanged'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function pic(src, x, y, s, col, bw) {
        var i = K.h('img', { class: 'an-abs', src: src, alt: '' }, R); K.pos(i, x, y, s, s);
        i.style.border = (bw || 5) + 'px solid var(' + col + ')'; i.style.borderRadius = '12px'; i.style.transition = 'none';
        return i;
      }
      function trap(x0, x1, narrowRight, letter, word) {
        var g = K.s('g', {}, top), a = 72;
        var pts = narrowRight ? [[x0, IY], [x1, IY + a], [x1, IY + S - a], [x0, IY + S]] : [[x0, IY + a], [x1, IY], [x1, IY + S], [x0, IY + S - a]];
        K.s('polygon', { points: pts.map(function (p) { return p.join(','); }).join(' '), style: 'fill:' + K.tint('--muted', 14) + ';stroke:var(--muted);stroke-width:3;stroke-linejoin:round' }, g);
        var l = K.label(R, (x0 + x1) / 2, CY - 8, '<span class="an-b an-display" style="font-size:56px">' + letter + '</span>', '', 'c');
        var w = K.label(R, (x0 + x1) / 2, IY + S + 26, '<span class="an-muted" style="font-size:24px">' + word + '</span>', '', 'c');
        return { g: g, l: l, w: w };
      }
      // ghosts for the motion
      var gA = pic('assets/img/cat256.jpg', AX, IY, S, '--c-data');
      var gL = K.box(R, LX, LY, LW, LW, ''); gL.style.transition = 'none';
      [0, 1, 2, 3].forEach(function (c) {
        var i = K.h('img', { class: 'an-abs', src: 'assets/img/run/vae_c' + c + '.png', alt: '' }, gL);
        i.style.left = (c % 2) * 51.5 + '%'; i.style.top = Math.floor(c / 2) * 51.5 + '%'; i.style.width = '48.5%'; i.style.height = '48.5%';
        i.style.imageRendering = 'pixelated'; i.style.borderRadius = '6px'; i.style.border = '3px solid var(--c-data)';
      });
      var top = st.layer();
      var A = pic('assets/img/cat256.jpg', AX, IY, S, '--c-data');
      var Al = K.label(R, AX + S / 2, IY - 36, '<span class="an-mono" style="font-size:26px">256 × 256 × 3</span>', '', 'c');
      var E = trap(EX0, EX1, true, 'E', 'encoder');
      var D = trap(DX0, DX1, false, 'D', 'decoder');
      // latent: 4 real channels in a 2 × 2 grid inside one zoomable box
      var LZ = K.box(R, LX, LY, LW, LW, '');
      LZ.style.transformOrigin = '50% 50%';
      var chans = [0, 1, 2, 3].map(function (c) {
        var cell = K.box(LZ, (c % 2) * (LC + LG), Math.floor(c / 2) * (LC + LG), LC, LC, '');
        var i = K.h('img', { class: 'an-abs', src: 'assets/img/run/vae_c' + c + '.png', alt: '' }, cell); K.pos(i, 0, 0, LC, LC);
        i.style.imageRendering = 'pixelated'; i.style.border = '4px solid var(--c-data)'; i.style.borderRadius = '8px';
        // patch-2 grid of the DiT: 16 × 16 patches per channel
        var gr = K.box(cell, 4, 4, LC - 8, LC - 8, '');
        var step = (LC - 8) / 16;
        gr.style.backgroundImage = 'linear-gradient(to right, rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.3) 1px, transparent 1px)';
        gr.style.backgroundSize = step + 'px ' + step + 'px';
        cell.style.transition = 'none'; gr.style.transitionDelay = '.7s';
        return { cell: cell, gr: gr };
      });
      var Ll = K.label(R, LX + LW / 2, IY - 36, '<span class="an-mono" style="font-size:26px">32 × 32 × 4</span>', '', 'c');
      var B = pic('assets/img/run/vae_recon.jpg', BX, IY, S, '--c-data');
      var Bl = K.label(R, BX + S / 2, IY - 36, '<span style="font-size:26px">reconstruction</span>', '', 'c');
      // numbers
      var nA = K.label(R, AX + S / 2, NY + 30, '<span class="an-b an-display" style="font-size:50px">196,608</span><br><span class="an-muted" style="font-size:24px">numbers</span>', '', 'c');
      var nL = K.label(R, LX + LW / 2, NY + 30, '<span class="an-b an-display" style="font-size:50px">4,096</span><br><span class="an-muted" style="font-size:24px">numbers</span>', '', 'c');
      var nR = K.label(R, (EX0 + EX1) / 2, NY + 30, '<span class="an-b an-display c-data" style="font-size:50px">48×</span><br><span class="an-muted" style="font-size:24px">fewer</span>', '', 'c');
      var nB = K.label(R, BX + S / 2, NY + 30, '<span class="an-b an-display" style="font-size:50px">27.41 dB</span><br><span class="an-muted" style="font-size:24px">PSNR</span>', '', 'c');
      [nA, nL, nR, nB].forEach(function (n) { n.inner.style.textAlign = 'center'; n.inner.style.lineHeight = '1.05'; });
      nR.style.transitionDelay = '.25s'; nL.style.transitionDelay = '.5s'; nB.style.transitionDelay = '.75s';
      var run = K.label(R, W - 20, 22, 'run 2026-11-20 · SD VAE (ft-ema)', 'an-mono an-muted', 'r'); run.inner.style.fontSize = '20px';
      var zl = K.label(R, LX + LW / 2 + LW * ZOOM / 2 + 30, CY, '<span style="font-size:28px">2 × 2 patches<br>→ <b>256</b> tokens</span>', '', 'l');
      zl.style.transitionDelay = '.9s';

      var others = [A, Al, E.g, E.l, E.w, D.g, D.l, D.w, B, Bl, nA, nR, nB, run];
      [A, B].forEach(function (i) { i.style.transition = 'opacity .55s'; });
      function lerp(a, b, p) { return a + (b - a) * p; }
      // continuous state: e (encode 0..1), d (decode 0..1); discrete: n numbers, z zoom
      function render(e, d, n, z) {
        // encode: the cat flies into E, the channels come out one by one
        var p = DL.ease(K.clamp(e / 0.45, 0, 1)), gs = lerp(S, 70, p);
        K.pos(gA, null, null, gs, gs);
        gA.style.left = lerp(AX + S / 2, (EX0 + EX1) / 2, p) - gs / 2 + 'px'; gA.style.top = CY - gs / 2 + 'px';
        gA.style.opacity = e > 0 && e < 1 ? 0.85 * (1 - p * p) : 0;
        gA.style.borderWidth = lerp(5, 2, p) + 'px';
        var eOn = e > 0;
        [E.g, E.l, E.w].forEach(function (x) { x.style.opacity = eOn ? 1 : 0; });
        chans.forEach(function (c, k) { c.cell.style.opacity = K.clamp((e - 0.42 - 0.13 * k) / 0.16, 0, 1); });
        Ll.style.opacity = K.clamp((e - 0.8) / 0.2, 0, 1);
        // decode: a copy of the latent flies into D, the reconstruction grows out of it
        var q = DL.ease(K.clamp(d / 0.45, 0, 1)), ls = lerp(LW, 60, q);
        K.pos(gL, lerp(LX + LW / 2, (DX0 + DX1) / 2, q) - ls / 2, CY - ls / 2, ls, ls);
        gL.style.opacity = d > 0 && d < 1 ? 0.85 * (1 - q * q) : 0;
        var dOn = d > 0;
        [D.g, D.l, D.w].forEach(function (x) { x.style.opacity = dOn ? 1 : 0; });
        var r = DL.ease(K.clamp((d - 0.45) / 0.55, 0, 1)), bs = lerp(60, S, r);
        K.pos(B, lerp(DX1 + 30, BX + S / 2, r) - bs / 2, CY - bs / 2, bs, bs);
        B.style.opacity = d >= 1 ? 1 : (d > 0.45 ? r : 0);
        Bl.style.opacity = K.clamp((d - 0.8) / 0.2, 0, 1);
        // numbers
        [nA, nL, nR, nB].forEach(function (x) { K.vis(x, n); });
        // zoom on the latent
        LZ.style.transform = 'scale(' + (z ? ZOOM : 1) + ')';
        others.forEach(function (x) { if (z) x.style.opacity = 0.07; });
        if (z) { Ll.style.opacity = 0; nL.style.opacity = 0; } else { nL.style.opacity = ''; }
        chans.forEach(function (c) { K.vis(c.gr, z); });
        K.vis(zl, z);
        if (!z) [nA, nR, nB, run, Al, A].forEach(function (x) { x.style.opacity = ''; });
        zl.style.transitionDelay = z ? '.9s' : '0s';
        chans.forEach(function (c) { c.gr.style.transitionDelay = z ? '.7s' : '0s'; });
        K.vis(run, e > 0);
      }
      var anim = null, cur = -1;
      var REST = [[0, 0, 0, 0], [1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 1, 0], [1, 1, 1, 1]];
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var r = REST[s];
          if (s === 1 && cur === 0) anim = DL.tween(2000, function (p) { render(p, 0, false, false); });
          else if (s === 2 && cur === 1) anim = DL.tween(1800, function (p) { render(1, p, false, false); });
          else render(r[0], r[1], !!r[2], !!r[3]);
          cur = s;
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
