/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser.  See levels_manifest.js. */
const level_9 =
{ name:'Gauntlet', hint:'Saws and lasers together, echoes 4s behind. No calm stretch — plan the whole route.',
  maxEcho:3, echoEvery:4, freeRec:false, lethalEcho:true, needGems:0,
  par:30, spawn:[70,641], exit:[1180,360],
  p:[[0,660,1280,60],[520,540,200,18],[760,470,140,18],[1000,400,180,18]],
  sp:[[180,644,60],[1120,644,60]],
  saw:[{x:280,y:644,range:220,v:220},{x:540,y:524,range:160,v:150}],
  laser:[{x:740,y:80,len:520,per:2.2,on:1.1,vert:true}],
  txt:[[430,300,'One hazard at a time was practice'],[640,120,'Now it is all of them']],
};
