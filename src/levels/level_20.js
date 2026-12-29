/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser, pend, rot, shot, drop, mine. */
const level_20 =
{ name:'The Last Step', hint:'Every trap the dark has, one last time. Four gems, shadows 2s behind. Good luck.',
  maxEcho:3, echoEvery:2, freeRec:false, lethalEcho:true, needGems:4,
  par:90, spawn:[70,641], exit:[1150,390],
  p:[[0, 660, 1280, 60], [220, 540, 200, 18], [560, 540, 200, 18], [900, 540, 200, 18], [390, 420, 200, 18], [730, 420, 200, 18], [1050, 420, 200, 18]],
  sp:[[540, 644, 50], [780, 644, 50]],
  gem:[[320, 520], [660, 520], [1000, 520], [490, 400]],
  txt:[[640, 150, "Every trap the dark has \u2014 one last time"]],
  saw:[{x:150,y:644,range:120,v:240}],
  crush:[{x:60,y:90,w:80,range:520,v:578,off:0.57}],
  laser:[{x:380,y:60,len:600,per:2.00,on:1.70,vert:true,off:1.83},{x:720,y:60,len:600,per:2.20,on:1.90,vert:true,off:0.44}],
  pend:[{x:480,y:120,len:500,amp:.75,per:2.00,off:0.19},{x:1040,y:120,len:500,amp:.75,per:1.80,off:0.19}],
  rot:[{x:640,y:300,len:130,per:2.00,off:1.66}],
  shot:[{x:1270,y:641,dir:'l',per:1.00,len:1240,v:540,off:0.20},{x:1270,y:578,dir:'l',per:1.50,len:1240,v:470,off:0.70}],
  drop:[{x:320,y:558},{x:660,y:558},{x:1000,y:558},{x:490,y:438},{x:830,y:438}],
  mine:[{x:160,y:652},{x:840,y:652},{x:1180,y:652}],
};
