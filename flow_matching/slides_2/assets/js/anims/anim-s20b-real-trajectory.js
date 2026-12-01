/* anim-s20b-real-trajectory: a REAL sampling trajectory of FLUX.1 [dev] (our run 2026-11-22, FLUX-REPORT §E1).
 * Prompt "a photograph of a beagle puppy sitting on green grass, golden hour", seed 0, guidance 3.5, 28 Euler steps
 * on FLUX's default shifted schedule, deck convention (t = 0 noise, t = 1 data).
 * Top row: the state x_t at 9 of the schedule times (step index 0, 3, 7, 10, 14, 17, 21, 24, 28).
 * Bottom row: the model's guess of the end x̂1 = x_t + (1 − t)·v (dashed orange = predicted by the model).
 * Time bar: the 29 schedule times of the 28 steps, copied from FLUX-REPORT ("28-step default schedule in course times").
 * Steps: 0 first and last x_t · 1 the film (top row, left to right) · 2 the model's guesses x̂1 · 3 highlight t = 0.04
 *        · 4 the time bar with the 28 steps; 13 of them start below t = 0.2. */
(function () {
  var K = window.AnimKit;
  var W = 1520, H = 650, N = 9, IS = 158, G = 12, X0 = (W - (N * IS + (N - 1) * G)) / 2;
  var Y1 = 40, YT = 220, Y2 = 274, AY = 532;
  var M = 'assets/media/flux/E1_';
  var TS = ['0.00', '0.04', '0.10', '0.15', '0.24', '0.33', '0.49', '0.66', '1.00'];
  var TV = [0, 0.0366, 0.0955, 0.1496, 0.2405, 0.3286, 0.4872, 0.6552, 1];          // manifest field t
  var TL = ['0', '.04', '.10', '.15', '.24', '.33', '.49', '.66', '1'];
  var SCHED = [0, .012, .024, .037, .050, .064, .079, .095, .112, .130, .150, .170, .192, .215, .240, .268, .297, .329,
    .363, .401, .442, .487, .537, .593, .655, .725, .805, .895, 1];
  var AX0 = 120, AX1 = W - 120;
  function AX(t) { return AX0 + t * (AX1 - AX0); }
  function cx(i) { return X0 + i * (IS + G) + IS / 2; }

  K.register('s20b-real-trajectory', {
    steps: 5,
    size: [W, H],
    captions: [
      'One real FLUX sample: pure <span class="c-noise an-b">noise</span> at t = 0, a photo at t = 1',
      'The film: the state <span class="c-xt an-b">x<sub>t</sub></span> after each Euler step',
      'At each step the model also predicts the end: <span class="c-mod an-b">x̂<sub>1</sub></span>',
      'At t = 0.04, <span class="c-xt an-b">x<sub>t</sub></span> looks like noise; <span class="c-mod an-b">x̂<sub>1</sub></span> already shows dog, pose, light',
      'The sampler spends its steps where the layout is decided'
    ],
    build: function (st) {
      var R = st.root, svg = st.svg;
      function img(src, i, y, frame) {
        var e = K.h('img', { src: src, class: 'an-abs', alt: '' }, R);
        K.pos(e, X0 + i * (IS + G), y, IS, IS);
        e.style.cssText += ';border:' + frame + ';border-radius:12px;object-fit:cover;box-sizing:border-box';
        return e;
      }
      /* row labels + run label */
      K.label(R, X0, Y1 - 22, '<span class="c-xt an-b">x<sub>t</sub></span> <span class="an-muted">the state</span>', 'an-small', 'l');
      var l2 = K.label(R, X0, Y2 - 22, '<span class="c-mod an-b">x̂<sub>1</sub> = x<sub>t</sub> + (1 − t)·v<sub>θ</sub></span> <span class="an-muted">the model\'s guess of the end</span>', 'an-small', 'l');
      K.label(R, W - X0, Y1 - 22, '<span class="media-cap" style="font-size:18px">our run · FLUX.1 [dev] · seed 0 · 28 steps</span>', '', 'r');
      /* t labels between the rows */
      var tl = TL.map(function (s, i) {
        return K.label(R, cx(i), YT, '<span class="an-b ' + (i === 0 ? 'c-noise' : i === N - 1 ? 'c-data' : 'c-t') + '">t = ' + s + '</span>', 'an-small', 'c');
      });
      /* images */
      var top = TS.map(function (t, i) {
        return img(M + 'xt_t' + t + '.jpg', i, Y1, '4px solid ' + (i === 0 ? 'var(--c-noise)' : i === N - 1 ? 'var(--c-data)' : 'var(--c-xt)'));
      });
      var bot = TS.map(function (t, i) { return img(M + 'x1hat_t' + t + '.jpg', i, Y2, '4px dashed var(--c-mod)'); });
      /* highlight of t = 0.04 (step 3) */
      var hi = K.s('g', {}, svg);
      [Y1, Y2].forEach(function (y) {
        K.s('rect', { x: cx(1) - IS / 2 - 8, y: y - 8, width: IS + 16, height: IS + 16, rx: 18, style: 'fill:none;stroke:var(--fg);stroke-width:4' }, hi);
      });
      /* time bar (step 4) */
      var bar = K.s('g', {}, svg);
      K.s('rect', { x: AX(0), y: AY - 13, width: AX(0.2) - AX(0), height: 26, rx: 6, style: 'fill:var(--c-xt);opacity:.18' }, bar);
      K.s('line', { x1: AX(0), y1: AY, x2: AX(1), y2: AY, style: 'stroke:var(--line);stroke-width:4' }, bar);
      SCHED.forEach(function (t) {
        K.s('line', { x1: AX(t), y1: AY - 11, x2: AX(t), y2: AY + 11, style: 'stroke:var(--c-xt);stroke-width:3' }, bar);
      });
      K.s('circle', { cx: AX(0), cy: AY, r: 9, style: 'fill:var(--c-noise)' }, bar);
      K.s('circle', { cx: AX(1), cy: AY, r: 9, style: 'fill:var(--c-data)' }, bar);
      TV.forEach(function (t, i) {
        K.s('path', { d: 'M' + cx(i) + ',' + (Y2 + IS + 8) + ' L' + AX(t) + ',' + (AY - 16), style: 'fill:none;stroke:var(--muted);stroke-width:2;stroke-dasharray:4 6' }, bar);
      });
      var barL = [
        K.label(R, AX(0), AY + 34, '<span class="c-noise an-b">t = 0</span>', 'an-small', 'c'),
        K.label(R, AX(0.2), AY + 34, '<span class="c-t an-b">0.2</span>', 'an-small', 'c'),
        K.label(R, AX(1), AY + 34, '<span class="c-data an-b">t = 1</span>', 'an-small', 'c'),
        K.label(R, (AX(0.2) + AX(1)) / 2 - 60, AY + 34, '<span class="an-b">13 of the 28 steps start below t = 0.2</span>', '', 'c')
      ];
      bar.style.transition = 'opacity .7s';

      var prev = -1;
      function delays(arr, on) {          // left-to-right reveal only when moving forward onto that step
        arr.forEach(function (e, i) { e.style.transitionDelay = on ? (i * 0.14) + 's' : '0s'; });
      }
      return function (s) {
        delays(top, s === 1 && prev === 0); delays(tl, s === 1 && prev === 0);
        delays(bot, s === 2 && prev === 1);
        prev = s;
        top.forEach(function (e, i) { K.vis(e, s >= 1 || i === 0 || i === N - 1); });
        tl.forEach(function (e, i) { K.vis(e, s >= 1 || i === 0 || i === N - 1); });
        bot.forEach(function (e) { K.vis(e, s >= 2); });
        K.vis(l2, s >= 2);
        var dim = s === 3;
        top.concat(bot).forEach(function (e, i) { e.style.opacity = (dim && i % N !== 1) ? '0.3' : ''; });
        K.vis(hi, s >= 3);
        bar.style.opacity = s >= 4 ? 1 : 0;
        barL.forEach(function (l) { K.vis(l, s >= 4); });
      };
    }
  });
})();
