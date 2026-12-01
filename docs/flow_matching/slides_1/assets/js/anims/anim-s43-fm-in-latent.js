/* anim-s43-fm-in-latent: flow matching in the latent space. Two rows share the same three boxes E, DiT, D.
 * Train  : image → E → z1 (gold); noise z0 (blue); z_t = (1 − t) z0 + t z1 (teal, t = 0.5) → DiT → v_θ (dashed orange) vs z1 − z0 (green).
 * Sample : z0 → DiT, 32 Euler steps (snapshots every 4 steps) → z1 → D → image.
 * Real files (LAB.md, run 2026-11-21): assets/img/run2/vaepath_lat_{4,0,2}.png, vaepath_v.png (VAE path of cat256.jpg, seed-0 noise);
 * the DiT output is the real SiT-XL/2 prediction at that z_t (assets/js/data/43-fm-in-latent-vpred.js);
 * sampling row: traj_lat_{0..8}.png (class 281, seed 0, w = 4, 32 Euler steps) and the decoded traj_xt_8.jpg.
 * Latents: 4 channels as a 2 × 2 grey grid. Steps: 0 encode · 1 noise + mix · 2 predict vs target · 3 sample · 4 decode · 5 E / D roles */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 640, Q = 116;
  var X = { img: 44, E: 190, z1: 280, z0: 416, zt: 562, M: 708, v: 868, tg: 1044, D: 1190, out: 1280 };
  var EW = 60, MW = 130, R1 = 92, R2 = 392, C1 = R1 + Q / 2, C2 = R2 + Q / 2, BT = 64, BB = R2 + Q + 20, MID = (R1 + Q + R2) / 2;
  var IMG = 'assets/img/run2/';
  K.register('s43-fm-in-latent', {
    steps: 6,
    size: [W, H],
    captions: [
      'Training: encode the image once, <span class="c-data">z<sub>1</sub></span> = E(image)',
      'The same straight line, on latents: <span class="c-xt">z<sub>t</sub></span> = (1 − t) <span class="c-noise">z<sub>0</sub></span> + t <span class="c-data">z<sub>1</sub></span>',
      'The DiT predicts the velocity, the loss compares it with <span class="c-v">z<sub>1</sub> − z<sub>0</sub></span>',
      'Sampling: start from noise, 32 Euler steps of the DiT',
      'Decode once: D turns the final latent into the image',
      'E is used only for training, D only once at the end'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function pic(src, x, y, col, o) {
        o = o || {};
        var i = K.h('img', { class: 'an-abs', src: src, alt: '' }, R); K.pos(i, x, y, Q, Q);
        i.style.border = '4px ' + (o.dash ? 'dashed' : 'solid') + ' var(' + col + ')'; i.style.borderRadius = '10px';
        if (o.pix !== false) i.style.imageRendering = 'pixelated';
        i.style.transition = 'none'; i.style.background = 'var(--surface)';
        return i;
      }
      function lab(x, y, html) { var l = K.label(R, x + Q / 2, y + Q + 28, '<span class="an-b" style="font-size:28px">' + html + '</span>', '', 'c'); return l; }
      function arr(x1, y1, x2, y2, col) { return K.path(svg, K.line(x1, y1, x2, y2), { color: col || '--muted', width: 3.5, arrow: true, arrowSize: 16 }); }
      // ghosts (under the boxes)
      var gz1 = pic(IMG + 'vaepath_lat_4.png', X.z1, R1, '--c-data'), gz0 = pic(IMG + 'vaepath_lat_0.png', X.z0, R1, '--c-noise');
      var gzt = pic(IMG + 'vaepath_lat_2.png', X.zt, R1, '--c-xt');
      var gs0 = pic(IMG + 'traj_lat_8.png', X.tg, R2, '--c-data'), gs8 = pic(IMG + 'traj_lat_8.png', X.tg, R2, '--c-data');
      // the three shared boxes
      var top = st.layer();
      function box(x, w, col, name) {
        K.s('rect', { x: x, y: BT, width: w, height: BB - BT, rx: 14, style: 'fill:' + K.tint(col, 13) + ';stroke:var(' + col + ');stroke-width:3' }, top);
        return K.label(R, x + w / 2, BT - 30, '<span class="an-b an-display" style="font-size:40px;color:var(' + (col === '--muted' ? '--fg' : col) + ')">' + name + '</span>', '', 'c');
      }
      box(X.E, EW, '--muted', 'E'); box(X.M, MW, '--c-mod', 'DiT'); box(X.D, EW, '--muted', 'D');
      var maskE = K.s('rect', { x: X.E - 2, y: MID, width: EW + 4, height: BB - MID + 2, style: 'fill:var(--surface);opacity:.8' }, top);
      var maskD = K.s('rect', { x: X.D - 2, y: BT - 2, width: EW + 4, height: MID - BT + 2, style: 'fill:var(--surface);opacity:.8' }, top);
      var over = st.layer();
      // ---- row 1: train
      var lTrain = K.label(R, X.img, R1 - 40, '<span class="an-b" style="font-size:30px">Train</span>', 'an-muted', 'l');
      var cat = pic('assets/img/cat256.jpg', X.img, R1, '--c-data', { pix: false }), lCat = lab(X.img, R1, '<span class="c-data">image</span>');
      var aCE = arr(X.img + Q + 2, C1, X.E - 4, C1), aEZ = arr(X.E + EW + 2, C1, X.z1 - 4, C1);
      var z1 = pic(IMG + 'vaepath_lat_4.png', X.z1, R1, '--c-data'), lz1 = lab(X.z1, R1, '<span class="c-data">z<sub>1</sub></span>');
      var z0 = pic(IMG + 'vaepath_lat_0.png', X.z0, R1, '--c-noise'), lz0 = lab(X.z0, R1, '<span class="c-noise">z<sub>0</sub></span>');
      var aMix1 = K.path(over, 'M' + (X.z1 + Q / 2) + ',' + (R1 - 6) + ' C' + (X.z1 + Q / 2) + ',' + (R1 - 44) + ' ' + (X.zt + Q / 2 - 20) + ',' + (R1 - 44) + ' ' + (X.zt + Q / 2 - 20) + ',' + (R1 - 8), { color: '--muted', width: 3.5, arrow: true, arrowSize: 16 });
      var aMix0 = arr(X.z0 + Q + 2, C1, X.zt - 4, C1);
      var zt = pic(IMG + 'vaepath_lat_2.png', X.zt, R1, '--c-xt'), lzt = lab(X.zt, R1, '<span class="c-xt">z<sub>t</sub></span> <span class="c-t" style="font-weight:400;font-size:24px">t = 0.5</span>');
      var aIn1 = arr(X.zt + Q + 2, C1, X.M - 4, C1), aOut1 = arr(X.M + MW + 2, C1, X.v - 4, C1, '--c-mod');
      var vp = pic(window.S43_VPRED || IMG + 'vaepath_v.png', X.v, R1, '--c-mod', { dash: true }), lvp = lab(X.v, R1, '<span class="c-mod">v<sub>θ</sub></span>');
      var tg = pic(IMG + 'vaepath_v.png', X.tg, R1, '--c-v'), ltg = lab(X.tg, R1, '<span class="c-v">z<sub>1</sub> − z<sub>0</sub></span>');
      var aLoss = K.path(svg, K.line(X.v + Q + 8, C1, X.tg - 8, C1), { color: '--fg', width: 3, arrow: true, arrowStart: true, arrowSize: 14 });
      var lLoss = K.label(R, (X.v + Q + X.tg) / 2, C1 + 30, '<span style="font-size:24px">loss</span>', '', 'c');
      // ---- row 2: sample
      var lSample = K.label(R, X.img, R2 - 40, '<span class="an-b" style="font-size:30px">Sample</span>', 'an-muted', 'l');
      var s0 = pic(IMG + 'traj_lat_0.png', X.zt, R2, '--c-noise'), ls0 = lab(X.zt, R2, '<span class="c-noise">z<sub>0</sub></span>');
      var aIn2 = arr(X.zt + Q + 2, C2, X.M - 4, C2), aOut2 = arr(X.M + MW + 2, C2, X.v - 4, C2, '--c-mod');
      var frames = [], k;
      for (k = 0; k <= 8; k++) frames.push(pic(IMG + 'traj_lat_' + k + '.png', X.v, R2, k === 0 ? '--c-noise' : k === 8 ? '--c-data' : '--c-xt'));
      var lst = K.label(R, X.v + Q / 2, R2 + Q + 28, '', '', 'c'); lst.style.transition = 'none';
      var loopA = K.path(over, 'M' + (X.v + Q / 2) + ',' + (R2 - 8) + ' C' + (X.v + Q / 2) + ',' + (R2 - 70) + ' ' + (X.zt + Q / 2) + ',' + (R2 - 70) + ' ' + (X.zt + Q / 2) + ',' + (R2 - 10), { color: '--c-mod', width: 3.5, arrow: true, arrowSize: 16 });
      var lLoop = K.label(R, X.M + MW / 2, R2 - 58, '<span class="an-b c-mod" style="font-size:26px;background:var(--surface);padding:0 8px;border-radius:6px">× 32 steps</span>', '', 'c');
      var aS1 = arr(X.v + Q + 2, C2, X.tg - 4, C2);
      var s8 = pic(IMG + 'traj_lat_8.png', X.tg, R2, '--c-data'), ls8 = lab(X.tg, R2, '<span class="c-data">z<sub>1</sub></span>');
      var aZD = arr(X.tg + Q + 2, C2, X.D - 4, C2), aDO = arr(X.D + EW + 2, C2, X.out - 4, C2);
      var out = pic(IMG + 'traj_xt_8.jpg', X.out, R2, '--c-data', { pix: false }), lout = lab(X.out, R2, '<span class="c-data">image</span>');
      var run = K.label(R, W - 16, H - 66, 'run 2026-11-21 · SiT-XL/2 + SD VAE', 'an-mono an-muted', 'r'); run.inner.style.fontSize = '20px';
      // ---- step 5: roles
      var tE = K.label(R, X.z1, C2, '<span style="font-size:28px"><b>E</b>: training only</span>', 'an-muted', 'l');
      var tD = K.label(R, X.out, C1, '<span style="font-size:28px"><b>D</b>: only once,<br>at the end</span>', 'an-muted', 'l');

      function op(el, v) { el.style.opacity = v; }
      function cl(p, a, b) { return K.clamp((p - a) / (b - a), 0, 1); }
      function fly(el, x0, y0, x1, y1, s1, p) { // move a ghost from (x0,y0) size Q to (x1,y1) size s1
        var e = DL.ease(p), s = Q + (s1 - Q) * e;
        K.pos(el, x0 + (x1 - x0) * e + (Q - s) / 2 * (1 - e), y0 + (y1 - y0) * e + (Q - s) / 2 * (1 - e), s, s);
      }
      function render(a1, a2, a3, a4, a5) {
        // step 1: noise + mix
        op(z0, cl(a1, 0, 0.3)); K.vis(lz0, a1 > 0);
        var m = cl(a1, 0.3, 0.8);
        fly(gz1, X.z1, R1, X.zt, R1, Q, m); fly(gz0, X.z0, R1, X.zt, R1, Q, m);
        op(gz1, a1 > 0.3 && a1 < 1 ? 0.7 * (1 - cl(a1, 0.7, 0.9)) : 0); op(gz0, a1 > 0.3 && a1 < 1 ? 0.7 * (1 - cl(a1, 0.7, 0.9)) : 0);
        op(zt, cl(a1, 0.7, 1)); K.vis(lzt, a1 > 0.7);
        K.draw(aMix1, a1 > 0.3); K.draw(aMix0, a1 > 0.3);
        // step 2: predict and compare
        K.draw(aIn1, a2 > 0);
        var g = cl(a2, 0, 0.4);
        K.pos(gzt, X.zt + (X.M + MW / 2 - Q / 2 - X.zt) * DL.ease(g), R1); op(gzt, a2 > 0 && a2 < 0.45 ? 0.8 : 0);
        K.draw(aOut1, a2 > 0.4);
        var r = cl(a2, 0.45, 0.75), vs = 40 + (Q - 40) * DL.ease(r);
        K.pos(vp, X.v, C1 - vs / 2, vs, vs); op(vp, a2 >= 1 ? 1 : (a2 > 0.45 ? r : 0)); K.vis(lvp, a2 > 0.7);
        op(tg, cl(a2, 0.75, 1)); K.vis(ltg, a2 > 0.85); K.draw(aLoss, a2 > 0.85); K.vis(lLoss, a2 > 0.85);
        // step 3: sampling
        K.vis(lSample, a3 > 0); op(s0, cl(a3, 0, 0.12)); K.vis(ls0, a3 > 0);
        K.draw(aIn2, a3 > 0.08); K.draw(aOut2, a3 > 0.12); K.draw(loopA, a3 > 0.12); K.vis(lLoop, a3 > 0.12);
        var f = cl(a3, 0.15, 0.8) * 8, kk = Math.floor(f), fr = f - kk, rest = a3 >= 1;
        frames.forEach(function (im, j) {
          var o = 0;
          if (rest) o = j === 4 ? 1 : 0;
          else if (a3 > 0.15) o = j === kk ? 1 : (j === kk + 1 ? fr : 0);
          if (a3 > 0.88 && !rest) o = j === 8 ? 1 - cl(a3, 0.88, 1) : (j === 4 ? cl(a3, 0.88, 1) : 0);
          op(im, o); im.style.zIndex = j === kk + 1 ? 2 : 1;
        });
        var tshow = rest || a3 > 0.88 ? 4 : Math.min(8, Math.round(f));
        lst.inner.innerHTML = '<span class="an-b c-xt" style="font-size:28px">z<sub>t</sub></span> <span class="c-t" style="font-size:24px">t = ' + String(tshow / 8) + '</span>';
        K.vis(lst, a3 > 0.15);
        var h = cl(a3, 0.8, 0.95);
        fly(gs8, X.v, R2, X.tg, R2, Q, h); op(gs8, a3 > 0.8 && a3 < 0.97 ? 0.85 : 0);
        op(s8, cl(a3, 0.9, 1)); K.vis(ls8, a3 > 0.9); K.draw(aS1, a3 > 0.8);
        // step 4: decode
        K.draw(aZD, a4 > 0);
        var d = cl(a4, 0, 0.45);
        fly(gs0, X.tg, R2, X.D + EW / 2 - 20, C2 - 20, 40, d); op(gs0, a4 > 0 && a4 < 0.45 ? 0.85 : 0);
        K.draw(aDO, a4 > 0.45);
        var o2 = cl(a4, 0.45, 0.9), os = 40 + (Q - 40) * DL.ease(o2);
        K.pos(out, X.out, C2 - os / 2, os, os); op(out, a4 >= 1 ? 1 : (a4 > 0.45 ? o2 : 0)); K.vis(lout, a4 > 0.85);
        // step 5: roles
        maskE.style.opacity = a5 ? 0.8 : 0; maskD.style.opacity = a5 ? 0.8 : 0;
        K.vis(tE, a5); K.vis(tD, a5);
        K.vis(run, true);
      }
      var anim = null, cur = -1, DUR = [0, 1800, 2000, 4200, 1600];
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var v = [1, 2, 3, 4].map(function (k) { return s >= k ? 1 : 0; });
          if (s >= 1 && s <= 4 && cur === s - 1) {
            anim = DL.tween(DUR[s], function (p) { var w = v.slice(); w[s - 1] = p; render(w[0], w[1], w[2], w[3], false); });
          } else render(v[0], v[1], v[2], v[3], s >= 5);
          cur = s;
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
