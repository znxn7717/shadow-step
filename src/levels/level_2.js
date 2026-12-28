/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt.  See levels_manifest.js. */
const level_2 =
{ name:'First Shadow', hint:'Shadows retrace your path 6s behind you — and they are lethal! No standing still.',
  maxEcho:3, echoEvery:6, freeRec:false, lethalEcho:true, needGems:0,
  par:20, spawn:[70,641], exit:[1200,360],
  p:[[0,660,1280,60],[420,560,180,24],[720,470,180,24],[980,400,300,24]],
  sp:[[380,644,60],[660,644,60]],
  txt:[[140,590,'Jump over your own shadow to pass it!']],
};
