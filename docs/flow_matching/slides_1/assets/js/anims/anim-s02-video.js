/* anim-s02-video: three official text/image-to-video samples, one large and two stacked, muted and looping.
 * The clips play only while the slide is .active (MutationObserver on the section's class) and pause otherwise.
 * play() can be refused (autoplay policy, headless preview): the promise is caught and the poster stays.
 * Steps: 0 the clips · 1 the captions (model · organisation). */
(function () {
  var K = window.AnimKit;
  var W = 1408, H = 640, V = 'assets/media/video/';
  var CLIPS = [
    { f: 'wan22-polar-bear-lava', m: 'Wan2.2', o: 'Alibaba (Wan team)' },
    { f: 'ltx-raccoon', m: 'LTX-Video', o: 'Lightricks' },
    { f: 'mochi-candle', m: 'Mochi 1', o: 'Genmo' }
  ];
  K.register('s02-video', {
    steps: 2,
    size: [W, H],
    build: function (st) {
      var R = st.root, G = 22, C = 44, g2 = 12;
      // big clip (16:9) on the left; two 16:9 clips stacked on the right; heights balance including captions
      var w = (W - G - (C + g2) * 16 / 9) / 3, WB = W - G - w, HB = WB * 9 / 16, h = w * 9 / 16;
      var y0 = (H - (HB + C)) / 2;
      var boxes = [[0, y0, WB, HB], [WB + G, y0, w, h], [WB + G, y0 + h + C + g2, w, h]];
      var vids = [], caps = [];
      CLIPS.forEach(function (c, i) {
        var b = boxes[i];
        var fr = K.box(R, b[0], b[1], b[2], b[3]);
        fr.style.cssText += ';border:4px solid var(--c-data);border-radius:14px;overflow:hidden;background:#000';
        var v = K.h('video', { muted: '', loop: '', playsinline: '', preload: 'auto', poster: V + c.f + '.jpg', src: V + c.f + '.mp4' }, fr);
        v.muted = true; v.defaultMuted = true; v.playsInline = true;
        v.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover';
        vids.push(v);
        var cap = K.box(R, b[0], b[1] + b[3] + 6, b[2], C - 8);
        cap.style.cssText += ';text-align:center;font:400 22px/1.5 var(--font-body);color:var(--muted);white-space:nowrap';
        cap.innerHTML = '<span style="font-weight:600;color:var(--fg)">' + c.m + '</span> · ' + c.o;
        caps.push(cap);
      });
      function sec() { return R.closest('.slide'); }
      function active() { var s = sec(); return !!s && s.classList.contains('active'); }
      function sync() {
        var on = active();
        vids.forEach(function (v) {
          if (on) { if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () { /* refused: the poster stays */ }); } }
          else if (!v.paused) v.pause();
        });
      }
      var mo = null;
      setTimeout(function () {
        var s = sec(); if (!s || !window.MutationObserver) return;
        mo = new MutationObserver(sync);
        mo.observe(s, { attributes: true, attributeFilter: ['class'] });
        sync();
      }, 0);
      return {
        update: function (s) { caps.forEach(function (c) { K.vis(c, s >= 1); }); sync(); },
        destroy: function () { if (mo) mo.disconnect(); vids.forEach(function (v) { v.pause(); }); }
      };
    }
  });
})();
