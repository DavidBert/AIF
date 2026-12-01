/* anim-s38d-act-two: quiz "how would you train Act-Two?".
 * Left: the official Runway Act-One clip (muted, looping; top: driving performance, bottom: three generated characters),
 * the three questions. Right: one published answer, Wan-Animate (Alibaba Tongyi Lab, arXiv:2509.14055), revealed in
 * three clicks: (1) data = ordinary videos of one person, one frame = character image, the clip = target (self-supervised);
 * (2) three conditions enter the DiT: skeleton (ViTPose) added to the noisy latents, character image as an extra frame
 * concatenated in time, face crop -> small latent read by cross-attention (Face Blocks);
 * (3) the trap: face crop and character are the same person -> identity leak; fix: compress the face latent + augment.
 * Runway has not published Act-Two's recipe (FACTS.md r-acttwo). People and token counts are schematic.
 * The video plays only while the slide is active (no test flag in this deck: the frame in screenshots varies).
 * Steps: 0 question · 1 data · 2 conditions · 3 identity leak + fix */
(function () {
  var K = window.AnimKit;
  var W = 1408, H = 680;
  var VID = 'assets/media/r/runway-actone-031-stacked.mp4';
  // right panel geometry
  var FY = 82, FS = 72, FG = 24, FX0 = 719;                      // filmstrip frames
  function fx(i) { return FX0 + i * (FS + FG); }                  // left of frame i
  var CHX = fx(0) + FS / 2;                                       // character image centre x (755)
  var IY = 256, IH = 128;                                         // inputs row
  var DY = 446, DH = 186, DX = 696, DW = 696;                     // DiT block
  var TY = 476, TK = 42, TG = 8;                                  // tokens
  var GX = 712, NG = 3, NX = 888, NN = 6;
  function gx(i) { return GX + i * (TK + TG); }
  function nx(i) { return NX + i * (TK + TG); }
  var SKX = NX + (NN * (TK + TG) - TG) / 2;                       // skeleton centre x, over the noisy tokens
  var FCX = 1306, FCY = 300, FCS = 92;                            // face crop centre / size
  var FBX = 1224, FBW = 156;                                      // face block inside the DiT

  // a person drawn with strokes. pose: arm / leg angles (deg from straight down)
  function person(g, cx, top, h, pose, o) {
    o = o || {};
    var r = h * 0.12, sh = top + 2 * r + h * 0.04, hip = top + h * 0.58, arm = h * 0.34, leg = h * 0.4;
    var col = o.col || '--fg', wd = o.wd || Math.max(2.5, h * 0.05);
    function seg(x1, y1, a, L) {
      var x2 = x1 + Math.sin(a * Math.PI / 180) * L, y2 = y1 + Math.cos(a * Math.PI / 180) * L;
      K.s('line', { x1: x1, y1: y1, x2: x2, y2: y2, style: 'stroke:var(' + col + ');stroke-width:' + wd + ';stroke-linecap:round' }, g);
      if (o.joints) K.s('circle', { cx: x2, cy: y2, r: wd * 1.15, style: 'fill:var(' + col + ')' }, g);
      return [x2, y2];
    }
    var sy = sh + h * 0.02;
    K.s('line', { x1: cx, y1: sh - h * 0.03, x2: cx, y2: hip, style: 'stroke:var(' + col + ');stroke-width:' + wd + ';stroke-linecap:round' }, g);
    var e1 = seg(cx, sy, pose[0], arm * 0.52); seg(e1[0], e1[1], pose[0] + (pose[4] || 0), arm * 0.5);
    var e2 = seg(cx, sy, pose[1], arm * 0.52); seg(e2[0], e2[1], pose[1] - (pose[4] || 0), arm * 0.5);
    seg(cx, hip, pose[2], leg); seg(cx, hip, pose[3], leg);
    if (o.joints) {
      [[cx, sy], [cx, hip]].forEach(function (p) { K.s('circle', { cx: p[0], cy: p[1], r: wd * 1.15, style: 'fill:var(' + col + ')' }, g); });
      K.s('circle', { cx: cx, cy: top + r, r: r, style: 'fill:none;stroke:var(' + col + ');stroke-width:' + wd }, g);
      K.s('circle', { cx: cx - r * 0.38, cy: top + r * 0.9, r: wd * 0.9, style: 'fill:var(' + col + ')' }, g);
      K.s('circle', { cx: cx + r * 0.38, cy: top + r * 0.9, r: wd * 0.9, style: 'fill:var(' + col + ')' }, g);
    } else {
      K.s('circle', { cx: cx, cy: top + r, r: r, style: 'fill:' + K.tint('--c-data', 45) + ';stroke:var(' + col + ');stroke-width:' + wd }, g);
      // hair: same person everywhere
      K.s('path', { d: 'M' + (cx - r) + ',' + (top + r * 1.25) + ' A' + r + ',' + r + ' 0 0 1 ' + (cx + r) + ',' + (top + r * 1.25) +
        ' L' + (cx + r * 1.05) + ',' + (top + r * 2.3) + ' L' + (cx + r * 0.7) + ',' + (top + r * 1.1) + ' L' + (cx - r * 0.7) + ',' + (top + r * 1.1) +
        ' L' + (cx - r * 1.05) + ',' + (top + r * 2.3) + ' Z', style: 'fill:var(--fg)' }, g);
    }
  }
  function face(g, cx, cy, s) {             // a face crop: head, hair, eyes, mouth
    var r = s * 0.36;
    K.s('circle', { cx: cx, cy: cy + s * 0.04, r: r, style: 'fill:' + K.tint('--c-data', 45) + ';stroke:var(--fg);stroke-width:3' }, g);
    K.s('path', { d: 'M' + (cx - r) + ',' + (cy + s * 0.08) + ' A' + r + ',' + r + ' 0 0 1 ' + (cx + r) + ',' + (cy + s * 0.08) +
      ' L' + (cx + r * 1.06) + ',' + (cy + s * 0.42) + ' L' + (cx + r * 0.72) + ',' + (cy - r * 0.35) + ' L' + (cx - r * 0.72) + ',' + (cy - r * 0.35) +
      ' L' + (cx - r * 1.06) + ',' + (cy + s * 0.42) + ' Z', style: 'fill:var(--fg)' }, g);
    K.s('circle', { cx: cx - r * 0.36, cy: cy + s * 0.04, r: 3.2, style: 'fill:var(--fg)' }, g);
    K.s('circle', { cx: cx + r * 0.36, cy: cy + s * 0.04, r: 3.2, style: 'fill:var(--fg)' }, g);
    K.s('path', { d: 'M' + (cx - r * 0.3) + ',' + (cy + r * 0.62) + ' Q' + cx + ',' + (cy + r * 0.85) + ' ' + (cx + r * 0.3) + ',' + (cy + r * 0.62),
      style: 'fill:none;stroke:var(--fg);stroke-width:2.5;stroke-linecap:round' }, g);
  }
  function grp(svg, cls) { var g = K.s('g', { class: cls || '' }, svg); return g; }
  function lab(R, x, y, html, anchor, size, cls) {
    var l = K.label(R, x, y, html, cls || '', anchor || 'c'); l.inner.style.fontSize = (size || 22) + 'px'; return l;
  }

  K.register('s38d-act-two', {
    steps: 4,
    size: [W, H],
    captions: [
      'One actor drives any character: how would you train this?',
      'Data: ordinary videos of one person, no labels',
      'Three conditions enter the DiT, each in its own way',
      'The trap: the face crop leaks the identity; shrink it'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;

      // ---------------- left: the clip
      var vf = K.box(R, 20, 8, 620, 349, '');
      vf.style.cssText += ';border-radius:14px;overflow:hidden;background:#000;border:2px solid var(--line)';
      var v = K.h('video', { src: VID, muted: '', loop: '', autoplay: '', playsinline: '', preload: 'auto' }, vf);
      v.muted = true; v.loop = true; v.playsInline = true;
      v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block';
      function chip(y, txt) {
        var c = K.h('div', { html: txt }, vf);
        c.style.cssText = 'position:absolute;left:10px;top:' + y + 'px;font-size:20px;padding:2px 10px;border-radius:8px;background:rgba(0,0,0,.62);color:#fff';
      }
      chip(8, 'driving performance'); chip(184, 'generated characters');
      var cap = lab(R, 330, 384, 'Runway Act-One (2024), the predecessor; Act-Two (2025) adds body and hands · runway.com', 'c', 17, 'media-cap');
      cap.inner.style.whiteSpace = 'normal'; cap.inner.style.width = '600px'; cap.inner.style.margin = '0';

      var QS = ['Where is the data?', 'What is the condition?', 'What could go wrong?'];
      var qs = QS.map(function (q, i) {
        var y = 456 + i * 64;
        var n = K.box(R, 36, y - 22, 44, 44, 'an-cell'); n.style.cssText += ';border-radius:22px;border:3px solid var(--accent-2);font-family:var(--font-body);font-weight:700;font-size:24px;color:var(--accent-2)';
        n.textContent = String(i + 1);
        var t = lab(R, 96, y, q, 'l', 31, 'an-b');
        return { n: n, t: t };
      });

      // ---------------- right: placeholder "?"
      var ph = K.box(R, DX, 70, DW, 560, 'an-cell');
      ph.style.cssText += ';border:3px dashed var(--line);border-radius:22px;font-family:var(--font-display);font-size:150px;color:var(--line)';
      ph.textContent = '?';

      // ---------------- banner
      var ban1 = lab(R, DX, 18, '<b>One published answer:</b> Wan-Animate (Alibaba, 2025)', 'l', 27);
      var ban2 = lab(R, DX, 50, 'Runway has not published Act-Two’s recipe', 'l', 20, 'an-muted');

      // ---------------- (1) data: one ordinary video of one person
      var POSES = [[-10, 10, -6, 6, 0], [-35, 14, -14, 10, -20], [-70, 20, -20, 16, -30], [-120, 30, -10, 22, 30], [-150, 60, 6, 28, 10]];
      var fr = [], figs = [];
      var lay = st.layer(); lay.style.zIndex = 5;
      POSES.forEach(function (p, i) {
        var b = K.box(R, fx(i), FY, FS, FS, '');
        b.style.cssText += ';border-radius:10px;border:3px solid ' + K.tint('--c-data', 55) + ';background:' + K.tint('--c-data', 8);
        fr.push(b);
        var g = grp(lay); person(g, fx(i) + FS / 2, FY + 8, FS - 14, p, { wd: 3 });
        figs.push(g);
      });
      var f0L = lab(R, CHX, FY + FS + 16, 'character', 'c', 21, 'an-b');
      f0L.inner.style.color = 'var(--c-data-ink)';
      var brk = K.path(svg, 'M' + fx(1) + ',' + (FY + FS + 8) + ' L' + fx(1) + ',' + (FY + FS + 14) + ' L' + (fx(4) + FS) + ',' + (FY + FS + 14) + ' L' + (fx(4) + FS) + ',' + (FY + FS + 8),
        { color: '--c-data', width: 3 });
      var brL = lab(R, (fx(1) + fx(4) + FS) / 2, FY + FS + 30, 'target clip', 'c', 21, 'an-b');
      brL.inner.style.color = 'var(--c-data-ink)';
      var nl1 = lab(R, fx(4) + FS + 22, FY + 24, 'no labels', 'l', 25, 'an-b');
      var nl2 = lab(R, fx(4) + FS + 22, FY + 56, 'self-supervised', 'l', 20, 'an-muted');

      // ---------------- (2) DiT block + tokens
      var dit = K.box(R, DX, DY, DW, DH, '');
      dit.style.cssText += ';border:3px solid var(--c-mod);border-radius:20px;background:' + K.tint('--c-mod', 7);
      var ditL = lab(R, DX + DW / 2, DY + DH - 26, 'DiT <span class="an-muted" style="font-size:20px">(Wan-I2V, 14B)</span>', 'c', 26, 'an-b');
      ditL.inner.querySelector('b'); ditL.inner.style.color = 'var(--c-mod)';
      var gt = [], ntk = [];
      for (var i = 0; i < NG; i++) {
        var b = K.box(R, gx(i), TY, TK, TK, ''); b.style.cssText += ';border:3px solid var(--c-data);border-radius:10px;background:' + K.tint('--c-data', 22);
        gt.push(b);
      }
      var rnd = K.rng('s38d-noise');
      for (i = 0; i < NN; i++) {
        var nb = K.box(R, nx(i), TY, TK, TK, ''); nb.style.cssText += ';border:3px solid var(--c-xt);border-radius:10px;background:' + K.tint('--c-xt', 10 + Math.round(30 * rnd()));
        ntk.push(nb);
      }
      var gL = lab(R, gx(0), TY + TK + 24, 'extra frame, in time', 'l', 20, 'an-b'); gL.inner.style.color = 'var(--c-data-ink)';
      var nL = lab(R, nx(0) + (NN * (TK + TG) - TG) / 2, TY + TK + 24, 'noisy video latents', 'c', 20, 'an-b c-xt');
      var fb = K.box(R, FBX, TY - 4, FBW, 50, 'an-cell');
      fb.style.cssText += ';border:3px dashed var(--c-cond);border-radius:12px;font-family:var(--font-body);font-size:20px;color:var(--c-cond);font-weight:700';
      fb.textContent = 'face blocks';
      var fbL = lab(R, FBX + FBW / 2, TY + TK + 24, 'cross-attention', 'c', 20, 'c-cond');
      // the skeleton's noisy tokens get a magenta tint (added, spatially aligned)

      // ---------------- (2) inputs
      var lay2 = st.layer(); lay2.style.zIndex = 5;
      // character image (gold frame, same person)
      var ch = K.box(R, CHX - 50, IY, 100, IH, '');
      ch.style.cssText += ';border:4px solid var(--c-data);border-radius:12px;background:' + K.tint('--c-data', 10);
      var gCh = grp(lay2); person(gCh, CHX, IY + 10, IH - 18, POSES[0], { wd: 3.5 });
      var chL = lab(R, CHX, IY + IH + 18, 'character image', 'c', 21, 'an-b'); chL.inner.style.color = 'var(--c-data-ink)';
      // skeleton
      var gSk = grp(lay2); person(gSk, SKX, IY + 4, IH - 6, POSES[2], { col: '--c-cond', joints: true, wd: 4 });
      var skL = lab(R, SKX, IY + IH + 18, 'skeleton (ViTPose)', 'c', 21, 'an-b c-cond');
      // face crop
      var fcB = K.box(R, FCX - FCS / 2, FCY - FCS / 2, FCS, FCS, '');
      fcB.style.cssText += ';border:3px solid var(--c-cond);border-radius:12px;background:var(--surface);transform-origin:50% 50%';
      var gFc = grp(lay2); face(gFc, FCX, FCY, FCS);
      gFc.style.transformBox = 'view-box'; gFc.style.transformOrigin = FCX + 'px ' + FCY + 'px';
      var fcL = lab(R, FCX, FCY - FCS / 2 - 18, 'face crop', 'c', 21, 'an-b c-cond');
      // face latent: 2 x 2 cells -> 1 x 3 tiny strip
      var lat = [];
      for (i = 0; i < 4; i++) {
        var c = K.box(R, 0, 0, 10, 10, ''); c.style.cssText += ';border-radius:4px;border:2px solid var(--c-cond)';
        c.style.background = K.tint('--c-cond', 20 + 18 * i);
        lat.push(c);
      }
      function placeLat(small) {
        lat.forEach(function (c, k) {
          if (!small) K.pos(c, FCX - 27 + (k % 2) * 28, FCY + FCS / 2 + 22 + Math.floor(k / 2) * 28, 26, 26);
          else K.pos(c, FCX - 22 + Math.min(k, 2) * 16, FCY + FCS / 2 + 36, 14, 14);
          if (small) K.vis(c, k < 3);
        });
      }
      // arrows (from the clip to the inputs, from the inputs into the DiT)
      var A = {}, aL = st.layer(); aL.style.zIndex = 5;
      A.f0 = K.path(aL, K.line(CHX, FY + FS + 30, CHX, IY - 8), { color: '--c-data', width: 3, arrow: true, arrowSize: 13 });
      A.ch = K.path(aL, K.vcurve(CHX, IY + IH + 34, gx(1) + TK / 2, TY - 8), { color: '--c-data', width: 3, arrow: true, arrowSize: 13 });
      A.sk2 = K.path(aL, K.line(SKX, IY + IH + 34, SKX, TY - 8), { color: '--c-cond', width: 3, arrow: true, arrowSize: 13 });
      A.fl = K.path(aL, K.line(FCX, FCY + FCS / 2 + 80, FCX, TY - 8), { color: '--c-cond', width: 3, arrow: true, arrowSize: 13 });
      var plus = K.box(R, SKX - 17, (IY + IH + 34 + TY) / 2 - 22, 34, 34, 'an-cell');
      plus.style.cssText += ';border-radius:17px;background:var(--c-cond);color:var(--surface);font-family:var(--font-body);font-weight:700;font-size:28px;line-height:1;z-index:7';
      plus.textContent = '+';
      var plusL = lab(R, SKX + 26, (IY + IH + 34 + TY) / 2 - 16, 'added', 'l', 20, 'c-cond');

      // ---------------- (3) identity leak + fix
      var lay3 = st.layer(); lay3.style.zIndex = 6;
      var leak = K.path(lay3, 'M' + (CHX + 30) + ',' + (IY + 18) + ' C' + (CHX + 160) + ',' + (IY - 70) + ' ' + (FCX - 200) + ',' + (IY - 70) + ' ' + (FCX - FCS / 2 - 8) + ',' + (FCY - 14),
        { color: '--neg', width: 3.5, dashed: '9 7', arrow: true, arrowStart: true, arrowSize: 14 });
      var warn = K.box(R, 0, 0, 10, 10, '');
      warn.style.cssText = 'position:absolute;left:' + (CHX + 84) + 'px;top:' + (IY - 50) + 'px;display:flex;align-items:center;gap:10px;padding:4px 14px 4px 10px;border-radius:12px;border:3px solid var(--neg);background:' + K.tint('--neg', 12) + ';font-size:22px;font-weight:700;color:var(--neg);white-space:nowrap;width:auto;height:auto;z-index:7';
      warn.innerHTML = '<svg width="30" height="27" viewBox="0 0 30 27"><path d="M15 2 L28 25 L2 25 Z" style="fill:var(--neg)"/><rect x="13.6" y="9" width="2.8" height="9" style="fill:var(--surface)"/><rect x="13.6" y="20" width="2.8" height="2.8" style="fill:var(--surface)"/></svg>same person: copies the face';
      var fix = lab(R, FCX, FCY - FCS / 2 - 18, 'tiny latent + jitter', 'c', 20, 'an-b');
      fix.inner.style.cssText += ';color:var(--pos);background:' + K.tint('--pos', 12) + ';border:2px solid var(--pos);border-radius:10px;padding:2px 10px';

      // ---------------- video: play only while the slide is active
      var slide = null, mo = null, last = -1;
      function sync() {
        if (!slide) slide = R.closest('.slide');
        var on = !slide || slide.classList.contains('active');
        if (on) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else if (!v.paused) v.pause();
      }
      setTimeout(function () {
        slide = R.closest('.slide');
        if (slide && window.MutationObserver) { mo = new MutationObserver(sync); mo.observe(slide, { attributes: true, attributeFilter: ['class'] }); }
        sync();
      }, 0);

      function delay(els, d) { els.forEach(function (e) { if (e) e.style.transitionDelay = d + 's'; }); }

      return {
        destroy: function () { if (mo) mo.disconnect(); v.pause(); },
        update: function (s) {
          var fwd = s === last + 1; last = s;
          sync();
          qs.forEach(function (q, i) {
            var done = s >= i + 1, cur = s === i + 1;
            q.n.style.background = done ? 'var(--accent-2)' : 'transparent';
            q.n.style.color = done ? 'var(--surface)' : 'var(--accent-2)';
            q.t.inner.style.color = (s === 0 || cur) ? 'var(--fg)' : 'var(--muted)';
          });
          K.vis(ph, s === 0);
          K.vis(ban1, s >= 1); K.vis(ban2, s >= 1);
          // (1) filmstrip: frames arrive one after the other, then frame 0 becomes the character
          var d1 = s === 1 && fwd;
          fr.forEach(function (b, i) {
            delay([b, figs[i]], d1 ? 0.12 * i : 0);
            K.vis(b, s >= 1); K.vis(figs[i], s >= 1);
            b.style.transform = s >= 1 ? 'none' : 'translateX(-40px)';
            figs[i].style.transform = s >= 1 ? 'none' : 'translateX(-40px)';
          });
          fr[0].style.borderColor = s >= 1 ? 'var(--c-data)' : '';
          fr[0].style.borderWidth = s >= 1 ? '5px' : '3px';
          delay([f0L, brk, brL, nl1, nl2], d1 ? 0.8 : 0);
          K.vis(f0L, s >= 1); K.draw(brk, s >= 1); K.vis(brL, s >= 1); K.vis(nl1, s >= 1); K.vis(nl2, s >= 1);
          delay([nl2], d1 ? 1.2 : 0);
          // (2) conditions
          var on2 = s >= 2, d2 = s === 2 && fwd;
          K.vis(dit, on2); K.vis(ditL, on2);
          delay([A.f0, ch, gCh, chL], d2 ? 0.2 : 0);
          delay([gSk, skL], d2 ? 0.5 : 0);
          delay([fcB, gFc, fcL], d2 ? 0.8 : 0);
          delay([A.ch, A.sk2, plus, plusL, A.fl, fb, fbL].concat(lat), d2 ? 1.3 : 0);
          delay(gt.concat(ntk, [gL, nL]), d2 ? 0.1 : 0);
          [A.f0, A.ch, A.sk2, A.fl].forEach(function (p) { K.draw(p, on2); });
          [ch, gCh, chL, gSk, skL, fcB, gFc, plus, plusL, fb, fbL, gL, nL].forEach(function (e) { K.vis(e, on2); });
          gt.forEach(function (b, i) { K.vis(b, on2); b.style.transform = on2 ? 'none' : 'translateY(-30px)'; });
          ntk.forEach(function (b, i) {
            K.vis(b, on2);
            b.style.borderColor = on2 ? 'var(--c-xt)' : '';
            b.style.boxShadow = on2 ? 'inset 0 0 0 4px ' + K.tint('--c-cond', 45) : 'none';
          });
          // (3) leak, then the fix: the face crop shrinks, its latent becomes a tiny 1D strip, jittered
          var on3 = s >= 3, d3 = s === 3 && fwd;
          delay([leak, warn], 0);
          K.draw(leak, on3); K.vis(warn, on3);
          var dF = d3 ? 1.3 : 0;
          delay([fcB, gFc].concat(lat), on3 ? dF : (d2 ? 0.8 : 0)); delay([fix], dF);
          lat.forEach(function (c) { c.style.transitionDelay = (on3 ? dF : (d2 ? 1.3 : 0)) + 's'; });
          placeLat(on3);
          lat.forEach(function (c, k) { K.vis(c, on2 && (!on3 || k < 3)); });
          fcB.style.transform = on3 ? 'scale(.62)' : 'none';
          gFc.style.transform = on3 ? 'scale(.62)' : 'none';
          gFc.style.filter = on3 ? 'brightness(1.12) contrast(1.3) saturate(1.5)' : 'none';
          fcB.style.background = on3 ? K.tint('--c-cond', 14) : 'var(--surface)';
          K.vis(fix, on3); K.vis(fcL, on2 && !on3);
        }
      };
    }
  });
})();
