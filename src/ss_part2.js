"use strict";
/* ================= SHADOW STEP — engine core ================= */
const cv=document.getElementById('cv'), ctx=cv.getContext('2d');
const W=1280,H=720; // designed level grid (units); fit() maps it onto the window
let EXT=0; // extra units per side on windows wider than 16:9 (set by fit())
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
  if(e.target&&e.target.tagName==='INPUT')return; // typing a form field (the ProPlay wallet address) is not game input
  if(e.repeat){const m=KEYMAP[e.code];if(m)keys[m]=true;return;}
  if(e.code==='KeyE')recPressed=true;
  if(e.code==='KeyR'&&G.state==='play')startLevel(G.lv);
  if(e.code==='KeyM')toggleMute();
  if(e.code==='Escape'){G.state==='play'?pause():G.state==='pause'&&resume();}
  const m=KEYMAP[e.code];
  if(m){ if(m==='jump'&&!keys.jump)jumpPressed=true; keys[m]=true; anyKeyStart=true;
    if(['play','ready'].includes(G.state))e.preventDefault(); }
});
addEventListener('keyup',e=>{const m=KEYMAP[e.code];
  if(m==='jump'&&P&&P.vy<0)P.vy*=.45; // variable jump height: release early = short hop
  if(m)keys[m]=false;});
/* touch: touch builds show the movement buttons and their layout editor */
const TOUCH='ontouchstart' in window||navigator.maxTouchPoints>0;
const touchUI=document.getElementById('touch');
function bindT(id,fn){
  const el=document.getElementById(id);
  const on=e=>{if(G.state==='layout')return;e.preventDefault();el.classList.add('pressed');fn(true)}; // inert in the layout editor
  const off=e=>{if(G.state==='layout')return;e.preventDefault();el.classList.remove('pressed');fn(false)};
  el.addEventListener('touchstart',on,{passive:false});el.addEventListener('touchend',off);
  el.addEventListener('touchcancel',off);el.addEventListener('mousedown',on);el.addEventListener('mouseup',off);
  el.addEventListener('mouseleave',()=>{if(el.classList.contains('pressed')){el.classList.remove('pressed');fn(false)}});
}
bindT('tLeft',v=>keys.left=v); bindT('tRight',v=>keys.right=v);
bindT('tJump',v=>{keys.jump=v; if(v){jumpPressed=true;anyKeyStart=true;} else if(P&&P.vy<0)P.vy*=.45;});
const recOn=e=>{if(G.state!=='layout'){e.preventDefault();recPressed=true;}};
document.getElementById('tRec').addEventListener('touchstart',recOn,{passive:false});
document.getElementById('tRec').addEventListener('mousedown',recOn);
// pause button: visible on web and touch alike (Esc still toggles too)
const btnPause=document.getElementById('btnPause');
btnPause.addEventListener('touchstart',e=>{e.preventDefault();G.state==='play'?pause():(G.state==='pause'&&resume());},{passive:false});
btnPause.addEventListener('click',()=>{G.state==='play'?pause():(G.state==='pause'&&resume());});
if(TOUCH)touchUI.classList.add('on');
document.body.classList.toggle('touch',TOUCH); // the layout editor is a menu option on touch builds only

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

/* levels: per-level components, loaded via manifest */
//__LEVELS_MANIFEST__

/* shadows are monochrome gray: one color, no variety (player stays white) */
const ECHO_COLOR='#9a9a9a';
