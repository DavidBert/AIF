/* anim-s04-one-recipe: image, video, sound: the same recipe. Each row: noise (left, blue frame) -> long green
 * arrow -> the result (right). The right object starts as a copy of the noise and moves on the straight line
 *   x_t = (1 - t) · noise + t · data       (images / frames: canvas compositing, noise opaque + data at alpha t;
 *                                           sound: bar heights interpolated linearly)
 * over 1.5 s, its frame going blue -> teal -> gold. ILLUSTRATIVE (a straight cross-fade, not a model's trajectory).
 * Steps: 0 the three noise objects · 1 image row · 2 video row (4 frames of one clip) · 3 sound row · 4 the sentence. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 660;
  K.register('s04-one-recipe', {
    steps: 5,
    size: [W, H],
    build: function (st) {
      var R = st.root, OW = 440, AW = 300, G = 30;
      var X0 = (W - (2 * OW + 2 * G + AW)) / 2, LR = X0 + OW, AX0 = LR + G, AX1 = AX0 + AW, RL = AX1 + G;
      var CAP = 30, GAP = 14, TXT = 64;
      var IMG = 180, FW = 160, FH = Math.round(160 * 356 / 640), FG = 6, SW = OW, SH = 112;
      var VH = 2 * FH + FG, VW = 2 * FW + FG;
      var rowsH = [IMG, VH, SH], ys = [], y = 0;
      rowsH.forEach(function (h) { ys.push(y); y += h + CAP + GAP; });
      var oy = (H - TXT - (y - GAP)) / 2; ys = ys.map(function (v) { return v + oy; });

      /* colours */
      var CN, CT, CD;
      function rgb(v) { var t = document.createElement('canvas').getContext('2d'); t.fillStyle = DL.css(v); t.fillRect(0, 0, 1, 1); var d = t.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; }
      function readColours() { CN = rgb('--c-noise'); CT = rgb('--c-xt'); CD = rgb('--c-data'); }
      function colAt(p) { // blue -> teal -> gold along t
        var a = p < 0.5 ? CN : CT, b = p < 0.5 ? CT : CD, u = p < 0.5 ? p * 2 : (p - 0.5) * 2;
        return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * u); }).join(',') + ')';
      }
      readColours();

      /* a picture cell: noise canvas + optional image, painted as (1 - p) noise + p image */
      function noiseCanvas(w, h, seed) {
        var nw = Math.round(w / 2.5), nh = Math.round(h / 2.5), c = document.createElement('canvas'); c.width = nw; c.height = nh;
        var g = c.getContext('2d'), id = g.createImageData(nw, nh), gs = DL.gauss(seed);
        for (var i = 0; i < nw * nh; i++) { for (var k = 0; k < 3; k++) id.data[4 * i + k] = Math.max(0, Math.min(255, Math.round((0.6 * gs() + 1) * 127.5))); id.data[4 * i + 3] = 255; }
        g.putImageData(id, 0, 0); return c;
      }
      function cell(x, y, w, h, nz, src) {
        var fr = K.box(R, x, y, w, h);
        fr.style.cssText += ';border:3px solid var(--c-noise);border-radius:10px;overflow:hidden;background:#000';
        var cv = K.h('canvas', { width: Math.round(w * 2), height: Math.round(h * 2) }, fr);
        cv.style.cssText = 'display:block;width:100%;height:100%';
        var c = { fr: fr, cv: cv, g: cv.getContext('2d'), nz: nz, p: 0, im: null };
        if (src) { c.im = new Image(); c.im.onload = function () { paint(c); }; c.im.src = src; }
        paint(c); return c;
      }
      function paint(c) {
        var g = c.g, w = c.cv.width, h = c.cv.height;
        g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.drawImage(c.nz, 0, 0, w, h);
        if (c.im && c.im.complete && c.im.naturalWidth && c.p > 0) {
          g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = c.p;
          var iw = c.im.naturalWidth, ih = c.im.naturalHeight, ar = w / h, sx = 0, sy = 0, sw = iw, sh = ih;
          if (iw / ih > ar) { sw = ih * ar; sx = (iw - sw) / 2; } else { sh = iw / ar; sy = (ih - sh) / 2; }
          g.drawImage(c.im, sx, sy, sw, sh, 0, 0, w, h); g.globalAlpha = 1;
        }
        if (c.im) c.fr.style.borderColor = colAt(c.p);
      }

      var rows = [];
      /* row 0: image */
      var nzI = noiseCanvas(IMG, IMG, 's04-img');
      cell(LR - IMG, ys[0], IMG, IMG, nzI, null);
      rows.push({ cells: [cell(RL, ys[0], IMG, IMG, nzI, 'assets/media/img/prx-pagoda.jpg')], cap: 'image · PRX · Photoroom', capX: RL, y: ys[0], h: IMG });
      /* row 1: video, 4 frames (2 x 2) of one clip */
      var vc = [];
      for (var f = 0; f < 4; f++) {
        var fx = (f % 2) * (FW + FG), fy = Math.floor(f / 2) * (FH + FG), nz = noiseCanvas(FW, FH, 's04-v' + f);
        cell(LR - VW + fx, ys[1] + fy, FW, FH, nz, null);
        vc.push(cell(RL + fx, ys[1] + fy, FW, FH, nz, 'assets/media/video/frames/raccoon-' + (f + 1) + '.jpg'));
      }
      rows.push({ cells: vc, cap: 'video · LTX-Video · Lightricks (4 frames)', capX: RL, y: ys[1], h: VH });
      /* row 2: sound, noisy bars -> music envelope */
      var NB = 90, pk = (window.MEDIA_PEAKS || {})['music-acestep'] || [], music = [], noise = [], gs = DL.gauss('s04-snd');
      for (var b = 0; b < NB; b++) {
        var a0 = Math.floor(b * pk.length / NB), a1 = Math.max(a0 + 1, Math.floor((b + 1) * pk.length / NB)), m = 0;
        for (var j = a0; j < a1; j++) m = Math.max(m, pk[j] || 0);
        music.push(m); noise.push(Math.min(1, 0.12 + 0.45 * Math.abs(gs())));
      }
      function bars(x, y) {
        var cv = K.h('canvas', { class: 'an-abs' }, R); cv.width = SW * 2; cv.height = SH * 2;
        cv.style.cssText += ';left:' + x + 'px;top:' + y + 'px;width:' + SW + 'px;height:' + SH + 'px';
        var o = { cv: cv, g: cv.getContext('2d'), p: 0, x: x }; o.g.scale(2, 2); return o;
      }
      function paintBars(o, isNoise) {
        var g = o.g, bw = SW / NB; g.clearRect(0, 0, SW, SH); g.fillStyle = isNoise ? colAt(0) : colAt(o.p);
        for (var i = 0; i < NB; i++) {
          var v = isNoise ? noise[i] : (1 - o.p) * noise[i] + o.p * music[i], hh = Math.max(2, v * (SH - 4));
          g.beginPath(); if (g.roundRect) g.roundRect(i * bw + bw * 0.2, SH / 2 - hh / 2, bw * 0.6, hh, 1.5); else g.rect(i * bw + bw * 0.2, SH / 2 - hh / 2, bw * 0.6, hh); g.fill();
        }
      }
      var bl = bars(LR - SW, ys[2]), br = bars(RL, ys[2]);
      rows.push({ bars: br, cap: 'sound · ACE-Step · ACE Studio × StepFun', capX: RL, y: ys[2], h: SH });

      /* arrows, captions */
      var svg = st.layer();
      rows.forEach(function (r, i) {
        var cy = r.y + r.h / 2;
        r.arrow = K.path(svg, K.line(AX0, cy, AX1, cy), { color: '--c-v', width: 5, arrow: true, arrowSize: 22 });
        r.capEl = K.box(R, r.capX, r.y + r.h + 4, OW, CAP - 4);
        r.capEl.style.cssText += ';font:400 21px/28px var(--font-body);color:var(--muted);white-space:nowrap';
        r.capEl.textContent = r.cap;
        r.els = r.cells ? r.cells.map(function (c) { return c.fr; }) : [r.bars.cv];
      });
      var alab = K.label(R, (AX0 + AX1) / 2, rows[0].y + rows[0].h / 2 - 34, 'follow a learned<br>velocity field', '', 'b');
      alab.inner.style.cssText += ';font:600 23px/1.15 var(--font-body);color:var(--c-v);text-align:center';
      var line = K.box(R, 0, H - TXT + 6, W, TXT - 6);
      line.style.cssText += ';text-align:center;font:400 34px/50px var(--font-body);color:var(--fg)';
      line.textContent = 'Start from noise. Follow a learned velocity field.';
      var tag = K.box(R, W - 150, 0, 150, 30); tag.innerHTML = '<span class="tag-ill">illustrative</span>'; tag.style.textAlign = 'right';

      function setRow(r, p) {
        if (r.cells) r.cells.forEach(function (c) { c.p = p; paint(c); });
        else { r.bars.p = p; paintBars(r.bars, false); }
      }
      function repaintAll() { paintBars(bl, true); rows.forEach(function (r) { setRow(r, r.cells ? r.cells[0].p : r.bars.p); }); }
      DL.onTheme(function () { readColours(); repaintAll(); });
      paintBars(bl, true);

      var cur = -1, tw = null, dl = null;
      return {
        update: function (s) {
          if (s === cur && (tw || dl)) return;
          if (tw) { tw.stop(); tw = null; } if (dl) { clearTimeout(dl); dl = null; }
          var was = cur; cur = s;
          rows.forEach(function (r, i) {
            var on = s >= i + 1;
            K.draw(r.arrow, on); r.els.forEach(function (e) { K.vis(e, on); }); K.vis(r.capEl, on);
            setRow(r, on ? 1 : 0);
          });
          K.vis(alab, s >= 1); K.vis(line, s >= 4);
          if (s >= 1 && s <= 3 && s === was + 1 && !K.reduced()) {
            var r = rows[s - 1];
            setRow(r, 0); K.vis(r.capEl, false);
            dl = setTimeout(function () {
              dl = null;
              tw = DL.tween(1500, function (q) { setRow(r, q); }, function () { tw = null; K.vis(r.capEl, true); });
            }, 450);
          }
        },
        destroy: function () { if (tw) tw.stop(); if (dl) clearTimeout(dl); }
      };
    }
  });
})();
