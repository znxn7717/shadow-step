/* Level component format — the unit the game engine consumes.
 Fields: name, hint, maxEcho, echoEvery, freeRec, lethalEcho, needGems,
 par, spawn, exit, p, sp, d, b, gem, txt, saw, crush, laser.  See levels_manifest.js. */
const level_10 =
{ name:'Final Trial', hint:'Everything at once: crushers, a saw, lasers — and your shadows only 3s behind. 3 gems. Good luck.',
  maxEcho:3, echoEvery:3, freeRec:false, lethalEcho:true, needGems:3,
  par:35, spawn:[70,641], exit:[1180,360],
  p:[[0,660,1280,60],[300,540,160,18],[560,450,160,18],[860,470,140,18],[1080,380,200,18]],
  gem:[[350,500],[620,410],[1160,600]],
  sp:[[200,644,60]],
  saw:[{x:1020,y:644,range:200,v:260}],
  crush:[{x:260,y:90,w:80,range:430,v:210},{x:420,y:90,w:80,range:430,v:330}],
  laser:[{x:760,y:80,len:540,per:2.4,on:1.2,vert:true},{x:1080,y:630,len:180,per:1.8,on:0.9}],
  txt:[[640,120,'THE FINAL TRIAL — no calm, no mercy']],
};
