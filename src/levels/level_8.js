/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser.  See levels_manifest.js. */
const level_8 =
{ name:'Laser Gap', hint:'Lasers blink on a timer. Cross while they are dark — and collect 2 gems to unlock the exit.',
  maxEcho:3, echoEvery:5, freeRec:false, lethalEcho:true, needGems:2,
  par:25, spawn:[70,641], exit:[1210,360],
  p:[[0,660,1280,60],[380,540,160,18],[740,460,160,18],[1020,380,160,18]],
  gem:[[450,500],[810,420]],
  sp:[[300,644,60]],
  laser:[{x:200,y:630,len:300,per:3,on:1.4},{x:700,y:100,len:460,per:2.5,on:1.2,vert:true},{x:880,y:350,len:300,per:2,on:1}],
  txt:[[340,525,'Blink... blink... GO'],[1150,270,'Gems unlock the exit']],
};
