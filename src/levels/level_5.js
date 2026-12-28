/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt.  See levels_manifest.js. */
const level_5 =
{ name:'Treasure Box', hint:'Prototype finale: 4-second delay, collect 3 gems. Your old friend is waiting...',
  maxEcho:3, echoEvery:4, freeRec:false, lethalEcho:true, needGems:3,
  par:30, spawn:[640,641], exit:[260,490],
  p:[[0,660,1280,60],[200,540,180,24],[900,540,180,24],[500,440,280,24]],
  gem:[[940,490],[340,490],[525,390]],
  sp:[[420,644,120],[780,644,100],[560,424,160]],
  txt:[[640,120,'Prototype finale: 3 gems, then the exit!']],
};
