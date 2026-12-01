/* anim-s24-lines: many random pairs (noise x0, data x1) give straight lines that cross (1D toy, t = 0 noise left, t = 1 data right).
 * The drawing lives in assets/js/data/24-lines-cross-shared.js (shared with slide 25, same picture): states 0..3 of it.
 * Steps: 0 the two columns of dots · 1 three pairs, three lines · 2 sixty pairs: a web of crossing lines
 *        · 3 one point (t = 0.45, x = 0.35): the lines through it and their slopes x1 - x0 as a fan of green arrows */
(function () {
  var K = window.AnimKit;
  K.register('s24-lines', {
    steps: 4,
    size: window.FMLinesPic.size,
    captions: [
      '<span class="c-noise">Noise</span> at t = 0, <span class="c-data">data</span> at t = 1',
      'Three random pairs: three straight lines',
      'Sixty pairs: the lines <b>cross</b> everywhere',
      'One point, many lines through it: <b>which way?</b>'
    ],
    build: function (st) { return window.FMLinesPic.build(st, 0, 4); }
  });
})();
