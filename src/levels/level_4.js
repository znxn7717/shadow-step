/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt.  See levels_manifest.js. */
const level_4 =
{ name:'Team Up', hint:'Press E, stand on the button, press E again — your shadow holds the door for you! (shadows are friendly here)',
  maxEcho:2, echoEvery:0, freeRec:true, lethalEcho:false, needGems:0,
  par:25, spawn:[80,641], exit:[1180,610],
  p:[[0,660,1280,60],[420,545,150,18],[700,530,160,18]],
  b:[[180,648,1]], d:[[520,380,60,280,1]],
  txt:[[300,590,'1) Press E, walk to the button and stand'],[780,480,'2) Press E again — your shadow holds it, go!']],
};
