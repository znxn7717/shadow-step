/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt.  See levels_manifest.js. */
const level_3 =
{ name:'No Standing', hint:'5-second delay. Shadows copy everything you do. Keep moving! (release Space early = short hop)',
  maxEcho:3, echoEvery:5, freeRec:false, lethalEcho:true, needGems:0,
  par:20, spawn:[70,641], exit:[1210,610],
  p:[[0,660,340,60],[460,660,280,60],[880,660,400,60],[560,500,120,18]],
  sp:[[120,644,90]],
  txt:[[190,590,'Spikes = instant death'],[600,590,'Short hop: release Space early']],
};
