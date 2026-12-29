/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser, pend, rot, shot, drop, mine. */
const level_17 =
{ name:'Collapse', hint:'The ceiling sheds spikes, a beam wheels over the gap, and the crushers keep counting. Climb anyway.',
  maxEcho:3, echoEvery:3, freeRec:false, lethalEcho:true, needGems:2,
  par:70, spawn:[70,641], exit:[1150,390],
  p:[[0, 660, 1280, 60], [150, 540, 200, 18], [900, 540, 200, 18], [330, 420, 200, 18], [720, 420, 200, 18], [1050, 420, 200, 18]],
  sp:[[560, 644, 50]],
  gem:[[430, 400], [800, 400]],
  txt:[[640, 150, "The ceiling sheds spikes"], [640, 330, "A beam wheels over the gap"]],
  crush:[{x:80,y:90,w:80,range:520,v:473,off:0.73},{x:600,y:90,w:80,range:520,v:578,off:0.82}],
  rot:[{x:625,y:300,len:130,per:2.40,off:0.19}],
  shot:[{x:1270,y:641,dir:'l',per:1.40,len:1240,v:540,off:0.80},{x:1270,y:578,dir:'l',per:1.90,len:1240,v:470,off:0.60}],
  drop:[{x:250,y:558},{x:1000,y:558},{x:430,y:438},{x:800,y:438},{x:1150,y:438}],
};
