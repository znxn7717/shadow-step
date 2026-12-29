/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser, pend, rot, shot, drop, mine. */
const level_13 =
{ name:'Stalactite Halls', hint:'Spikes drop the moment you step beneath them, crushers give you nowhere to wait. Climb anyway.',
  maxEcho:2, echoEvery:3.5, freeRec:false, lethalEcho:true, needGems:0,
  par:60, spawn:[70,641], exit:[1210,390],
  p:[[0, 660, 1280, 60], [200, 540, 220, 18], [560, 540, 220, 18], [920, 540, 220, 18], [380, 420, 180, 18], [740, 420, 180, 18], [1080, 420, 200, 18]],
  sp:[[430, 644, 50], [800, 644, 50]],
  txt:[[640, 150, "Spikes drop when you step beneath them"], [640, 330, "Crushers above, spikes below \u2014 find the gaps"]],
  crush:[{x:120,y:90,w:80,range:520,v:433,off:0.73},{x:520,y:90,w:80,range:520,v:578,off:1.00},{x:860,y:90,w:80,range:520,v:520,off:0.21}],
  shot:[{x:0,y:641,dir:'r',per:1.40,len:1240,v:540,off:0.60},{x:1270,y:578,dir:'l',per:1.90,len:1240,v:470,off:0.40}],
  drop:[{x:300,y:558},{x:660,y:558},{x:1020,y:558},{x:470,y:438},{x:830,y:438},{x:1150,y:438}],
};
