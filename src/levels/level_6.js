/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser.  See levels_manifest.js. */
const level_6 =
{ name:'Rolling Shadow', hint:'A saw patrols the floor — jump it, or take the high road. Your shadows are lethal again.',
  maxEcho:2, echoEvery:7, freeRec:false, lethalEcho:true, needGems:0,
  par:20, spawn:[70,641], exit:[1200,610],
  p:[[0,660,1280,60],[300,545,160,18],[680,545,180,18]],
  sp:[[200,644,60],[940,644,60]],
  saw:[{x:480,y:644,range:260,v:170}],
  txt:[[140,560,'Saw = instant death. Time your jump!'],[880,590,'Two ways: over it... or above it']],
};
