"use strict";
/* ================= SHADOW STEP — engine core ================= */
const cv=document.getElementById('cv'), ctx=cv.getContext('2d');
const W=1280,H=720; // fixed internal resolution, scaled by CSS
const TICK=1/60, TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
function faNum(s){return String(s);} // English build: identity (kept for compat)
function fmtTime(t){return t.toFixed(2)+'s';}

/* ---------- audio: tiny synth, no assets ---------- */
let AC=null, sndOn=true;
function ac(){ if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}} if(AC&&AC.state==='suspended')AC.resume(); return AC; }
function tone(f,dur,type='square',vol=.06,slide=0){
  if(!sndOn||!ac())return;
  const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+slide),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur+.02);
}
const SFX={
  jump:()=>tone(300,.14,'square',.05,260),
  land:()=>tone(150,.06,'triangle',.05),
  rec:()=>{tone(700,.1,'sawtooth',.04,-200);tone(1000,.06,'square',.03)},
  echoIn:()=>tone(160,.3,'sawtooth',.06,-60),
  death:()=>{tone(220,.35,'sawtooth',.09,-160);tone(110,.5,'square',.07,-70)},
  win:()=>{[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.18,'triangle',.07),i*95))},
  btn:()=>tone(500,.05,'square',.035),
  coin:()=>{tone(900,.07,'square',.05);setTimeout(()=>tone(1350,.1,'square',.05),60)},
  tick:()=>tone(180,.03,'square',.025),
};

/* ---------- input ---------- */
const keys={left:false,right:false,jump:false};
let jumpPressed=false, recPressed=false, anyKeyStart=false;
const KEYMAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',ArrowUp:'jump',KeyW:'jump'};
addEventListener('keydown',e=>{
  if(e.repeat){const m=KEYMAP[e.code];if(m)keys[m]=true;return;}
  if(e.code==='KeyE')recPressed=true;
  if(e.code==='KeyR'&&G.state==='play')startLevel(G.lv);
  if(e.code==='KeyM')toggleMute();
  if(e.code==='KeyG')toggleGhost();
  if(e.code==='Escape'){G.state==='play'?pause():G.state==='pause'&&resume();}
  const m=KEYMAP[e.code];
  if(m){ if(m==='jump'&&!keys.jump)jumpPressed=true; keys[m]=true; anyKeyStart=true;
    if(['play','ready'].includes(G.state))e.preventDefault(); }
});
addEventListener('keyup',e=>{const m=KEYMAP[e.code];
  if(m==='jump'&&P&&P.vy<0)P.vy*=.45; // variable jump height: release early = short hop
  if(m)keys[m]=false;});
/* touch */
const touchUI=document.getElementById('touch');
function bindT(id,fn){
  const el=document.getElementById(id);
  const on=e=>{e.preventDefault();el.classList.add('pressed');fn(true)};
  const off=e=>{e.preventDefault();el.classList.remove('pressed');fn(false)};
  el.addEventListener('touchstart',on,{passive:false});el.addEventListener('touchend',off);
  el.addEventListener('touchcancel',off);el.addEventListener('mousedown',on);el.addEventListener('mouseup',off);
  el.addEventListener('mouseleave',()=>{if(el.classList.contains('pressed')){el.classList.remove('pressed');fn(false)}});
}
bindT('tLeft',v=>keys.left=v); bindT('tRight',v=>keys.right=v);
bindT('tJump',v=>{keys.jump=v; if(v){jumpPressed=true;anyKeyStart=true;} else if(P&&P.vy<0)P.vy*=.45;});
document.getElementById('tRec').addEventListener('touchstart',e=>{e.preventDefault();recPressed=true;},{passive:false});
document.getElementById('tRec').addEventListener('mousedown',e=>{e.preventDefault();recPressed=true;});
document.getElementById('tPause').addEventListener('touchstart',e=>{e.preventDefault();G.state==='play'?pause():resume();},{passive:false});
if('ontouchstart' in window || navigator.maxTouchPoints>0) touchUI.classList.add('on');

/* ---------- quips ---------- */
const QUIPS_DIE=[
 'You killed yourself. Maybe see a therapist.',
 'Your shadow asked: "where have you been?"',
 'Your past self is angry with you.',
 'Fighting yourself is the oldest duel in history.',
 'Shadow: I missed you, so I came to hug you!',
 'Defeated by yourself — at least one of you is unbeatable!',
 'How unpredictable... to yourself!',
 'Your previous run is taking revenge.',
];
const QUIPS_WIN=[
 'Your shadows came up short this time.',
 'Next time, beat yourself too!',
 'Your second self is improving.',
 'Your future self is proud. Probably.',
 'Reached the goal without kissing your shadow!',
];
const QUIP=k=>k[Math.floor(Math.random()*k.length)];

/* echo palette */
const ECHO_COLORS=['#7c5cff','#ff9f1c','#3ef0a0','#ff5ce1','#4dd2ff','#ffe14d'];

/* ================= LEVELS =================
 p [x,y,w,h] platform | spawn [x,y] | exit [x,y] center
 sp [x,y,w] spikes (y = floorTop-16) | d [x,y,w,h,ch] door needing channel ch
 b [x,y,ch] floor button | gem [x,y] | txt [x,y,str] sign
 maxEcho: lag-shadow count | echoEvery: lag seconds (0 = none)
 freeRec: unlimited E-record echoes | lethalEcho: echoes kill
 needGems: gems required | */
const LEVELS=[
{ name:'Hello Shadows', hint:'Reach the green exit — controls: arrows + Space',
  maxEcho:1, echoEvery:0, freeRec:true, lethalEcho:false, needGems:0,
  spawn:[60,641], exit:[1180,610],
  p:[[0,660,1280,60],[300,545,200,24],[640,455,200,24],[950,545,200,24]],
  txt:[[180,600,'E = record a shadow (safe here, try it!)'],[640,400,'Your recorded shadow replays your path']],
},
{ name:'First Shadow', hint:'Shadows retrace your path 6s behind you — and they are lethal! No standing still.',
  maxEcho:3, echoEvery:6, freeRec:false, lethalEcho:true, needGems:0,
  spawn:[70,641], exit:[1200,360],
  p:[[0,660,1280,60],[420,560,180,24],[720,470,180,24],[980,400,300,24]],
  sp:[[380,644,60],[660,644,60]],
  txt:[[140,590,'Jump over your own shadow to pass it!']],
},
{ name:'No Standing', hint:'5-second delay. Shadows copy everything you do. Keep moving! (release Space early = short hop)',
  maxEcho:3, echoEvery:5, freeRec:false, lethalEcho:true, needGems:0,
  spawn:[70,641], exit:[1210,610],
  p:[[0,660,340,60],[460,660,280,60],[880,660,400,60],[560,500,120,18]],
  sp:[[120,644,90]],
  txt:[[190,590,'Spikes = instant death'],[600,590,'Short hop: release Space early']],
},
{ name:'Team Up', hint:'Press E, stand on the button, press E again — your shadow holds the door for you! (shadows are friendly here)',
  maxEcho:2, echoEvery:0, freeRec:true, lethalEcho:false, needGems:0,
  spawn:[80,641], exit:[1180,610],
  p:[[0,660,1280,60],[420,545,150,18],[700,530,160,18]],
  b:[[180,648,1]], d:[[520,380,60,280,1]],
  txt:[[300,590,'1) Press E, walk to the button and stand'],[730,480,'2) Press E again — your shadow holds it, go!']],
},
{ name:'Treasure Box', hint:'Prototype finale: 4-second delay, collect 3 gems. Your old friend is waiting...',
  maxEcho:3, echoEvery:4, freeRec:false, lethalEcho:true, needGems:3,
  spawn:[640,641], exit:[260,490],
  p:[[0,660,1280,60],[200,540,180,24],[900,540,180,24],[500,440,280,24]],
  gem:[[940,490],[340,490],[525,390]],
  sp:[[420,644,120],[780,644,100],[560,424,160]],
  txt:[[640,120,'Prototype finale: 3 gems, then the exit!']],
},
];
