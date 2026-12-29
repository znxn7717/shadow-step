/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser, pend, rot, shot, drop, mine. */
const level_14 =
{ name:'Minefield', hint:'Mines arm as you near them and blow a heartbeat later — keep running, even through the lasers.',
  maxEcho:2, echoEvery:3.5, freeRec:false, lethalEcho:true, needGems:0,
  par:55, spawn:[70,641], exit:[1210,610],
  p:[[0, 660, 1280, 60]],
  sp:[[200, 644, 50], [760, 644, 50]],
  txt:[[640, 150, "Mines arm when you come close"], [640, 330, "Never stop inside a blast radius"]],
  saw:[{x:150,y:644,range:120,v:200}],
  laser:[{x:460,y:60,len:600,per:2.20,on:1.90,vert:true,off:0.04},{x:760,y:60,len:600,per:1.90,on:1.60,vert:true,off:0.80},{x:1000,y:60,len:600,per:2.00,on:1.70,vert:true,off:0.09}],
  shot:[{x:0,y:578,dir:'r',per:1.60,len:1240,v:470,off:0.30},{x:0,y:641,dir:'r',per:1.30,len:1240,v:540,off:0.70}],
  mine:[{x:320,y:652},{x:600,y:652},{x:880,y:652},{x:1130,y:652}],
};
