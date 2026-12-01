/* anim-s38-kv: KV cache of the reference image in an in-context editing model.
 * The attention matrix of slide 14 (shared drawing window.AttnMatrix) with three groups:
 * [text | noisy image | reference image] (3 + 5 + 5 tokens, schematic). A step counter runs over 30 sampling steps
 * (FLUX.1 Kontext [dev] CLI default); at each tick the recomputed blocks flash and the row outputs change.
 * Steps: 0 full attention, everything recomputed at every step
 *        1 the reference rows read text and noisy columns: their outputs change at every step (highlighted)
 *        2 trained one-way (reference rows see only reference columns) with a fixed time t = 1 for the reference
 *        3 KV cache: step 1 stores the reference keys/values; steps 2..30 skip the reference rows and read the cache
 *        4 cost: worked example (our estimate, FACTS.md 38, _tools/media/kv_cost.py) + measured FLUX.2 [klein] 9B KV range.
 * Cell shades and output shades are illustrative (seeded). Ambient ticking pauses when the slide is not active. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 680, C = 36, GAP = 10, NSTEP = 30;
  var TXT = 0, NOI = 1, REF = 2, GN = [3, 5, 5], GC = ['--c-cond', '--c-xt', '--c-data'];
  // worked example (FACTS.md 38): TFLOP over 30 steps
  var FULL = 4963, CACHED = 2692;
  K.register('s38-kv', {
    steps: 5,
    size: [W, H],
    captions: [
      'Every sampling step recomputes all nine blocks',
      'The reference never changes, yet its rows read the noisy tokens',
      'Trained one-way, at a fixed t: the reference rows never change',
      'Step 1 fills the cache; later steps skip the reference rows',
      '1.84× fewer FLOPs: the reference is processed once, not 30 times'
    ],
    build: function (st) {
      var R = st.root, svg = st.layer();
      var X = 262, Y = 122;
      var M = window.AttnMatrix.build(st, {
        x: X, y: Y, cell: C, gap: GAP, seed: 's38',
        groups: [{ n: 3, color: GC[0], name: 'text' }, { n: 5, color: GC[1], name: 'noisy image' }, { n: 5, color: GC[2], name: 'reference' }],
        labelSize: 24, rowLabelW: 160
      });
      var MR = X + M.size, chip = Math.round(C * 0.8);
      // ---- row outputs (one per query row): their shade changes when the row's result changes
      var OX = MR + 18, outs = [];
      var oh = K.label(R, OX + chip / 2, Y - 10 - chip - 12, 'outputs', 'an-muted', 'b'); oh.inner.style.fontSize = '21px';
      for (var g = 0; g < 3; g++) for (var q = 0; q < GN[g]; q++) {
        var o = K.box(R, OX, M.gy(g) + q * C + (C - chip) / 2, chip, chip, '');
        o.style.borderRadius = '50%'; o.style.border = '2px solid var(' + GC[g] + ')'; o.style.transitionDuration = '.25s';
        o._g = g; o._q = q; outs.push(o);
      }
      var refMid = M.gy(REF) + M.gw(REF) / 2;
      var tag = K.label(R, OX + chip + 14, refMid, '', 'an-b', 'l'); tag.inner.style.fontSize = '22px'; tag.inner.style.lineHeight = '1.2';
      // ---- right panel
      var PX = 930, PW = 440;
      // KV cache box
      var cache = K.box(R, PX, 30, PW, 120, ''); cache.style.border = '3px solid var(--c-data)'; cache.style.borderRadius = '16px';
      cache.style.background = K.tint('--c-data', 8); cache.style.transitionDuration = '.6s';
      var cl = K.label(R, PX + 236, 74, 'KV cache', 'an-b', 'l'); cl.inner.style.fontSize = '30px'; cl.inner.style.color = 'var(--c-data-ink)';
      var cl2 = K.label(R, PX + 236, 112, 'reference, every layer', 'an-muted', 'l'); cl2.inner.style.fontSize = '20px';
      var slots = [], kvl = [], SX = PX + 52, SL = 24, SG = 7;
      ['K', 'V'].forEach(function (nm, r) {
        var ly = 52 + r * 44;
        var lb = kvl[r] = K.label(R, SX - 12, ly + SL / 2, nm, 'an-b an-mono', 'r'); lb.inner.style.fontSize = '22px'; lb.inner.style.color = 'var(--c-data-ink)';
        for (var s2 = 0; s2 < 5; s2++) {
          var sl = K.box(R, SX + s2 * (SL + SG), ly, SL, SL, ''); sl.style.borderRadius = '6px';
          sl.style.border = '2px dashed var(--c-data)'; sl.style.transitionDuration = '.4s'; sl._r = r; sl._q = s2; slots.push(sl);
        }
      });
      var cacheEls = [cache, cl, cl2].concat(slots, kvl);
      // arrows between the cache and the reference columns
      var AY = Y - 10 - chip / 2, AX0 = M.gx(REF) + M.gw(REF) + 6;
      var feed = K.path(svg, K.line(PX - 6, AY, AX0 + 4, AY), { color: '--c-data', width: 4, arrow: true, arrowSize: 18 });
      var store = K.path(svg, K.line(AX0 + 4, AY, PX - 6, AY), { color: '--c-data', width: 4, arrow: true, arrowSize: 18 });
      // flying squares (K/V copies)
      var flyers = [];
      for (var f = 0; f < 10; f++) {
        var fl = K.box(R, 0, 0, 16, 16, ''); fl.style.borderRadius = '4px'; fl.style.background = 'var(--c-data)';
        fl.style.transition = 'none'; fl.style.opacity = 0; flyers.push(fl);
      }
      // step counter and time bar
      var cnt = K.label(R, PX, 186, '', 'an-mono an-b', 'l'); cnt.inner.style.fontSize = '36px';
      var TB0 = PX + 10, TB1 = PX + PW - 20, TBY = 262;
      K.path(svg, K.line(TB0, TBY, TB1, TBY), { color: '--line', width: 4 });
      var t0l = K.label(R, TB0, TBY + 14, 't = 0', 'an-muted', 't'); t0l.inner.style.fontSize = '20px';
      var t1l = K.label(R, TB1, TBY + 14, '1', 'an-muted', 't'); t1l.inner.style.fontSize = '20px';
      var tdot = K.box(R, TB0 - 11, TBY - 11, 22, 22, ''); tdot.style.borderRadius = '50%'; tdot.style.background = 'var(--c-xt)';
      tdot.style.border = '3px solid var(--surface)'; tdot.style.transitionDuration = '.45s';
      var tl = K.label(R, TB0, TBY - 26, 'current t', 'an-muted', 'b'); tl.inner.style.fontSize = '20px'; tl.style.transitionDuration = '.45s';
      var rdot = K.box(R, TB1 - 11, TBY - 11, 22, 22, ''); rdot.style.borderRadius = '50%'; rdot.style.background = 'var(--c-data)';
      rdot.style.border = '3px solid var(--surface)';
      var rl = K.label(R, TB1 + 11, TBY - 38, 'reference: fixed t = 1', 'an-b', 'r');
      rl.inner.style.fontSize = '20px'; rl.inner.style.color = 'var(--c-data-ink)';
      // ---- cost bars (step 4)
      var BX = PX, BW = PW, bars = [];
      var hd = K.label(R, BX, 344, 'One 1024² edit, 30 steps <span class="tag-ill" style="font-size:16px;vertical-align:3px">estimate</span>', 'an-b', 'l');
      hd.inner.style.fontSize = '24px';
      [['without cache', FULL, '4,963 TFLOP'], ['with cache', CACHED, '2,692 TFLOP']].forEach(function (b, k) {
        var y = 388 + k * 78;
        var l = K.label(R, BX, y, b[0], '', 'l'); l.inner.style.fontSize = '22px';
        var bar = K.box(R, BX, y + 16, 0, 40, ''); bar.style.borderRadius = '8px'; bar.style.background = K.tint('--c-mod', 55);
        bar.style.transitionDuration = '1.1s'; bar._w = Math.round(BW * b[1] / FULL);
        var v = K.label(R, BX + 12, y + 36, b[2], 'an-mono an-b', 'l'); v.inner.style.fontSize = '21px';
        bars.push({ l: l, bar: bar, v: v });
      });
      var ratio = K.label(R, BX + bars[1].bar._w + 22, 466 + 36, '1.84× fewer', 'an-b', 'l'); ratio.inner.style.fontSize = '30px';
      var tk = K.label(R, BX, 564, 'tokens <span class="an-mono"><span class="c-cond">512</span> + <span class="c-xt">4096</span> + <span class="c-data">4096</span></span> · FLUX.1 Kontext [dev] sizes', 'an-muted', 'l');
      tk.inner.style.fontSize = '20px';
      var ms = K.label(R, BX, 600, 'measured, FLUX.2 [klein] 9B KV: <b class="an-mono">1.21×–2.66×</b> faster', '', 'l');
      ms.inner.style.fontSize = '21px';
      var costEls = [hd, ratio, tk, ms].concat(bars.map(function (b) { return b.l; }), bars.map(function (b) { return b.v; }));

      // ---------------- state
      var cur = -1, timers = [], tween = null, k = 1, phase = 0, slide = null;
      var shade = {};
      function later(ms2, fn) { timers.push(setTimeout(fn, ms2)); }
      function active() { slide = slide || R.closest('.slide'); return !slide || slide.classList.contains('active'); }
      function rnd(a, b) { return K.rng('o' + a + '-' + b)(); }
      function setOut(o, step, frozen, dim) {
        var key = frozen ? 0 : step;
        o.style.background = K.tint(GC[o._g], 18 + 70 * rnd(o._g * 10 + o._q, key));
        o.style.opacity = dim ? 0.3 : 1;
        o.style.borderStyle = dim ? 'dashed' : 'solid';
      }
      function setCounter(step) {
        cnt.inner.innerHTML = 'step ' + step + ' <span class="an-muted" style="font-weight:400">/ ' + NSTEP + '</span>';
        var x = TB0 + (TB1 - TB0) * (step - 1) / NSTEP;
        tdot.style.left = (x - 11) + 'px'; tl.style.left = x + 'px';
      }
      function maskedState(s) { return s >= 2; }
      function cachedRows(s, step) { return s >= 3 && step >= 2; }
      function blocks(s, step) {          // resting block states for slide step s at sampling step `step`
        for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
          var st2 = 'on';
          if (i === REF && j !== REF && maskedState(s)) st2 = 'masked';
          else if (i === REF && cachedRows(s, step)) st2 = 'ghost';
          var B = M.blocks[i][j];
          if (B.state !== st2) M.set(i, j, st2);
          M.frameOn(i, j, s === 1 && i === REF && j !== REF ? '--neg' : null);
        }
        M.rowChips[REF].forEach(function (c2) { c2.style.opacity = cachedRows(s, step) ? 0.35 : 1; c2.style.borderStyle = cachedRows(s, step) ? 'dashed' : 'solid'; });
        M.colChips[REF].forEach(function (c2) { c2.style.borderWidth = s >= 3 ? '4px' : '2px'; });
      }
      function outputs(s, step) {
        outs.forEach(function (o) {
          var isRef = o._g === REF;
          setOut(o, step, isRef && s >= 2, isRef && cachedRows(s, step));
        });
      }
      function tagFor(s) {
        if (s === 1) return '<span style="color:var(--neg)">change at<br>every step</span>';
        if (s === 2) return '<span style="color:var(--pos)">same at<br>every step</span>';
        if (s >= 3) return '<span style="color:var(--c-data-ink)">computed<br>once</span>';
        return '';
      }
      function cacheFilled(on) { slots.forEach(function (sl) { sl.style.background = on ? 'var(--c-data)' : 'transparent'; sl.style.borderStyle = on ? 'solid' : 'dashed'; }); }
      function flash(el) { if (el.animate && !K.reduced()) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 380 }); }
      function pulseRows(s, step) {
        for (var i = 0; i < 3; i++) {
          if (i === REF && cachedRows(s, step)) continue;
          for (var j = 0; j < 3; j++) if (!(i === REF && j !== REF && maskedState(s))) M.pulse(i, j);
        }
      }
      function fly(list, ms2, done) {          // list of [x0, y0, x1, y1]
        if (tween) tween.stop();
        flyers.forEach(function (fl, n) { fl.style.opacity = n < list.length ? 1 : 0; });
        tween = DL.tween(ms2, function (p) {
          var e = DL.ease(p);
          list.forEach(function (L, n) {
            K.pos(flyers[n], L[0] + (L[2] - L[0]) * e - 8, L[1] + (L[3] - L[1]) * e - 8);
          });
        }, function () { flyers.forEach(function (fl) { fl.style.opacity = 0; }); tween = null; if (done) done(); });
      }
      function chipC(q) { return [M.gx(REF) + q * C + C / 2, AY]; }
      function slotC(r, q) { return [SX + q * (SL + SG) + SL / 2, 52 + r * 44 + SL / 2]; }
      function storeFly(done) {
        var L = [];
        for (var q2 = 0; q2 < 5; q2++) for (var r2 = 0; r2 < 2; r2++) { var a = chipC(q2), b = slotC(r2, q2); L.push([a[0], a[1], b[0], b[1]]); }
        fly(L, 1000, done);
      }
      function feedFly() {
        var L = [];
        for (var q2 = 0; q2 < 5; q2++) { var a = slotC(0, q2), b = chipC(q2); L.push([a[0], a[1] + 20, b[0], b[1]]); }
        fly(L, 420, function () { M.colChips[REF].forEach(flash); });
      }
      // one sampling step (tick) at slide step s
      function tick(s) {
        setCounter(k);
        blocks(s, k); outputs(s, k);
        if (s >= 3 && k === 1) {
          pulseRows(s, k);
          K.draw(store, true); K.draw(feed, false);
          storeFly(function () { cacheFilled(true); });
        } else {
          pulseRows(s, k);
          if (s >= 3) { K.draw(store, false); K.draw(feed, true); feedFly(); }
        }
      }
      function schedule(s, first) {
        later(first, function run() {
          if (cur !== s) return;
          if (active() && !K.reduced()) {
            k = k + 1;
            if (k > NSTEP) k = s >= 3 ? 2 : 1;
            tick(s);
          }
          later(k === 1 && s >= 3 ? 1600 : 760, run);
        });
      }
      return {
        update: function (s) {
          timers.forEach(clearTimeout); timers = [];
          if (tween) { tween.stop(); tween = null; } flyers.forEach(function (fl) { fl.style.opacity = 0; });
          var fromPrev = cur === s - 1;
          cur = s;
          // static parts
          cacheEls.forEach(function (e) { K.vis(e, s >= 3); });
          K.vis(rdot, s >= 2); K.vis(rl, s >= 2);
          tag.inner.innerHTML = tagFor(s); K.vis(tag, s >= 1);
          costEls.forEach(function (e) { K.vis(e, s >= 4); });
          bars.forEach(function (b) { b.bar.style.width = (s >= 4 ? b.bar._w : 0) + 'px'; K.vis(b.bar, s >= 4); });
          if (s === 3 && fromPrev) {
            // replay the cache fill: step 1 computes everything and stores the reference K/V
            k = 1; cacheFilled(false); K.draw(feed, false); K.draw(store, false);
            later(450, function () { tick(s); });
            schedule(s, 450 + 1400);
          } else {
            k = s >= 3 ? 2 : 1;
            cacheFilled(s >= 3); K.draw(store, false); K.draw(feed, s >= 3);
            setCounter(k); blocks(s, k); outputs(s, k);
            schedule(s, 1400);
          }
        },
        destroy: function () { timers.forEach(clearTimeout); if (tween) tween.stop(); }
      };
    }
  });
})();
