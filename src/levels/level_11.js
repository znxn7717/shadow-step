/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser, pend, rot, shot, drop, mine. */
const level_11 =
{ name:'Pendulum Pass', hint:'Low ceilings — no jumping over the blades. Read each swing, hop the bolts, then commit. Shadows stay 4s behind.',
  maxEcho:2, echoEvery:4, freeRec:false, lethalEcho:true, needGems:0,
  par:45, spawn:[70,641], exit:[1210,610],
  p:[[0, 660, 380, 60], [520, 660, 360, 60], [1020, 660, 260, 60], [100, 560, 300, 18], [550, 560, 300, 18], [1030, 560, 250, 18]],
  sp:[[300, 644, 50], [660, 644, 50], [1100, 644, 50]],
  txt:[[640, 150, "Blades swing on a fixed rhythm"], [640, 330, "Low ceilings: you cannot jump over them"]],
  saw:[{x:140,y:644,range:180,v:220,off:.3},{x:760,y:644,range:110,v:200,off:1.0}],
  pend:[{x:250,y:120,len:500,amp:.75,per:2.40,off:0.52},{x:700,y:120,len:500,amp:.75,per:2.00,off:0.98},{x:1100,y:120,len:500,amp:.75,per:2.20,off:0.05}],
  shot:[{x:1270,y:641,dir:'l',per:1.50,len:1240,v:540,off:0.40}],
};
