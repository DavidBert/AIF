/* macros.js: KaTeX macros for the flow matching deck. Load BEFORE deck.js.
 * Convention of the deck (Lipman et al. 2023, "Flow Matching Guide and Code" 2024):
 *   t = 0 : noise  x_0 ~ N(0, I)      (blue)
 *   t = 1 : data   x_1 ~ p_data       (gold)
 *   x_t = (1 - t) x_0 + t x_1          (teal)      velocity  v = x_1 - x_0   (green)
 * Colour roles: \D{..} data (gold) · \Nz{..} noise (blue) · \XT{..} x_t (teal) · \V{..} velocity (green)
 *   \M{..} model / theta (orange) · \T{..} time (grey) · \C{..} condition (magenta) · \W{..} guidance scale (red)
 * In-equation steps (the deck's fragments, revealed in DOM order):
 *   \F{..} appears on click · \H{..} always visible, highlighted on its click
 */
window.DeckMacros = {
  '\\D': '\\htmlClass{c-data}{#1}',
  '\\Nz': '\\htmlClass{c-noise}{#1}',
  '\\XT': '\\htmlClass{c-xt}{#1}',
  '\\V': '\\htmlClass{c-v}{#1}',
  '\\M': '\\htmlClass{c-mod}{#1}',
  '\\T': '\\htmlClass{c-t}{#1}',
  '\\C': '\\htmlClass{c-cond}{#1}',
  '\\W': '\\htmlClass{c-w}{#1}',
  '\\F': '\\htmlClass{fragment}{#1}',
  '\\H': '\\htmlClass{fragment hl}{#1}',
  '\\xn': '\\Nz{\\mathbf{x}_0}',          // noise sample
  '\\xd': '\\D{\\mathbf{x}_1}',           // data sample
  '\\xdh': '\\D{\\hat{\\mathbf{x}}_1}',   // predicted data endpoint
  '\\xt': '\\XT{\\mathbf{x}_t}',
  '\\vv': '\\V{\\mathbf{v}}',
  '\\vth': '\\V{\\mathbf{v}}_{\\M{\\theta}}',
  '\\ts': '\\T{t}',
  '\\cc': '\\C{c}',
  '\\Nul': '\\htmlClass{c-null}{\\varnothing}',
  '\\ww': '\\W{w}',
  '\\N': '\\mathcal{N}',
  '\\I': '\\mathbf{I}',
  '\\pn': 'p_{\\Nz{0}}',
  '\\pd': 'p_{\\D{1}}',
  '\\pt': 'p_{\\XT{t}}'
};
