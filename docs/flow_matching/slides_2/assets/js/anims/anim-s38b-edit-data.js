/* anim-s38b-edit-data: where (source, instruction, target) triplets come from, automatically.
 * Top: one triplet, drawn once: our beagle photo + "turn the dog into a ginger cat" -> our FlowEdit cat (FLUX.1 [dev]).
 * Then three recipes, one column per click, and a fourth recipe (a VLM writes the instruction) on the video pair:
 *   1 compute the condition: Canny (ours, OpenCV 100/200) and depth (ours, Depth Anything V2 Small) from the photo;
 *     the training pair runs condition -> photo (ControlNet: 3M edge-image-caption pairs).
 *   2 two frames of one video, 3 s apart (InstructMove training triplet, Fig. 3(c), cropped; 6M real pairs).
 *   3 the same noise under two prompts: our partial-inversion pair (t0 = 0.10, FLUX.1 [dev]) stands in for
 *     InstructPix2Pix's Prompt-to-Prompt pairs (454,445 examples).
 *   4 a VLM writes the instruction: the real InstructMove instruction for this bird pair.
 * Steps: 0 triplet · 1 condition · 2 video · 3 same noise · 4 VLM instruction. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1440, H = 700;
  var F = 'assets/media/flux/', R_ = 'assets/media/r/';
  var TS = 180, TY = 40;                               // triplet image size / top
  var TSX = 300, CHX = 552, CHW = 330, TTX = 960;      // source x, chip x/w, target x
  var S = 160, IY = 344, GAP = 50;                     // recipe images: size / top
  var BW = 400, BH = Math.round(400 * 147 / 342);      // bird pair (2 frames side by side)
  var C1W = 3 * S + 2 * 30, C2W = BW, C3W = 2 * S + 44;
  var C1 = Math.round((W - (C1W + C2W + C3W + 2 * GAP)) / 2), C2 = C1 + C1W + GAP, C3 = C2 + C2W + GAP;
  var TITY = 278, NUMY = 312;
  var INS = 'Rotate the bird to the left and make its tail visible.';

  K.register('s38b-edit-data', {
    steps: 5,
    size: [W, H],
    captions: [
      'One training example: <span class="c-data">source</span> · <span class="c-cond">instruction</span> · <span class="c-data">target</span>',
      'Compute the <span class="c-cond">condition</span> from any photo: the pair is free',
      'Two frames of one video: real motion, real target',
      'Same noise, two prompts: a generated pair',
      'A <span class="c-mod">VLM</span> looks at the pair and writes the <span class="c-cond">instruction</span>'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function frame(x, y, w, h, col, dashed) {
        var d = K.box(R, x, y, w, h, '');
        d.style.border = '4px ' + (dashed ? 'dashed' : 'solid') + ' var(' + col + ')'; d.style.borderRadius = '12px';
        d.style.overflow = 'hidden'; d.style.background = '#000';
        return d;
      }
      function img(parent, src, alt) { var i = K.h('img', { src: src, alt: alt || '' }, parent); i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; return i; }
      function lab(x, y, html, size, anchor) { var l = K.label(R, x, y, html, '', anchor || 'c'); l.inner.style.fontSize = (size || 24) + 'px'; l.inner.style.lineHeight = '1.2'; return l; }
      function cap(x, y, html) { return lab(x, y, '<div class="media-cap" style="margin:0;line-height:1.2">' + html + '</div>', 17); }
      function sweep(el, p) { var e = -20 + 140 * p; el.style.webkitMaskImage = el.style.maskImage = 'linear-gradient(90deg, #000 ' + (e - 20) + '%, transparent ' + e + '%)'; }

      // ---------------- the triplet (always visible)
      var tY = TY + TS / 2;
      lab(TSX + TS / 2, TY - 22, '<span class="an-b" style="color:var(--c-data-ink)">source</span>', 23);
      var tS = frame(TSX, TY, TS, TS, '--c-data'); img(tS, F + 'inputs_beagle.jpg', 'A beagle puppy on grass');
      cap(TSX + TS / 2, TY + TS + 15, 'photo: Evin Ng / Pexels');
      lab((TSX + TS + CHX) / 2, tY, '<span class="an-muted" style="font-weight:700">+</span>', 40);
      lab(CHX + CHW / 2, TY - 22, '<span class="an-b c-cond">instruction</span>', 23);
      var chip = K.box(R, CHX, tY - 58, CHW, 116, 'an-cell');
      chip.style.cssText += ';border:3px solid var(--c-cond);border-radius:14px;background:' + K.tint('--c-cond', 10) + ';white-space:normal;text-align:center;font-family:var(--font-body);font-size:27px;line-height:1.25;color:var(--c-cond);padding:8px 18px';
      chip.innerHTML = '“turn the dog into a ginger cat”';
      K.path(svg, K.line(CHX + CHW + 10, tY, TTX - 12, tY), { color: '--fg', width: 4, arrow: true, arrowSize: 18 });
      lab(TTX + TS / 2, TY - 22, '<span class="an-b" style="color:var(--c-data-ink)">target</span>', 23);
      var tT = frame(TTX, TY, TS, TS, '--c-data', true); img(tT, F + 'E6_cat_flowedit.jpg', 'The same scene with a ginger cat');
      cap(TTX + TS / 2, TY + TS + 15, 'our run · FLUX.1 [dev]');
      var sep = K.path(svg, K.line(C1, 256, C3 + C3W, 256), { color: '--line', width: 2 });

      function head(x, w, t, n) {
        return [lab(x + w / 2, TITY, '<span class="an-b">' + t + '</span>', 27), lab(x + w / 2, NUMY, n, 22)];
      }
      // ---------------- 1 compute the condition
      var g1 = head(C1, C1W, 'Compute the condition', '<span class="an-muted">ControlNet ·</span> <b>3M</b> <span class="an-muted">pairs</span>');
      var xCa = C1, xDe = C1 + S + 30, xPh = C1 + 2 * (S + 30);
      var fCa = frame(xCa, IY, S, S, '--c-cond'); img(fCa, F + 'derived_beagle_canny.png', 'Canny edges of the beagle photo');
      var fDe = frame(xDe, IY, S, S, '--c-cond'); img(fDe, F + 'derived_beagle_depth.jpg', 'Depth map of the beagle photo');
      var fPh = frame(xPh, IY, S, S, '--c-data'); img(fPh, F + 'inputs_beagle.jpg', 'The beagle photo');
      fPh.style.zIndex = 3;
      [fCa, fDe].forEach(function (f) { f.style.transition = 'opacity .5s'; });
      var lCa = lab(xCa + S / 2, IY + S + 26, '<span class="c-cond an-b">edges</span>', 22);
      var lDe = lab(xDe + S / 2, IY + S + 26, '<span class="c-cond an-b">depth</span>', 22);
      var lPh = lab(xPh + S / 2, IY + S + 26, '<span class="an-b" style="color:var(--c-data-ink)">photo</span>', 22);
      var cCa = cap(xCa + S / 2, IY + S + 64, 'ours:<br>OpenCV Canny');
      var cDe = cap(xDe + S / 2, IY + S + 64, 'ours: Depth<br>Anything V2');
      var cPh = cap(xPh + S / 2, IY + S + 64, 'photo: Evin Ng<br>/ Pexels');
      var a1 = lab(xCa + S + 15, IY + S / 2, '<span class="an-muted">or</span>', 21);
      var a1b = K.path(svg, K.line(xDe + S + 6, IY + S / 2, xPh - 8, IY + S / 2), { color: '--fg', width: 3.5, arrow: true, arrowSize: 16 });
      var els1 = g1.concat([fPh, lCa, lDe, lPh, cCa, cDe, cPh]);

      // ---------------- 2 two frames of one video
      var g2 = head(C2, C2W, 'Two frames of one video', '<span class="an-muted">InstructMove ·</span> <b>6M</b> <span class="an-muted">real pairs</span>');
      var fBi = frame(C2, IY, BW, BH, '--c-data');
      var biA = img(fBi, R_ + 'instructmove-bird.jpg', 'Two video frames of a bird, 3 seconds apart');
      var biB = K.h('div', {}, fBi); biB.style.cssText = 'position:absolute;top:0;bottom:0;right:0;width:50%;background:var(--surface);transition:none';
      var tag1 = lab(C2 + BW / 4, IY + BH - 22, '<span style="background:var(--surface);border-radius:8px;padding:2px 10px;opacity:.92">frame t</span>', 20);
      var tag2 = lab(C2 + 3 * BW / 4, IY + BH - 22, '<span style="background:var(--surface);border-radius:8px;padding:2px 10px;opacity:.92">t + 3 s</span>', 20);
      var cBi = cap(C2 + BW / 2, IY + BH + 22, 'InstructMove, Cao et al. 2025');
      var els2 = g2.concat([fBi, tag1, tag2, cBi]);

      // ---------------- 3 same noise, two prompts
      var g3 = head(C3, C3W, 'Same noise, two prompts', '<span class="an-muted">InstructPix2Pix ·</span> <b>454,445</b> <span class="an-muted">pairs</span>');
      var xA = C3, xB = C3 + S + 44;
      var fA = frame(xA, IY, S, S, '--c-data'); img(fA, F + 'inputs_beagle.jpg', 'The beagle photo');
      var fB = frame(xB, IY, S, S, '--c-data', true); var imB = img(fB, F + 'E5_cat_t0.1_inversion.jpg', 'Edited from the inverted noise: a cat');
      imB.style.transition = 'none';
      var a3 = K.path(svg, K.line(xA + S + 6, IY + S / 2, xB - 8, IY + S / 2), { color: '--fg', width: 3.5, arrow: true, arrowSize: 16 });
      var lA = lab(xA + S / 2, IY + S + 26, '<span class="c-cond an-b">“beagle”</span>', 22);
      var lB = lab(xB + S / 2, IY + S + 26, '<span class="c-cond an-b">“ginger cat”</span>', 22);
      var cA = cap(xA + S / 2, IY + S + 64, 'photo: Evin Ng<br>/ Pexels');
      var cB = cap(xB + S / 2, IY + S + 64, 'our run ·<br>FLUX.1 [dev]');
      var els3 = g3.concat([fA, fB, lA, lB, cA, cB]);

      // ---------------- 4 a VLM writes the instruction (under the video pair)
      var VY = IY + BH + 52;
      var vlm = K.box(R, C2, VY + 6, 84, 58, 'an-cell');
      vlm.style.cssText += ';border:3px dashed var(--c-mod);border-radius:12px;background:' + K.tint('--c-mod', 12) + ';color:var(--c-mod);font-family:var(--font-body);font-weight:700;font-size:24px';
      vlm.textContent = 'VLM';
      var bub = K.box(R, C2 + 110, VY - 4, BW - 110, 82, 'an-cell');
      bub.style.cssText += ';border:3px solid var(--c-cond);border-radius:16px;background:' + K.tint('--c-cond', 10) + ';white-space:normal;text-align:left;justify-content:flex-start;font-family:var(--font-body);font-size:21px;line-height:1.22;color:var(--c-cond);padding:6px 14px';
      var bubT = K.h('span', {}, bub);
      var tail = K.s('path', { d: 'M' + (C2 + 112) + ',' + (VY + 26) + ' L' + (C2 + 90) + ',' + (VY + 35) + ' L' + (C2 + 112) + ',' + (VY + 46) + ' Z', style: 'fill:var(--c-cond);stroke:none' }, svg);
      var aV = K.path(svg, 'M' + (C2 + 42) + ',' + (IY + BH + 6) + ' L' + (C2 + 42) + ',' + (VY + 2), { color: '--c-mod', width: 3, arrow: true, arrowSize: 14, dashed: '6 5' });
      var els4 = [vlm, bub];

      var anim = null, cur = -1;
      function placeCond(p) {   // p = 0: under the photo, 1: in place
        K.pos(fCa, xPh + (xCa - xPh) * p, IY); K.pos(fDe, xPh + (xDe - xPh) * p, IY);
      }
      function setText(n) { bubT.textContent = '“' + INS.slice(0, n) + (n >= INS.length ? '”' : ''); }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var from = cur; cur = s;
          els1.forEach(function (e) { K.vis(e, s >= 1); });
          K.vis(fCa, s >= 1); K.vis(fDe, s >= 1); placeCond(1); fCa.style.opacity = fDe.style.opacity = '';
          K.vis(a1, s >= 1); K.draw(a1b, s >= 1);
          els2.forEach(function (e) { K.vis(e, s >= 2); });
          biB.style.width = '0%';
          els3.forEach(function (e) { K.vis(e, s >= 3); }); K.draw(a3, s >= 3); sweep(imB, 1);
          els4.forEach(function (e) { K.vis(e, s >= 4); }); K.draw(aV, s >= 4); tail.style.opacity = s >= 4 ? 1 : 0;
          setText(INS.length);

          if (s === 1 && from === 0) {
            placeCond(0); K.vis(a1, false); K.draw(a1b, false);
            fCa.style.opacity = 0; fDe.style.opacity = 0;
            anim = DL.tween(1800, function (p) {
              var q = DL.ease(K.clamp((p - 0.2) / 0.55, 0, 1));
              fCa.style.opacity = fDe.style.opacity = q > 0 ? 1 : 0;
              placeCond(q);
              if (p >= 1) { fCa.style.opacity = fDe.style.opacity = ''; K.vis(a1, true); K.draw(a1b, true); }
            });
          } else if (s === 2 && from === 1) {
            biB.style.width = '50%';
            anim = DL.tween(1500, function (p) { biB.style.width = (50 * (1 - DL.ease(K.clamp((p - 0.35) / 0.65, 0, 1)))) + '%'; });
          } else if (s === 3 && from === 2) {
            sweep(imB, 0);
            anim = DL.tween(1600, function (p) { sweep(imB, DL.ease(K.clamp((p - 0.3) / 0.7, 0, 1))); });
          } else if (s === 4 && from === 3) {
            setText(0);
            anim = DL.tween(1700, function (p) { setText(Math.round(INS.length * K.clamp((p - 0.25) / 0.75, 0, 1))); });
          }
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
