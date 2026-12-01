/* anim-s35-control-gallery: two official structure-control pairs (control map -> image), large.
 *   edges: FLUX.1 Canny [dev] owl · depth: FLUX.1 Depth [dev] burrow (Black Forest Labs, structural-conditioning.md; MEDIA.md)
 * Each result tile first shows its control map, then the generated image resolves from it (cross-fade with a
 * left-to-right sweep: a visual effect, not the generation process).
 * Steps: 0 the edges pair · 1 the depth pair. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 500;
  var M = 'assets/media/';
  var TH = 370, TY = 52, AG = 56, PG = 70;               // tile height, top, arrow gap, gap between pairs
  var PAIRS = [
    { a: 'control-flux1canny-owl-before.jpg', b: 'control-flux1canny-owl-after.jpg', ar: 350 / 534, lab: 'edges', m: 'FLUX.1 Canny [dev]' },
    { a: 'control-flux1depth-burrow-before.jpg', b: 'control-flux1depth-burrow-after.jpg', ar: 350 / 351, lab: 'depth', m: 'FLUX.1 Depth [dev]' }
  ];
  K.register('s35-control-gallery', {
    steps: 2,
    size: [W, H],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var tot = PAIRS.reduce(function (s, p) { return s + 2 * TH * p.ar + AG; }, 0) + PG;
      var x = (W - tot) / 2, groups = [];
      PAIRS.forEach(function (p, i) {
        var tw = TH * p.ar, g = { els: [], paths: [] };
        var ma = K.h('img', { src: M + p.a, class: 'an-abs', alt: p.lab + ' map' }, R); K.pos(ma, x, TY, tw, TH);
        ma.style.cssText += ';object-fit:cover;border:4px solid var(--c-cond);border-radius:12px;background:#000';
        var rx = x + tw + AG;
        var fr = K.box(R, rx, TY, tw, TH, '');
        fr.style.cssText += ';border:4px solid var(--c-data);border-radius:12px;overflow:hidden;background:#000';
        var under = K.h('img', { src: M + p.a, alt: '' }, fr); under.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
        var res = K.h('img', { src: M + p.b, alt: p.lab + ' result' }, fr); res.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:none';
        g.res = res;
        g.paths.push(K.path(svg, K.line(x + tw + 8, TY + TH / 2, rx - 10, TY + TH / 2), { color: '--c-mod', width: 4, arrow: true, arrowSize: 18 }));
        var lab = K.label(R, x + tw + AG / 2, TY - 26, '<span class="c-cond an-b" style="font-size:28px">' + p.lab + '</span> <span class="an-muted" style="font-size:26px">→ image</span>', '', 'c');
        var cap = K.label(R, x + tw + AG / 2, TY + TH + 30, '<span class="media-cap" style="font-size:20px">' + p.m + ' · Black Forest Labs</span>', '', 'c');
        g.els = [ma, fr, lab, cap];
        groups.push(g);
        x = rx + tw + PG;
      });
      function setReveal(g, p) {
        // sweep: the result is visible left of a soft edge moving from left to right
        var e = -20 + 140 * p;
        g.res.style.webkitMaskImage = g.res.style.maskImage = 'linear-gradient(90deg, #000 ' + (e - 20) + '%, transparent ' + e + '%)';
      }
      var anim = null, cur = -1;
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          groups.forEach(function (g, i) {
            g.els.forEach(function (e) { e.style.transitionDelay = '0s'; K.vis(e, s >= i); });
            g.paths.forEach(function (pa) { K.draw(pa, s >= i); });
            setReveal(g, 1);
          });
          if (s === 1 && from === 0) {
            var g = groups[1];
            setReveal(g, 0);
            anim = DL.tween(1900, function (p) { setReveal(g, DL.ease(K.clamp((p - 0.35) / 0.65, 0, 1))); });
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
