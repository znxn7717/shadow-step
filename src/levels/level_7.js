/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser.  See levels_manifest.js. */
const level_7 =
{ name:'Crusher Hall', hint:'Crushers slam down on a rhythm. Watch, wait, then sprint — and mind your shadows.',
  maxEcho:2, echoEvery:6, freeRec:false, lethalEcho:true, needGems:0,
  par:25, spawn:[70,641], exit:[1210,610],
  p:[[0,660,1280,60]],
  sp:[[540,644,60]],
  crush:[{x:280,y:90,w:90,range:520,v:230},{x:620,y:90,w:90,range:520,v:170},{x:960,y:90,w:90,range:520,v:290}],
  txt:[[160,590,'Wait for UP, then run through'],[1080,590,'Each has its own rhythm — learn it']],
};
