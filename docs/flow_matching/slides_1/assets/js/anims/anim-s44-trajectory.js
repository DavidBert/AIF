/* anim-s44-trajectory: a real SiT-XL/2 trajectory (run 2026-11-21, class 281, seed 0, w = 4, 32 Euler steps),
 * snapshots at t = k/8. Row 1: latent z_t (4 channels as grey, traj_lat_k.png). Row 2: decoded D(z_t) (traj_xt_k.jpg).
 * Row 3: decoded guess x1hat = z_t + (1 - t) v (traj_x1hat_k.jpg, k = 0..7, dashed orange = predicted).
 * Steps: 0 row 1 · 1 row 2 (+ decode arrows) · 2 row 3 · 3 dim all but the guesses at t = 0 and t = 3/8 and the final image. */
(function () {
  var K = window.AnimKit;
  var W = 1440, H = 614, S = 140, G = 9, X0 = 104, YT = 18;
  var ROWS = [40, 216, 372];
  var DIR = 'assets/img/run2/';
  var TL = ['t = 0', '1/8', '2/8', '3/8', '4/8', '5/8', '6/8', '7/8', '1'];
  K.register('s44-trajectory', {
    steps: 4,
    size: [W, H],
    captions: [
      'The latent travels from <span class="c-noise">noise</span> to <span class="c-data">data</span> (every 4th of 32 steps)',
      'Decode each latent: the image emerges',
      'The model’s guess of the end: <span class="c-mod">x̂<sub>1</sub></span> = <span class="c-xt">x<sub>t</sub></span> + (1 − t) · <span class="c-v">v<sub>θ</sub></span>',
      'At t = 0 a blurry average; at t = 3/8 almost final'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var cx = function (k) { return X0 + k * (S + G); };
      function frame(k) { return k === 0 ? 'solid var(--c-noise)' : k === 8 ? 'solid var(--c-data)' : 'solid var(--c-xt)'; }
      var tl = TL.map(function (txt, k) { return K.label(R, cx(k) + S / 2, YT, '<span class="c-t an-b" style="font-size:24px">' + txt + '</span>', '', 'c'); });
      var rows = [[], [], []];
      for (var k = 0; k < 9; k++) {
        [['traj_lat_' + k + '.png', 'latent'], ['traj_xt_' + k + '.jpg', 'decoded'], [k < 8 ? 'traj_x1hat_' + k + '.jpg' : null, 'guess']].forEach(function (d, r) {
          if (!d[0]) { rows[r].push(null); return; }
          var im = K.h('img', { class: 'an-abs', src: DIR + d[0], alt: d[1] + ' at t = ' + k + '/8' }, R);
          K.pos(im, cx(k), ROWS[r], S, S);
          im.style.boxSizing = 'border-box'; im.style.borderRadius = '10px';
          im.style.border = '4px ' + (r === 2 ? 'dashed var(--c-mod)' : frame(k));
          if (r === 0) im.style.imageRendering = 'pixelated';
          rows[r].push(im);
        });
      }
      // decode arrows between row 1 and row 2
      var arrows = [];
      for (k = 0; k < 9; k++) {
        var x = cx(k) + S / 2;
        arrows.push(K.path(svg, K.line(x, ROWS[0] + S + 6, x, ROWS[1] - 6), { color: '--muted', width: 2.5, arrow: true, arrowSize: 13 }));
      }
      // row labels (left column)
      var LX = X0 - 16;
      var lab = [
        K.label(R, LX, ROWS[0] + S / 2, '<span class="c-xt an-b" style="font-size:34px">z<sub>t</sub></span><br><span class="an-muted" style="font-size:20px">latent</span>', '', 'r'),
        K.label(R, LX, ROWS[1] + S / 2, '<span class="c-xt an-b" style="font-size:34px">x<sub>t</sub></span><br><span class="an-muted" style="font-size:20px">decoded</span>', '', 'r'),
        K.label(R, LX, ROWS[2] + S / 2, '<span class="c-mod an-b" style="font-size:34px">x̂<sub>1</sub></span><br><span class="an-muted" style="font-size:20px">guess</span>', '', 'r')
      ];
      var dl = K.label(R, LX, (ROWS[0] + S + ROWS[1]) / 2, '<span class="an-muted an-b" style="font-size:24px">D ↓</span>', '', 'r');
      lab.concat([dl]).forEach(function (l) { l.inner.style.textAlign = 'right'; l.inner.style.lineHeight = '1.1'; });
      var run = K.label(R, cx(8) + S, ROWS[2] + S + 30, 'run 2026-11-21 · SiT-XL/2 · class “tabby cat” · w = 4 · 32 Euler steps', 'an-tiny an-muted an-mono', 'r');

      var all = [];
      rows.forEach(function (row) { row.forEach(function (im) { if (im) { im.style.transition = 'opacity .55s, transform .55s'; all.push(im); } }); });
      lab.concat([dl, run]).concat(tl).forEach(function (e) { e.style.transition = 'opacity .5s'; });
      var KEEP = [rows[2][0], rows[2][3], rows[1][8]];
      var cur = -1;
      return function (s) {
        var fwd = s === cur + 1;
        rows.forEach(function (row, r) {
          var on = s >= r, entering = fwd && s === r;
          row.forEach(function (im, k) {
            if (!im) return;
            im.style.transitionDelay = entering ? (0.12 * k) + 's' : '0s';
            K.vis(im, on);
            im.style.transform = on ? 'none' : 'translateX(-18px)';
            im.style.opacity = (s === 3 && KEEP.indexOf(im) < 0) ? '0.16' : '';
          });
          K.vis(lab[r], on);
          lab[r].style.opacity = s === 3 && r === 0 ? '0.3' : '';
        });
        arrows.forEach(function (a, k) {
          a.style.transitionDelay = (fwd && s === 1) ? (0.12 * k) + 's' : '0s';
          K.draw(a, s >= 1); if (s === 3) a.style.opacity = 0.2;
        });
        K.vis(dl, s >= 1); dl.style.opacity = s === 3 ? '0.3' : '';
        tl.forEach(function (l, k) { l.style.opacity = (s === 3 && k !== 0 && k !== 3 && k !== 8) ? '0.3' : ''; });
        K.vis(run, true);
        cur = s;
      };
    }
  });
})();
