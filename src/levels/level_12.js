/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser, pend, rot, shot, drop, mine. */
const level_12 =
{ name:'Under Fire', hint:'Sentries fire on a fixed cadence — hop the low bolts, fear the high ones, and never stop for long.',
  maxEcho:2, echoEvery:4, freeRec:false, lethalEcho:true, needGems:0,
  par:55, spawn:[70,641], exit:[1210,610],
  p:[[0, 660, 1280, 60], [380, 500, 200, 18], [760, 500, 200, 18]],
  sp:[[590, 644, 60], [1010, 644, 60]],
  txt:[[500, 75, "Sentries fire on a fixed cadence"], [500, 125, "Jump the low bolts \u2014"], [500, 150, "the high ones catch jumpers"]],
  laser:[{x:300,y:60,len:600,per:2.20,on:1.90,vert:true,off:0.42},{x:700,y:60,len:600,per:2.40,on:2.10,vert:true,off:1.68},{x:1050,y:60,len:600,per:2.00,on:1.75,vert:true,off:2.00}],
  shot:[{x:1270,y:641,dir:'l',per:1.20,len:1240,v:540,off:0.20},{x:1270,y:578,dir:'l',per:1.70,len:1240,v:470,off:0.90},{x:480,y:528,dir:'d',per:1.4,len:120,v:420,off:.4},{x:860,y:528,dir:'d',per:1.3,len:120,v:420,off:.9}],
};
