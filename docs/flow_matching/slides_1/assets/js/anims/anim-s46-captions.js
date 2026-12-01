/* anim-s46-captions: pre-training data = (image, caption) pairs; web captions are rewritten by a captioner (VLM).
 * Shared three-stage tracker (same geometry on s46, s47, s48): 1 Pre-train · 2 Fine-tune · 3 Align.
 * Image: assets/img/cat256.jpg (CC0 "Chelsea"). Both captions are written by us (illustrative).
 * Steps: 0 image + web caption · 1 the captioner rewrites it (typed) · 2 the pair enters the FM training step · 3 the fact. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 680;

  /* ---- shared tracker (identical code in s46 / s47 / s48) ---- */
  var TR = { names: ['Pre-train', 'Fine-tune', 'Align'],
    scales: ['≈ 1 billion image–text pairs', '≈ 2,000 hand-picked images', '≈ 800 K human choices'],
    cw: 236, ch: 54, gap: 340, y: 6 };
  function tracker(R, svg, cur) {
    var o = { scale: [] };
    TR.names.forEach(function (n, i) {
      var cx = W / 2 + (i - 1) * TR.gap, on = i === cur;
      var b = K.box(R, cx - TR.cw / 2, TR.y, TR.cw, TR.ch, '');
      b.style.cssText += ';display:flex;align-items:center;justify-content:center;gap:10px;border-radius:27px;font-size:28px;' +
        (on ? 'border:3px solid var(--fg);background:' + K.tint('--accent', 20) + ';color:var(--fg);font-weight:700'
            : 'border:2px solid var(--line);color:var(--muted)');
      b.innerHTML = '<span style="font-weight:700">' + (i + 1) + '</span><span>' + n + '</span>';
      var s = K.label(R, cx, TR.y + TR.ch + 12, '<span style="font-size:22px">' + TR.scales[i] + '</span>', 'an-muted', 't');
      s.style.transition = 'opacity .6s';
      o.scale.push(s);
      if (i < 2) {
        var p = K.path(svg, K.line(cx + TR.cw / 2 + 12, TR.y + TR.ch / 2, cx + TR.gap - TR.cw / 2 - 12, TR.y + TR.ch / 2),
          { color: '--muted', width: 2, arrow: true, arrowSize: 12 });
        p.style.opacity = 0.6; p._op = 0.6;
      }
    });
    return o;
  }

  var WEB = 'cute cat pic lol';
  var LONG = 'A close-up photograph of a tabby cat’s face. Green-yellow eyes, a pink nose, ' +
    'white whiskers and striped brown-orange fur. The cat looks slightly to the left; soft, blurred pink background.';

  K.register('s46-captions', {
    steps: 4,
    size: [W, H],
    captions: [
      'Web data: billions of images with short, noisy captions',
      'A vision-language model rewrites every caption in detail',
      'Each pair trains the model: image = <span class="c-data">x<sub>1</sub></span>, caption = <span class="c-cond">c</span>',
      'Better captions, better prompt following'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      var tr = tracker(R, svg, 0);
      K.vis(tr.scale[1], false); K.vis(tr.scale[2], false);

      // image
      var IX = 90, IY = 150, IS = 230;
      var im = K.h('img', { class: 'an-abs', src: 'assets/img/cat256.jpg', alt: 'tabby cat, close-up' }, R);
      K.pos(im, IX, IY, IS, IS);
      im.style.cssText += ';border:4px solid var(--c-data);border-radius:12px;box-sizing:border-box';
      K.label(R, IX + IS / 2, IY - 8, '<span class="c-data an-b" style="font-size:24px">image</span>', '', 'b');

      // web caption under the image
      var web = K.box(R, IX - 10, IY + IS + 22, IS + 20, 54, '');
      web.style.cssText += ';display:flex;flex-direction:column;align-items:center;justify-content:center;border:2px dashed var(--muted);border-radius:10px;text-align:center';
      web.innerHTML = '<span class="an-mono" style="font-size:20px;color:var(--fg)">“' + WEB + '”</span>';
      var webTag = K.label(R, IX + IS / 2, IY + IS + 104, '<span class="an-muted" style="font-size:20px">web caption</span> <span class="tag-ill">illustrative</span>', '', 'c');

      // captioner box
      var VX = 420, VY = 215, VW = 240, VH = 100;
      var vlm = K.box(R, VX, VY, VW, VH, '');
      vlm.style.cssText += ';display:flex;flex-direction:column;align-items:center;justify-content:center;border:3px solid var(--muted);border-radius:14px;background:' + K.tint('--muted', 10);
      vlm.innerHTML = '<span class="an-b" style="font-size:28px">captioner</span><span class="an-muted" style="font-size:22px">vision-language model</span>';
      var aIn = K.path(svg, K.line(IX + IS + 14, VY + VH / 2, VX - 10, VY + VH / 2), { color: '--muted', width: 3, arrow: true });
      var LX = 720, LY = 150, LW = 620, LH = 186;
      var aOut = K.path(svg, K.line(VX + VW + 10, VY + VH / 2, LX - 12, VY + VH / 2), { color: '--muted', width: 3, arrow: true });

      // long caption
      var cap = K.box(R, LX, LY, LW, LH, '');
      cap.style.cssText += ';border:3px solid var(--line);border-radius:14px;padding:16px 22px;font-size:27px;line-height:1.32;color:var(--fg)';
      var capTxt = K.h('span', {}, cap);
      var capTag = K.label(R, LX + LW / 2, LY + LH + 26, '<span class="an-muted" style="font-size:20px">rewritten caption</span> <span class="tag-ill">illustrative</span>', '', 'c');

      // training step
      var TX = 560, TY = 470, TW = 360, TH = 90;
      var tbox = K.box(R, TX, TY, TW, TH, '');
      tbox.style.cssText += ';display:flex;flex-direction:column;align-items:center;justify-content:center;border:3px solid var(--c-mod);border-radius:14px;background:' + K.tint('--c-mod', 12);
      tbox.innerHTML = '<span class="an-b c-mod" style="font-size:28px">one training step</span>' +
        '<span style="font-size:24px"><span class="c-mod">v<sub>θ</sub></span>(<span class="c-xt">x<sub>t</sub></span>, <span class="c-t">t</span>, <span class="c-cond">c</span>)</span>';
      var aImg = K.path(svg, 'M' + (IX + IS + 8) + ',' + (IY + IS - 40) + ' C470,' + (IY + IS - 40) + ' 420,' + (TY + TH / 2) + ' ' + (TX - 10) + ',' + (TY + TH / 2), { color: '--c-data', width: 3.5, arrow: true });
      var lImg = K.label(R, 474, 430, '<span class="c-data an-b" style="font-size:28px">x<sub>1</sub></span>', '', 'c');
      var aCap = K.path(svg, 'M1030,398 C1030,' + (TY + TH / 2) + ' 1010,' + (TY + TH / 2) + ' ' + (TX + TW + 10) + ',' + (TY + TH / 2), { color: '--c-cond', width: 3.5, arrow: true });
      var lCap = K.label(R, 1056, 478, '<span class="c-cond an-b" style="font-size:28px">c</span>', '', 'c');

      // fact
      var fact = K.box(R, 200, 600, W - 400, 0, '');
      fact.style.height = 'auto';
      fact.style.cssText += ';text-align:center;font-size:27px;color:var(--fg)';
      fact.innerHTML = '<b>DALL·E 3</b>: 95 % rewritten captions &nbsp;·&nbsp; <b>SD3</b>: 50 %, by CogVLM';
      // the caption line sits at the very bottom; keep the fact above it
      fact.style.top = '582px';

      [vlm, cap, capTag, tbox, lImg, lCap, fact].forEach(function (e) { e.style.transition = 'opacity .6s, transform .6s, border-color .6s'; });
      var anim = null, cur = -1;
      function setText(n) { capTxt.textContent = LONG.slice(0, n); }
      return {
        update: function (s) {
          if (anim) { anim.stop(); anim = null; }
          var fwd = s === cur + 1; cur = s;
          K.draw(aIn, s >= 1); K.draw(aOut, s >= 1);
          K.vis(vlm, s >= 1); K.vis(cap, s >= 1); K.vis(capTag, s >= 1);
          web.style.opacity = s >= 1 ? 0.45 : 1;
          web.firstChild.style.textDecoration = s >= 1 ? 'line-through' : 'none';
          cap.style.borderColor = s >= 2 ? 'var(--c-cond)' : 'var(--line)';
          K.draw(aImg, s >= 2); K.draw(aCap, s >= 2);
          K.vis(tbox, s >= 2); K.vis(lImg, s >= 2); K.vis(lCap, s >= 2);
          K.vis(fact, s >= 3);
          if (s === 1 && fwd) {
            setText(0);
            anim = DL.tween(2200, function (p) { setText(Math.round(LONG.length * K.clamp((p - 0.15) / 0.85, 0, 1))); });
          } else setText(s >= 1 ? LONG.length : 0);
        },
        destroy: function () { if (anim) anim.stop(); }
      };
    }
  });
})();
