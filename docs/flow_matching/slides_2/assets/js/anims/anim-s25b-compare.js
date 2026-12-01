/* anim-s25b-compare: the same edit by five training-free methods, all on FLUX.1 [dev] (FlowEdit project page, FLUX tab).
 * "A large tiger standing in a swamp" -> "A large lion standing in a swamp". 2 x 3 grid: source, SDEdit (strength 0.75),
 * ODE inversion, RF-Inversion, RF-Edit, FlowEdit. Each result flies out of the source tile into its slot.
 * Verdicts = our reading of the images (FACTS r-inversion). Steps: 0 source · 1 SDEdit · 2 ODE inversion
 * · 3 RF-Inversion + RF-Edit · 4 FlowEdit. */
(function () {
  var K = window.AnimKit;
  var W = 1440, H = 700, S = 244, GX = 70, GY = 78, X0 = (W - (3 * S + 2 * GX)) / 2, Y0 = 58;
  var M = [
    { f: 'source', n: 'source photo', v: 'the tiger to edit', step: 0 },
    { f: 'sdedit', n: 'image-to-image', sub: 's = 0.75', v: 'new pose, tiger face', step: 1 },
    { f: 'odeinv', n: 'ODE inversion', v: 'tiger face, pond changed', step: 2 },
    { f: 'rfinv', n: 'RF-Inversion', v: 'a lioness with a tiger face', step: 3 },
    { f: 'rfedit', n: 'RF-Edit', v: 'a lion, but a new pose', step: 3 },
    { f: 'flowedit', n: 'FlowEdit', v: 'a maned lion, same pose', step: 4 }
  ];
  K.register('s25b-compare', {
    steps: 5,
    size: [W, H],
    captions: null,
    build: function (st) {
      var R = st.root;
      var pr = K.label(R, W / 2, 24, '<span class="c-cond">“A large tiger standing in a swamp”</span> <span class="an-muted">→</span> <span class="c-cond">“A large <b>lion</b> standing in a swamp”</span>', '', 'c');
      pr.inner.style.fontSize = '27px';
      var sx = X0, sy = Y0;
      var cells = M.map(function (m, i) {
        var x = X0 + (i % 3) * (S + GX), y = Y0 + Math.floor(i / 3) * (S + GY);
        var wrap = K.box(R, x, y, S, S + 80, '');
        wrap.style.transformOrigin = '50% 30%'; if (!i) wrap.style.zIndex = 2;
        var im = K.h('img', { src: 'assets/media/r/edit-flux-tiger-' + m.f + '.jpg', alt: m.n }, wrap);
        im.style.cssText = 'position:absolute;left:0;top:0;width:' + S + 'px;height:' + S + 'px;object-fit:cover;border-radius:12px;box-sizing:border-box;border:4px ' + (i ? 'dashed' : 'solid') + ' var(--c-data)';
        var chip = K.h('div', { html: '<b>' + m.n + '</b>' + (m.sub ? ' <span class="an-muted" style="font-size:18px">' + m.sub + '</span>' : '') }, wrap);
        chip.style.cssText = 'position:absolute;left:10px;top:10px;padding:3px 10px;border-radius:8px;background:color-mix(in srgb, var(--surface) 88%, transparent);font-size:21px;line-height:1.3;white-space:nowrap';
        var vd = K.h('div', { html: m.v }, wrap);
        vd.style.cssText = 'position:absolute;left:-30px;right:-30px;top:' + (S + 12) + 'px;text-align:center;font-size:25px;line-height:1.25;' + (i === 5 ? 'font-weight:700;color:var(--fg)' : i === 0 ? 'color:var(--muted)' : 'color:var(--fg)');
        return { w: wrap, dx: sx - x, dy: sy - y, m: m };
      });
      var cap = K.label(R, X0 + 3 * S + 2 * GX + 24, Y0 + 2 * S + GY - 50, '<div class="media-cap" style="margin:0;text-align:left">FlowEdit project page<br>Kulikov et al. 2024<br>all on FLUX.1 [dev]</div>', '', 'l');
      return function (s) {
        cells.forEach(function (c, i) {
          var on = c.m.step <= s;
          c.w.style.transform = on || i === 0 ? 'none' : 'translate(' + c.dx + 'px,' + c.dy + 'px) scale(0.5)';
          c.w.style.transitionDuration = '.8s';
          K.vis(c.w, on);
        });
        K.vis(cap, s >= 1);
      };
    }
  });
})();
