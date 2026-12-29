/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser, pend, rot, shot, drop, mine. */
const level_15 =
{ name:'Spin Cycle', hint:'Beams wheel over the gaps without pause. Cross while they point away — then climb through the fire.',
  maxEcho:3, echoEvery:3, freeRec:false, lethalEcho:true, needGems:0,
  par:65, spawn:[70,641], exit:[1110,390],
  p:[[0, 660, 1280, 60], [120, 540, 140, 18], [260, 420, 180, 18], [640, 420, 180, 18], [1020, 420, 180, 18]],
  sp:[[540, 644, 80], [900, 644, 80], [200, 644, 50]],
  txt:[[640, 150, "Beams wheel over the gaps"], [640, 330, "Cross while they point away"]],
  saw:[{x:600,y:644,range:160,v:210}],
  laser:[{x:760,y:60,len:600,per:2.00,on:1.70,vert:true,off:0.65}],
  rot:[{x:540,y:300,len:130,per:2.20,off:0.74},{x:930,y:300,len:130,per:1.80,off:0.83}],
  shot:[{x:1270,y:641,dir:'l',per:1.30,len:1240,v:540,off:0.50},{x:0,y:578,dir:'r',per:1.80,len:1240,v:470,off:0.30}],
};
