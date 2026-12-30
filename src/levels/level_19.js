/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser, pend, rot, shot, drop, mine. */
const level_19 =
{ name:'Gauntlet II', hint:'Saws, bolts, a wheeling beam, dropping spikes and lasers — and your shadows only 2.5s behind.',
  maxEcho:3, echoEvery:2.5, freeRec:false, lethalEcho:true, needGems:3,
  par:80, spawn:[70,641], exit:[1210,610],
  p:[[0, 660, 1280, 60], [200, 540, 200, 18], [540, 540, 200, 18], [880, 540, 200, 18], [370, 420, 200, 18], [720, 420, 200, 18]],
  sp:[[600, 644, 50]],
  gem:[[300, 520], [640, 520], [470, 400]],
  txt:[[640, 150, "Everything at once \u2014 again"], [640, 125, "Shadows only 2.5s behind"]],
  saw:[{x:150,y:644,range:150,v:230},{x:700,y:524,range:120,v:180}],
  laser:[{x:450,y:60,len:600,per:2.00,on:1.70,vert:true,off:1.67},{x:1000,y:60,len:600,per:2.40,on:2.10,vert:true,off:0.39}],
  rot:[{x:600,y:300,len:130,per:2.20,off:0.60}],
  shot:[{x:1270,y:641,dir:'l',per:1.10,len:1240,v:540,off:0.60},{x:1270,y:578,dir:'l',per:1.50,len:1240,v:470,off:0.10}],
  drop:[{x:250,y:558},{x:980,y:558},{x:770,y:438}],
};
