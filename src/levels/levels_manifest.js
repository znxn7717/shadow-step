/* Level packs — one file per level component under src/levels/.
 A "pack" is a list of level definition objects in play order.
 FREE packs ship in the public repo; PREMIUM packs stay in the private
 repo (paid levels). The public build simply never includes them. */
const LEVEL_PACKS = {
  free: [
    level_1, level_2, level_3, level_4, level_5,
    level_6, level_7, level_8, level_9, level_10,
    level_11, level_12, level_13, level_14, level_15,
    level_16, level_17, level_18, level_19, level_20,
  ],
};
/* LEVELS = concatenation of every included pack, in order. */
const LEVELS = [].concat(...Object.values(LEVEL_PACKS));
/* Series titles, one per 10-stage series in order; unnamed series fall back to ranges. */
const SERIES_NAMES = ['First Steps', 'Deeper Shadows'];
/* A line under the series name on its title card, in the same font ('' = none): series 1 is free. */
const SERIES_TAGS = ['(Free)', ''];
