/* anim-s44-lora-real: a real style LoRA and DreamBooth, with official images only (MEDIA.md, revision 2026-11-22).
 * Hugging Face blog "(LoRA) Fine-Tuning FLUX.1-dev on Consumer Hardware" (huggingface.co/blog/flux-qlora): the same
 * prompt on base FLUX.1 [dev] and with the rank-4 Alphonse-Mucha LoRA (13 images, 700 steps, file 18,727,592 bytes)
 * vs the 23.8 GB FLUX.1 [dev] checkpoint (FACTS r-lora-real, 41). The two squares have areas in the true ratio of the
 * file sizes (18.7 MB / 23.8 GB). DreamBooth: Ruiz et al. 2022, arXiv:2208.12242, Fig. 1 (CC BY 4.0).
 * Steps: 0 base puppy · 1 + LoRA (wipe) · 2 the fox pair · 3 the numbers · 4 DreamBooth. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 640, M = 'assets/media/r/';
  var IW = 268, IH = 402, IY = 46, G = 14, PG = 40;          // image size, gaps
  var XS = [0, IW + G, 2 * IW + G + PG, 3 * IW + 2 * G + PG]; // puppy base, puppy lora, fox base, fox lora
  var PX = XS[3] + IW + 36, PW = W - PX;                     // numbers panel
  var BIG = 210, SMALL = BIG * Math.sqrt(18727592 / 23.8e9);  // equal-ratio areas (≈ 5.9 px)
  var DBW = W, DBH = Math.round(W * 249 / 900), DBY = 40;     // DreamBooth teaser

  K.register('s44-lora-real', {
    steps: 5,
    size: [W, H],
    captions: [
      'Base FLUX.1 [dev] ignores “alphonse mucha style”',
      'Same prompt, same seed, <b>plus a style LoRA</b>',
      'A new subject: the style carries over',
      'The add-on: <b>18.7 MB</b> next to a <b>23.8 GB</b> model',
      'DreamBooth: a few photos of one subject, then new contexts'
    ],
    build: function (st) {
      var R = st.root;
      var mucha = K.box(R, 0, 0, W, H - 50, 's44r-grp');
      function img(f, x, lora) {
        var e = K.h('img', { src: M + f + '.jpg', class: 'an-abs s44r-img' + (lora ? ' s44r-lora' : ''), alt: f }, mucha);
        K.pos(e, x, IY, IW, IH);
        return e;
      }
      function head(x, html) { return K.label(mucha, x + IW / 2, IY - 22, html, 's44r-head', 'c'); }
      var pb = img('lora-mucha-puppy-base', XS[0]), pl = img('lora-mucha-puppy-lora', XS[1], true);
      var fb = img('lora-mucha-fox-base', XS[2]), fl = img('lora-mucha-fox-lora', XS[3], true);
      var h0 = head(XS[0], '<span class="an-muted">FLUX.1 [dev]</span>'), h1 = head(XS[1], '<span class="c-mod">+ LoRA</span>');
      var h2 = head(XS[2], '<span class="an-muted">FLUX.1 [dev]</span>'), h3 = head(XS[3], '<span class="c-mod">+ LoRA</span>');
      var PY = IY + IH + 30;
      var p1 = K.label(mucha, XS[0] + IW + G / 2, PY, '<span class="c-cond">“a puppy in a pond, alphonse mucha style”</span>', 's44r-prompt', 'c');
      var p2 = K.label(mucha, XS[2] + IW + G / 2, PY, '<span class="c-cond">“Ornate fox with a collar of autumn leaves … alphonse mucha style”</span>', 's44r-prompt', 'c');
      var cap = K.label(mucha, (XS[3] + IW) / 2, PY + 50, '<div class="media-cap" style="margin:0">HF blog · FLUX.1 [dev] + style LoRA</div>', '', 'c');

      // numbers panel
      var nums = K.box(mucha, PX, IY - 6, PW, 160, 's44r-nums');
      nums.innerHTML = '<div class="c-mod s44r-n1">rank 4</div><div class="s44r-n2">13 images</div><div class="s44r-n2">700 steps</div>'
        + '<div class="s44r-n3 an-muted">≈ 41 min, one RTX 4090</div>';
      var SX = PX + 4, SY = IY + 196;
      var big = K.box(mucha, SX, SY, BIG, BIG, 's44r-big');
      var bigl = K.label(mucha, SX + BIG / 2, SY + BIG / 2, '<div class="an-muted s44r-bl">FLUX.1 [dev]<br><b>23.8 GB</b></div>', '', 'c');
      var dot = K.box(mucha, SX + BIG - SMALL - 10, SY + 10, SMALL, SMALL, 's44r-dot');
      var ring = K.box(mucha, SX + BIG - SMALL / 2 - 10 - 22, SY + 10 + SMALL / 2 - 22, 44, 44, 's44r-ring');
      var dotl = K.label(mucha, SX + BIG, SY - 18, '<span class="c-mod an-b s44r-dl">LoRA 18.7 MB</span>', '', 'r');
      var sq = K.label(mucha, SX + BIG / 2, SY + BIG + 22, '<span class="an-muted s44r-sq">areas to scale</span>', '', 'c');

      // DreamBooth
      var db = K.box(R, 0, 0, W, H - 50, 's44r-grp');
      var dbi = K.h('img', { src: M + 'dreambooth-teaser.jpg', class: 'an-abs s44r-db', alt: 'DreamBooth teaser' }, db);
      K.pos(dbi, 0, DBY + 46, DBW, DBH);
      var cut = 240 / 900 * DBW;               // the input photos end at ~x 240 of 900 in the figure
      var dh1 = K.label(db, cut / 2, DBY + 18, '<span class="c-data-ink an-b s44r-dbh">3–5 photos</span>', '', 'c');
      var dh2 = K.label(db, (cut + DBW) / 2, DBY + 18, '<span class="c-mod an-b s44r-dbh">fine-tuned model, new prompts</span>', '', 'c');
      var dcap = K.label(db, W / 2, DBY + 46 + DBH + 34, '<div class="media-cap" style="margin:0">DreamBooth · Ruiz et al. 2022</div>', '', 'c');

      var tw = null, cur = -1;
      function wipe(el, on, now) {
        el.style.transition = now ? 'none' : 'clip-path 1.1s cubic-bezier(.45,.05,.25,1), opacity .4s';
        el.style.clipPath = on ? 'inset(0 0 0 0 round 12px)' : 'inset(0 100% 0 0 round 12px)';
      }
      return {
        update: function (s) {
          var from = cur; cur = s;
          if (tw) { tw.stop(); tw = null; }
          var anim = from === s - 1;            // animate only when stepping forward by one
          K.vis(mucha, s <= 3); K.vis(db, s >= 4);
          K.vis(pb, true); K.vis(h0, true); K.vis(p1, true); K.vis(cap, true);
          wipe(pl, s >= 1, !(anim && s === 1)); K.vis(h1, s >= 1);
          [fb, h2, h3, p2].forEach(function (e) { K.vis(e, s >= 2); });
          wipe(fb, s >= 2, !(anim && s === 2));
          fl.style.transitionDelay = (anim && s === 2) ? '0.6s' : '0s';
          wipe(fl, s >= 2, !(anim && s === 2));
          [nums, big, bigl, dot, dotl, sq].forEach(function (e) { K.vis(e, s >= 3); });
          ring.style.transition = 'none'; ring.style.opacity = 0;
          if (s === 3 && anim) {
            tw = DL.tween(1600, function (p) {
              var q = K.clamp((p - 0.35) / 0.65, 0, 1);
              ring.style.opacity = q > 0 ? (1 - q) : 0;
              ring.style.transform = 'scale(' + (1.6 - 1.2 * q) + ')';
            });
          }
          // DreamBooth: inputs first, then the generated contexts wipe in
          dbi.style.transition = (anim && s === 4) ? 'clip-path 1.3s cubic-bezier(.45,.05,.25,1) .5s' : 'none';
          dbi.style.clipPath = s >= 4 ? 'inset(0 0 0 0)' : 'inset(0 ' + (100 - 100 * cut / DBW) + '% 0 0)';
          K.vis(dh1, s >= 4); K.vis(dh2, s >= 4); K.vis(dcap, s >= 4);
        },
        destroy: function () { if (tw) tw.stop(); }
      };
    }
  });
})();
