/* anim-s03-sound: three generated audio clips (speech, music, sound effect) as wide waveform players.
 * Bars = window.MEDIA_PEAKS (200-window peak envelopes of the actual files); while a clip plays, its bars fill
 * left to right in gold. Steps: 0 nothing plays · 1 speech · 2 music · 3 sound effect (each step stops the previous
 * clip; stepping back to 0 or leaving the slide stops everything). Clicking a player plays / pauses it.
 * play() may be refused (no user gesture): caught silently, and a "click ▶ to play" hint appears on that player. */
(function () {
  var K = window.AnimKit, DL = window.DiffLib;
  var W = 1408, H = 640, A = 'assets/media/audio/';
  var CLIPS = [
    { f: 'speech-f5tts', k: 'Speech', m: 'F5-TTS', o: 'SWivid', p: '“Perhaps they are driven by the delicious blend of flavors…”' },
    { f: 'music-acestep', k: 'Music', m: 'ACE-Step', o: 'ACE Studio × StepFun', p: 'prompt: “sonata, piano, violin, B flat major, allegro”' },
    { f: 'sfx-tangoflux', k: 'Sound effect', m: 'TangoFlux', o: 'DeCLaRe Lab (SUTD) + Lambda', p: 'prompt: “A basketball bounces rhythmically on a court, shoes squeak…”' }
  ];
  K.register('s03-sound', {
    steps: 4,
    size: [W, H],
    build: function (st) {
      var R = st.root, RH = 186, RG = 36, BX = 0, BD = 96, TX = 136, WY = 74, WH = 112;
      var y0 = (H - (3 * RH + 2 * RG)) / 2;
      var peaks = window.MEDIA_PEAKS || {};
      var rows = CLIPS.map(function (c, i) {
        var y = y0 + i * (RH + RG), r = { c: c, y: y, prog: 0, refused: false };
        r.au = K.h('audio', { preload: 'auto', src: A + c.f + '.mp3' }, R);
        r.au.addEventListener('ended', function () { r.prog = 1; setPlaying(r, false); draw(r); });
        // play button
        var b = K.box(R, BX, y + WY + WH / 2 - BD / 2, BD, BD, 's03-btn');
        b.style.cssText += ';border-radius:50%;border:3px solid var(--c-data);background:var(--surface);cursor:pointer;pointer-events:auto';
        b.innerHTML = '<svg viewBox="0 0 96 96" width="90" height="90" style="position:absolute;left:0;top:0">' +
          '<path class="s03-play" d="M38,28 L70,45 L38,62 z" style="fill:var(--c-data-ink)"/>' +
          '<g class="s03-pause" style="fill:var(--surface);opacity:0"><rect x="34" y="29" width="10" height="32" rx="2"/><rect x="51" y="29" width="10" height="32" rx="2"/></g></svg>';
        b.addEventListener('click', function (e) { e.stopPropagation(); if (r.au.paused) play(r); else { r.au.pause(); setPlaying(r, false); } });
        r.btn = b;
        // labels
        var lab = K.box(R, TX, y, W - TX, 40);
        lab.style.cssText += ';white-space:nowrap;font:400 26px/40px var(--font-body);color:var(--muted)';
        lab.innerHTML = '<span style="font-weight:700;color:var(--fg);font-size:30px">' + c.k + '</span>&ensp;·&ensp;' + c.m + ' · ' + c.o +
          '<span class="s03-hint" style="float:right;font:400 21px/40px var(--font-mono);color:var(--c-data-ink)">click ▶ to play</span>';
        r.hint = lab.querySelector('.s03-hint'); K.vis(r.hint, false);
        var pr = K.box(R, TX, y + 38, W - TX, 30);
        pr.style.cssText += ';white-space:nowrap;font:italic 400 22px/30px var(--font-body);color:var(--muted)';
        pr.textContent = c.p;
        // waveform
        var cv = K.h('canvas', { class: 'an-abs' }, R), dpr = 2, ww = W - TX;
        cv.width = ww * dpr; cv.height = WH * dpr; cv.style.cssText += ';left:' + TX + 'px;top:' + (y + WY) + 'px;width:' + ww + 'px;height:' + WH + 'px';
        r.g = cv.getContext('2d'); r.g.scale(dpr, dpr); r.ww = ww; r.pk = peaks[c.f] || [];
        return r;
      });
      var CG, CD;
      function readColours() { CG = DL.css('--muted'); CD = DL.css('--c-data'); }
      function draw(r) {
        var g = r.g, n = r.pk.length, bw = r.ww / Math.max(1, n), mid = WH / 2;
        g.clearRect(0, 0, r.ww, WH);
        for (var i = 0; i < n; i++) {
          var hh = Math.max(2, r.pk[i] * (WH - 4)), x = i * bw;
          var on = (i + 0.5) / n <= r.prog; g.fillStyle = on ? CD : CG; g.globalAlpha = on ? 1 : 0.38;
          g.beginPath(); g.roundRect ? g.roundRect(x + bw * 0.18, mid - hh / 2, bw * 0.64, hh, 2) : g.rect(x + bw * 0.18, mid - hh / 2, bw * 0.64, hh); g.fill();
        }
        g.globalAlpha = 1;
      }
      function setPlaying(r, on) {
        r.btn.style.background = on ? 'var(--c-data)' : 'var(--surface)';
        r.btn.querySelector('.s03-play').style.opacity = on ? 0 : 1;
        r.btn.querySelector('.s03-pause').style.opacity = on ? 1 : 0;
        if (on) loop();
      }
      var raf = 0;
      function loop() {
        if (raf) return;
        (function tick() {
          var any = false;
          rows.forEach(function (r) {
            if (!r.au.paused && r.au.duration) { any = true; r.prog = r.au.currentTime / r.au.duration; draw(r); }
          });
          raf = any ? requestAnimationFrame(tick) : 0;
        })();
      }
      function stop(r) {
        if (!r.au.paused) r.au.pause();
        try { r.au.currentTime = 0; } catch (e) { /* not loaded yet */ }
        r.prog = 0; r.refused = false; K.vis(r.hint, false); setPlaying(r, false); draw(r);
      }
      function play(r) {
        rows.forEach(function (o) { if (o !== r) stop(o); });
        K.vis(r.hint, false); r.refused = false;
        if (r.au.ended || r.prog >= 1) { try { r.au.currentTime = 0; } catch (e) { /* ignore */ } r.prog = 0; }
        var p;
        try { p = r.au.play(); } catch (e) { p = null; refused(r); }
        if (p && p.then) p.then(function () { setPlaying(r, true); }, function () { refused(r); });
        else if (!r.refused) setPlaying(r, true);
      }
      function refused(r) { r.refused = true; K.vis(r.hint, true); setPlaying(r, false); }

      function sec() { return R.closest('.slide'); }
      function active() { var s = sec(); return !!s && s.classList.contains('active'); }
      var mo = null;
      setTimeout(function () {
        var s = sec(); if (!s || !window.MutationObserver) return;
        mo = new MutationObserver(function () { if (!active()) rows.forEach(stop); });
        mo.observe(s, { attributes: true, attributeFilter: ['class'] });
      }, 0);
      readColours(); rows.forEach(draw);
      DL.onTheme(function () { readColours(); rows.forEach(draw); });

      var cur = -1;
      return {
        update: function (s) {
          if (s === cur) return;
          cur = s;
          rows.forEach(stop);
          rows.forEach(function (r, i) { r.btn.style.boxShadow = (i === s - 1) ? '0 0 0 6px color-mix(in srgb, var(--c-data) 25%, transparent)' : 'none'; });
          if (s >= 1 && active()) play(rows[s - 1]);
        },
        destroy: function () { if (mo) mo.disconnect(); if (raf) cancelAnimationFrame(raf); rows.forEach(function (r) { r.au.pause(); }); }
      };
    }
  });
})();
