/* anim-s25-average: the fan of per-pair slopes collapses into their average, the exact v(x, t) = E[x1 - x0 | x_t = x];
 * the same average at every (t, x) is a field whose trajectories never cross. Same picture as slide 24
 * (assets/js/data/24-lines-cross-shared.js, states 3..6): step 0 here = last step of slide 24.
 * Steps: 0 the fan at the chosen point · 1 the fan collapses onto the average arrow (exact FM.vel1)
 *        · 2 the average at every (t, x): field of ticks, the lines fade · 3 FM.traj1 from 15 noise points */
(function () {
  var K = window.AnimKit;
  K.register('s25-average', {
    steps: 4,
    size: window.FMLinesPic.size,
    captions: [
      'One point, many lines through it: <b>which way?</b>',
      'The network learns their <b>average</b>',
      'One average arrow at <b>every</b> point (t, x)',
      'Following the averages: smooth paths that <b>never cross</b>'
    ],
    build: function (st) { return window.FMLinesPic.build(st, 3, 4); }
  });
})();
