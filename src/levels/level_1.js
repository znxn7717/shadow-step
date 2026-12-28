/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt.  See levels_manifest.js. */
const level_1 =
{ name:'Hello Shadows', hint:'Reach the exit — controls: arrows + Space',
  maxEcho:1, echoEvery:0, freeRec:true, lethalEcho:false, needGems:0,
  par:15, spawn:[60,641], exit:[1180,610],
  p:[[0,660,1280,60],[300,545,200,24],[640,455,200,24],[950,545,200,24]],
  txt:[[180,600,'E = record a shadow (safe here, try it!)'],[640,400,'Your recorded shadow replays your path']],
};
