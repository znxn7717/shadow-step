/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser, pend, rot, shot, drop, mine. */
const level_18 =
{ name:'Deadlock', hint:'Mines underfoot, bolts at both heights, a blade over the ledges. Three gems, no safe floor.',
  maxEcho:3, echoEvery:2.5, freeRec:false, lethalEcho:true, needGems:3,
  par:75, spawn:[70,641], exit:[1210,610],
  p:[[0, 660, 1280, 60], [250, 540, 200, 18], [600, 540, 200, 18], [950, 540, 200, 18]],
  gem:[[350, 520], [700, 520], [1050, 520]],
  txt:[[640, 150, "Mines underfoot, bolts at both heights"], [640, 330, "Three gems \u2014 no safe floor"]],
  laser:[{x:700,y:60,len:600,per:2.30,on:2.00,vert:true,off:1.23},{x:900,y:60,len:600,per:2.60,on:2.30,vert:true,off:0.92}],
  pend:[{x:500,y:120,len:500,amp:.75,per:2.10,off:0.54}],
  shot:[{x:1270,y:641,dir:'l',per:1.20,len:1240,v:540,off:0.30},{x:1270,y:578,dir:'l',per:1.70,len:1240,v:470,off:1.00}],
  mine:[{x:180,y:652},{x:520,y:652},{x:860,y:652},{x:1150,y:652}],
};
