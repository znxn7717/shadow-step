/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser, pend, rot, shot, drop, mine. */
const level_16 =
{ name:'Crossfire', hint:'Bolts from both walls, blades under low ceilings. Hopping the low bolts is easy — until a blade is coming.',
  maxEcho:3, echoEvery:3, freeRec:false, lethalEcho:true, needGems:2,
  par:65, spawn:[70,641], exit:[1210,610],
  p:[[0, 660, 1280, 60], [200, 540, 200, 18], [880, 540, 200, 18], [490, 560, 300, 18], [1130, 560, 150, 18]],
  sp:[[430, 644, 50], [760, 644, 50]],
  gem:[[300, 520], [980, 520]],
  txt:[[640, 150, "Bolts from both walls"], [640, 330, "Two gems wait on the ledges"]],
  laser:[{x:840,y:60,len:600,per:2.10,on:1.80,vert:true,off:0.31}],
  pend:[{x:640,y:120,len:500,amp:.75,per:2.20,off:0.02},{x:1200,y:120,len:500,amp:.75,per:1.90,off:0.01}],
  shot:[{x:0,y:641,dir:'r',per:1.30,len:1240,v:540,off:0.50},{x:1270,y:578,dir:'l',per:1.60,len:1240,v:470,off:0.20}],
};
