/* anim-s01-wants: five official before -> after pairs (assets/media/, see MEDIA.md), in a 2 + 3 mosaic.
 * Every image of a row has the same height; each pair = [before] -> [after] with a 2-3 word label above and a
 * tiny "model · organisation" caption below. Empty slots show a faint frame.
 * Step k shows pairs 0..k; on arrival from k-1 the new pair's "before" fades in, then its "after" cross-fades
 * out of the "before" (display effect only: both images are the official ones).
 * Steps: 0 edit by instruction · 1 follow a layout · 2 fill a hole · 3 enlarge · 4 reuse a subject. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 640, M = 'assets/media/';
  var ROWS = [
    { h: 262, pairs: [
      { f: 'edit-qwenimageedit-penguins', ar: 1.505, lab: 'Edit by instruction', cap: 'Qwen-Image-Edit · Alibaba' },
      { f: 'control-flux1canny-owl', ar: 0.655, lab: 'Follow a layout', cap: 'FLUX.1 Canny [dev] · Black Forest Labs' }] },
    { h: 196, pairs: [
      { f: 'inpaint-sdxlinpaint-tiger', ar: 1, lab: 'Fill a hole', cap: 'SD-XL Inpainting 0.1 · Hugging Face' },
      { f: 'superres-sr3-jaguar', ar: 1, lab: 'Enlarge', cap: 'SR3 · Google Research' },
      { f: 'reference-ominicontrol-clock', ar: 1, lab: 'Reuse a subject', cap: 'OminiControl · NUS' }] }
  ];
  var LAB = 38, CAP = 34, AG = 40, PG = 64, RG = 34;
  K.register('s01-wants', {
    steps: 5,
    size: [W, H],
    build: function (st) {
      var R = st.root, svg = st.svg, pairs = [], y = (H - ROWS.reduce(function (a, r) { return a + LAB + r.h + CAP; }, 0) - RG) / 2;
      ROWS.forEach(function (row) {
        var h = row.h, wid = row.pairs.reduce(function (a, p) { return a + 2 * p.ar * h + AG; }, 0) + (row.pairs.length - 1) * PG, x = (W - wid) / 2;
        row.pairs.forEach(function (p) {
          var w = p.ar * h, P = { d: p };
          function frame(x0, cls) {
            var ph = K.box(R, x0, y + LAB, w, h); // faint placeholder, always there
            ph.style.cssText += ';border:2px solid var(--line);border-radius:12px';
            var fr = K.box(R, x0, y + LAB, w, h, 's01-fr ' + cls);
            fr.style.cssText += ';border-radius:12px;overflow:hidden;border:3px solid ' + (cls === 'after' ? 'var(--c-data)' : 'var(--muted)');
            return fr;
          }
          function img(parent, src) {
            var im = K.h('img', { src: src, alt: '' }, parent);
            im.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;display:block';
            return im;
          }
          P.bf = frame(x, 'before'); img(P.bf, M + p.f + '-before.jpg');
          P.af = frame(x + w + AG, 'after'); img(P.af, M + p.f + '-before.jpg'); P.aim = img(P.af, M + p.f + '-after.jpg');
          P.arrow = K.path(svg, K.line(x + w + 8, y + LAB + h / 2, x + w + AG - 8, y + LAB + h / 2), { color: '--muted', width: 3, arrow: true, arrowSize: 14 });
          var cx = x + w + AG / 2;
          P.lab = K.label(R, cx, y + LAB - 10, p.lab, 'an-display', 'b');
          P.lab.inner.style.cssText += ';font-size:28px;font-weight:600;color:var(--fg)';
          P.cap = K.label(R, cx, y + LAB + h + 8, p.cap, 'media-cap', 't');
          P.cap.inner.style.cssText += ';font-size:20px;margin:0';
          pairs.push(P);
          x += 2 * w + AG + PG;
        });
        y += LAB + h + CAP + RG;
      });

      function setX(P, q) { P.aim.style.opacity = q; P.af.style.borderColor = q > 0.5 ? 'var(--c-data)' : 'var(--muted)'; }
      var cur = -1, tw = null, to = null;
      return {
        update: function (s) {
          if (s === cur) return;
          if (tw) { tw.stop(); tw = null; } if (to) { clearTimeout(to); to = null; }
          var was = cur; cur = s;
          pairs.forEach(function (P, i) {
            var on = i <= s;
            [P.bf, P.af, P.lab, P.cap].forEach(function (e) { K.vis(e, on); });
            K.draw(P.arrow, on);
            setX(P, on ? 1 : 0);
          });
          if (was === s - 1 && s >= 1) { // the new pair: after resolves out of before
            var P = pairs[s]; setX(P, 0);
            to = setTimeout(function () { to = null; tw = DL.tween(1300, function (q) { setX(P, DL.ease(q)); }, function () { tw = null; }); }, 600);
          }
        },
        destroy: function () { if (tw) tw.stop(); if (to) clearTimeout(to); }
      };
    }
  });
})();
