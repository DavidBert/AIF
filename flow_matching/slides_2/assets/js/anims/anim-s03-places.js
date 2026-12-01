/* anim-s03-places: the map of the lecture. ONE diagram for two slides, so the geometry is identical:
 *   slide 03-three-places: data-anim="s03-places" (5 steps)
 *   slide 51-map:          data-anim="s03-places" data-opts='{"map":true}' data-to="3" (4 steps)
 * The sampling pipeline on one line: noise tile (blue) -> x_t -> orange network box v_theta, fed from above by a
 * magenta prompt chip, with a loop arc "x N steps" under it -> final image (gold, the cat photo). Under it a teal
 * trajectory line from t = 0 to t = 1. Three callouts in the three fixed accents:
 *   trajectory (teal, below the line) · input (magenta, top left) · weights (orange, top right).
 * Each place also gets one small object in the diagram when its tools are shown:
 *   trajectory: an open marker at t0 = 0.5 and a thick segment 0.5 -> 1 ("start in the middle")
 *   input: a second magenta chip "image" slides in next to the prompt
 *   weights: a thin bright-orange add-on slab docks inside the network box
 * 03: 0 pipeline (on entering the slide a dot runs t = 0 -> 1 while the image resolves from noise) · 1 trajectory · 2 input · 3 weights
 *     · 4 the three costs.
 * 51: 0 pipeline + the three callout headings · 1 / 2 / 3 tools + cost of each place.
 * The noise -> image cross-fade on the tile is a display effect (illustrative); the diagram is a schematic. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 660;
  /* geometry */
  var PY = 271, TS = 160;                                   // pipeline centre line, tile size
  var NX = 130, IX = 1118;                                  // noise / image tile left edges
  var BX = 594, BW = 220, BY = 196, BH = 150;               // network box
  var LY = 452, LX0 = NX + TS / 2, LX1 = IX + TS / 2;        // trajectory line
  var ACC = ['--c-xt', '--c-cond', '--c-mod'];
  var TEXT = {
    lecture: [
      { h: 'The trajectory', w: 'where we start · what we overwrite', t: ['image-to-image · inversion'], c: 'no training' },
      { h: 'The input', w: 'what the network sees', t: ['masks · small images', 'control maps · references'], c: 'train a conditional model' },
      { h: 'The weights', w: 'what the network is', t: ['LoRA'], c: 'train a small add-on' }],
    map: [
      { h: 'The trajectory', w: 'where we start · what we overwrite', t: ['image-to-image · inversion'], c: 'free' },
      { h: 'The input', w: 'what the network sees', t: ['inpainting · super-resolution · ControlNet', 'in-context editing + KV cache'], c: 'train once' },
      { h: 'The weights', w: 'what the network is', t: ['LoRA · distillation'], c: 'fine-tune' }]
  };

  function build(st, map) {
    var R = st.root, svg = st.svg, T = TEXT[map ? 'map' : 'lecture'];

    /* ---------- tiles ---------- */
    function tile(x, colVar, label, labCls) {
      var fr = K.box(R, x, PY - TS / 2, TS, TS);
      fr.style.cssText += ';border:3px solid var(' + colVar + ');border-radius:12px;overflow:hidden;background:#000';
      var cv = K.h('canvas', { width: 240, height: 240 }, fr);
      cv.style.cssText = 'display:block;width:100%;height:100%';
      var lb = K.label(R, x + TS / 2, PY + TS / 2 + 10, label, labCls, 't');
      lb.inner.style.fontSize = '26px';
      return { fr: fr, cv: cv, g: cv.getContext('2d') };
    }
    var noiseT = tile(NX, '--c-noise', 'noise', 'c-noise');
    var imgT = tile(IX, '--c-data', 'image', 'c-data');
    var nz = document.createElement('canvas'); nz.width = nz.height = 48;
    (function () {
      var g = nz.getContext('2d'), id = g.createImageData(48, 48), gs = DL.gauss('s03-noise');
      for (var p = 0; p < 48 * 48; p++) { for (var c = 0; c < 3; c++) id.data[4 * p + c] = K.clamp(Math.round((0.6 * gs() + 1) * 127.5), 0, 255); id.data[4 * p + 3] = 255; }
      g.putImageData(id, 0, 0);
    })();
    var cat = new Image(), catOk = false, imgP = 1;
    function paintTiles() {
      [noiseT, imgT].forEach(function (t) { t.g.imageSmoothingEnabled = false; t.g.globalAlpha = 1; t.g.drawImage(nz, 0, 0, 240, 240); });
      if (catOk && imgP > 0) { imgT.g.imageSmoothingEnabled = true; imgT.g.globalAlpha = imgP; imgT.g.drawImage(cat, 0, 0, 240, 240); imgT.g.globalAlpha = 1; }
      imgT.fr.style.borderColor = imgP > 0.5 ? 'var(--c-data)' : 'var(--c-noise)';
    }
    cat.onload = function () { catOk = true; paintTiles(); };
    cat.src = 'assets/img/cat256.jpg';
    paintTiles();

    /* ---------- network box, chips, arrows, loop ---------- */
    var box = K.box(R, BX, BY, BW, BH);
    box.style.cssText += ';border:3px solid var(--c-mod);border-radius:16px;background:' + K.tint('--c-mod', 12);
    var bl = K.label(R, BX + BW / 2, BY + BH / 2, '<span class="c-v" style="font:700 54px/1 KaTeX_Main,serif">v</span><span class="c-mod" style="font:italic 36px/1 KaTeX_Math,serif;position:relative;top:12px">θ</span>', '', 'c');
    var slab = K.box(R, BX + BW - 30, BY + 22, 14, BH - 44);   // weights: the add-on (LoRA) slab
    slab.style.cssText += ';border-radius:5px;background:var(--c-mod)';

    function chip(x, y, w, text) {
      var c = K.box(R, x, y, w, 46, 'an-tok');
      c.style.cssText += ';border-color:var(--c-cond);background:' + K.tint('--c-cond', 14) + ';color:var(--c-cond);font-size:22px;font-family:var(--font-body)';
      c.textContent = text; return c;
    }
    var CY = 124, CH = 46;
    var chP = chip(BX + 8, CY, 100, 'prompt');
    var chI = chip(BX + BW - 108, CY, 100, 'image');          // input: the extra condition chip
    var aP = K.path(svg, K.line(BX + 58, CY + CH + 4, BX + 58, BY - 6), { color: '--c-cond', width: 3, arrow: true, arrowSize: 14 });
    var aI = K.path(svg, K.line(BX + BW - 58, CY + CH + 4, BX + BW - 58, BY - 6), { color: '--c-cond', width: 3, arrow: true, arrowSize: 14 });
    var aIn = K.path(svg, K.line(NX + TS + 12, PY, BX - 10, PY), { color: '--c-xt', width: 3, arrow: true, arrowSize: 16 });
    var aOut = K.path(svg, K.line(BX + BW + 10, PY, IX - 12, PY), { color: '--muted', width: 3, arrow: true, arrowSize: 16 });
    var xtl = K.label(R, (NX + TS + BX) / 2, PY - 26, '<span style="font:700 32px KaTeX_Main,serif">x</span><span style="font:italic 22px KaTeX_Math,serif">t</span>', 'c-xt', 'c');
    // loop under the box: out of the right side, back into the left side
    var loop = K.path(svg, 'M' + (BX + BW - 40) + ',' + (BY + BH + 6) + ' C' + (BX + BW - 30) + ',' + (BY + BH + 62) + ' ' + (BX + 30) + ',' + (BY + BH + 62) + ' ' + (BX + 40) + ',' + (BY + BH + 8), { color: '--c-mod', width: 3, arrow: true, arrowSize: 14 });
    var loopL = K.label(R, BX + BW / 2, BY + BH + 58, '× N steps', 'an-tok', 'c');
    loopL.inner.style.cssText += ';position:absolute;border-color:var(--c-mod);color:var(--c-mod);font:600 22px var(--font-body);padding:2px 12px;background:var(--surface)';

    /* ---------- trajectory line ---------- */
    var tl = st.layer();
    var line = K.path(tl, K.line(LX0, LY, LX1, LY), { color: '--c-xt', width: 4 });
    var seg = K.path(tl, K.line((LX0 + LX1) / 2, LY, LX1, LY), { color: '--c-xt', width: 10 });   // trajectory: start in the middle
    seg.style.setProperty('--an-dur', '0.8s');
    var d0 = K.s('circle', { cx: LX0, cy: LY, r: 9, style: 'fill:var(--c-noise)' }, tl);
    var d1 = K.s('circle', { cx: LX1, cy: LY, r: 9, style: 'fill:var(--c-data)' }, tl);
    var mid = K.s('circle', { cx: (LX0 + LX1) / 2, cy: LY, r: 11, style: 'fill:var(--surface);stroke:var(--c-xt);stroke-width:4' }, tl);
    var dot = K.s('circle', { cx: LX1, cy: LY, r: 9, style: 'fill:var(--c-xt);transition:none' }, tl);
    var t0l = K.label(R, LX0, LY + 18, 't = 0', 'an-muted', 't'), t1l = K.label(R, LX1, LY + 18, 't = 1', 'an-muted', 't');
    t0l.inner.style.fontSize = t1l.inner.style.fontSize = '22px';

    /* ---------- callouts ---------- */
    function callout(i, x, y, align) {
      var c = K.h('div', { class: 'an-abs' }, R);
      c.style.cssText += ';left:' + x + 'px;top:' + y + 'px;text-align:' + align + ';' + (align === 'right' ? 'transform:translateX(-100%);' : align === 'center' ? 'transform:translateX(-50%);' : '') + 'white-space:nowrap';
      var col = 'var(' + ACC[i] + ')';
      var o = { el: c };
      o.h = K.h('div', { html: T[i].h }, c); o.h.style.cssText = 'font:600 34px/1.15 var(--font-display);color:' + col;
      o.w = K.h('div', { html: T[i].w }, c); o.w.style.cssText = 'font-size:23px;line-height:1.2;color:var(--muted)';
      o.t = K.h('div', { html: T[i].t.join('<br>') }, c); o.t.style.cssText = 'font-size:25px;line-height:1.2;color:var(--fg);margin-top:4px';
      var cw = K.h('div', null, c); cw.style.cssText = 'margin-top:6px';
      o.c = K.h('span', { html: T[i].c }, cw);
      o.c.style.cssText = 'display:inline-block;font:600 24px/1 var(--font-body);color:' + col + ';border:2px solid ' + col + ';border-radius:999px;padding:4px 14px';
      return o;
    }
    var CO = [callout(0, W / 2, LY + 42, 'center'), callout(1, NX, 0, 'left'), callout(2, IX + TS, 0, 'right')];

    /* ---------- state ---------- */
    function setDot(t) { dot.setAttribute('cx', LX0 + (LX1 - LX0) * t); dot.style.fill = t >= 0.999 ? 'var(--c-data)' : 'var(--c-xt)'; }
    var tw = null, cur = -1, mo = null;
    function stopAll() { if (tw) { tw.stop(); tw = null; } }
    function run() { // the generation run: dot 0 -> 1, image resolves from noise
      stopAll(); setDot(0); imgP = 0; paintTiles();
      tw = DL.tween(2400, function (q) { var e = DL.ease(q); setDot(e); imgP = K.clamp((e - 0.3) / 0.7, 0, 1); paintTiles(); }, function () { tw = null; });
    }
    // the slide is mounted before it is shown: replay the run when it becomes active on step 0
    setTimeout(function () {
      var sec = st.root.closest('.slide'); if (map || !sec || !window.MutationObserver) return;
      var wasOn = sec.classList.contains('active');
      mo = new MutationObserver(function () { var on = sec.classList.contains('active'); if (on && !wasOn && cur === 0) run(); wasOn = on; });
      mo.observe(sec, { attributes: true, attributeFilter: ['class'] });
    }, 0);
    return {
      update: function (s) {
        if (s === cur) return;
        stopAll();
        var was = cur; cur = s;
        // what is shown for each place: head (callout header), tools (+ object in the diagram), cost
        var head = [], tools = [], cost = [], emph = -1;
        for (var i = 0; i < 3; i++) {
          if (map) { head[i] = true; tools[i] = s >= i + 1; cost[i] = s >= i + 1; }
          else { head[i] = s >= i + 1; tools[i] = s >= i + 1; cost[i] = s >= 4; }
        }
        if (s >= 1 && s <= 3) emph = s - 1;
        CO.forEach(function (o, i) { K.vis(o.el, head[i]); K.vis(o.h, head[i]); K.vis(o.w, head[i]); K.vis(o.t, tools[i]); K.vis(o.c, cost[i]); });
        // trajectory object
        K.draw(seg, tools[0]); K.vis(mid, tools[0]);
        line.style.strokeWidth = emph === 0 ? 6 : 4;
        // input object: the extra chip slides in from the right
        K.vis(chI, tools[1]); chI.style.transform = tools[1] ? 'none' : 'translateX(90px)';
        K.draw(aI, tools[1]);
        [chP, chI].forEach(function (c) { c.style.boxShadow = emph === 1 ? '0 0 0 6px ' + K.tint('--c-cond', 30) : 'none'; });
        // weights object: the add-on slab docks inside the box
        K.vis(slab, tools[2]); slab.style.transform = tools[2] ? 'none' : 'translateX(70px)';
        box.style.borderWidth = emph === 2 ? '5px' : '3px';
        box.style.boxShadow = emph === 2 ? '0 0 0 7px ' + K.tint('--c-mod', 25) : 'none';
        // the generation run on step 0 of the lecture slide: dot 0 -> 1, image resolves from noise
        setDot(1); imgP = 1; paintTiles(); // rest; the run plays only when the slide is entered on step 0
      },
      destroy: function () { stopAll(); if (mo) mo.disconnect(); }
    };
  }

  K.register('s03-places', {
    steps: 5, size: [W, H],
    build: function (st, opts) { return build(st, !!(opts && opts.map)); }
  });
})();
