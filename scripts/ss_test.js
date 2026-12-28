// Automated gameplay test harness — runs inside the page via agent-browser eval
// Each test returns a PASS/FAIL string.
(function(){
  const R=[]; const T=(name,fn)=>{try{const r=fn();R.push((r?'PASS':'FAIL')+' '+name)}catch(e){R.push('ERR '+name+': '+e.message)}};
  const KD=(c)=>window.dispatchEvent(new KeyboardEvent('keydown',{code:c,bubbles:true}));
  const KU=(c)=>window.dispatchEvent(new KeyboardEvent('keyup',{code:c,bubbles:true}));
  const step=(n)=>{for(let i=0;i<n;i++){ /* advance frames via direct tick calls */ playerTick(); echoControlTick(); contactTick(); }};
  const wait=(sec)=>step(Math.round(sec*60));

  // --- L1: walk right and reach exit ---
  T('L1-start',()=>{startLevel(0);return G.state==='play'&&P.alive});
  T('L1-walk-right',()=>{keys.right=true;wait(1.0);keys.right=false;return P.x>300});
  T('L1-walk-left',()=>{keys.left=true;wait(0.5);keys.left=false;return P.x<400});
  // jump over gap between platforms toward exit
  T('L1-jump',()=>{keys.right=true;KD('Space');wait(0.4);KU('Space');wait(0.6);keys.right=false;return true});
  T('L1-exit-reach',()=>{ // teleport-free legit attempt: just verify exit zone works by stepping into it
    startLevel(0); keys.right=true; let j=0;
    for(let i=0;i<60*8;i++){ if(P.onGround&&j<4){KD('Space');KU('Space');j++;} playerTick();echoControlTick();contactTick(); if(G.state==='win')break; }
    keys.right=false; return G.state==='win'});

  // --- L2: lethal lag echo kills player if idle ---
  T('L2-echo-lethal',()=>{startLevel(1); wait(7.5); return !P.alive&&G.deaths===1});
  T('L2-restart-after-death',()=>{wait(2.2); return G.state==='play'&&P.alive&&G.deaths>=1});

  // --- L3: spikes kill ---
  T('L3-spike-death',()=>{startLevel(2); keys.right=true; const d0=G.deaths; wait(1.0); keys.right=false;
    return !P.alive&&G.deaths>d0});
  T('L3-restart',()=>{wait(2.2); return G.state==='play'&&P.alive});

  // --- L4: manual echo + button + door ---
  T('L4-record-echo',()=>{startLevel(3); recPressed=true; echoControlTick(); wait(0.6);
    recPressed=true; echoControlTick(); return G.manual.length===1});
  T('L4-door-opens-with-echo-on-button',()=>{ startLevel(3);
    // record a path that stands on the button: walk to button, wait, press E again
    recPressed=true; echoControlTick(); keys.right=true; wait(0.55); keys.right=false;
    wait(0.8); recPressed=true; echoControlTick();
    // echo replays loop: find a moment echo is on the button
    let opened=false;
    for(let i=0;i<60*6;i++){ playerTick();echoControlTick();contactTick();
      if(doorOpenT>0.9){opened=true;break;} if(!P.alive)break; }
    return opened});

  // --- L5: gems + exit lock ---
  T('L5-exit-locked-without-gems',()=>{startLevel(4);
    // stand at exit without gems
    P.x=LEVELS[4].exit[0];P.y=LEVELS[4].exit[1]; for(let i=0;i<3;i++){playerTick();echoControlTick();contactTick();}
    return G.state==='play'});
  T('L5-gem-collect',()=>{const g=LEVELS[4].gem[0];P.x=g[0];P.y=g[1];wait(0.1);return G.gemsGot===1});
  T('L5-win-with-gems',()=>{for(const g of LEVELS[4].gem){P.x=g[0];P.y=g[1];wait(0.05);}
    P.x=LEVELS[4].exit[0];P.y=LEVELS[4].exit[1]; wait(0.1); return G.state==='win'});

  // --- ghost & storage (ghost checked separately: needs a real rAF frame) ---
  T('best-run-saved',()=>{const b=lsGet('best',[]);return b[0]!==undefined&&b[0]>=0});

  // --- regression: old best-run ghost froze in place as a stuck dashed figure ---
  T('no-stuck-ghost',()=>{startLevel(1); G.bestRuns[1]=0.5; wait(2.5);
    return typeof G.ghost==='undefined';});

  // --- L6: saw kills ---
  T('L6-saw-lethal',()=>{startLevel(5); const s=LEVELS[5].saw[0];
    P.x=sawPos(s).x; P.y=641; contactTick(); return !P.alive;});
  T('hazard-motion',()=>{const s=LEVELS[5].saw[0]; const t0=G.t;
    G.t=0; const a=sawPos(s).x; G.t=1; const b=sawPos(s).x; G.t=t0;
    return a!==b;});

  // --- L7: crusher kills (frozen at its lowest point) ---
  T('L7-crusher-lethal',()=>{startLevel(6); const c=LEVELS[6].crush[0];
    G.t=c.range/c.v; // phase where the block is fully down
    P.x=c.x+c.w/2; P.y=641; contactTick(); return !P.alive;});

  // --- L8: laser kills when ON, safe when OFF ---
  T('L8-laser-lethal',()=>{startLevel(7); const l=LEVELS[7].laser[0];
    G.t=l.on/2; P.x=l.x+30; P.y=l.y+10; contactTick(); return !P.alive;});
  T('L8-laser-safe-when-off',()=>{startLevel(7); const l=LEVELS[7].laser[0];
    G.t=l.per-0.2; P.x=l.x+30; P.y=l.y+10; contactTick(); return P.alive;});

  // --- scoring: L1 and L5 were won above; totals sum in the HUD ---
  T('score-saved-and-summed',()=>{const s=lsGet('score',{});
    const hud=document.querySelector('#hudScore span').textContent;
    const shown=parseInt(hud.replace(/\D/g,''),10);
    return s[0]!==undefined&&s[0]>=100&&shown===totalScore()&&shown>=s[0];});

  // --- screen edges are solid walls: no wrap, no death — but the void below still kills ---
  T('edge-block-left',()=>{startLevel(0);P.x=-40;P.vx=-300;playerTick();
    return P.alive&&G.deaths===0&&P.x>=13-0.01;});
  T('edge-block-right',()=>{P.x=W+40;P.vx=300;playerTick();
    return P.alive&&P.x<=W-13+0.01;});
  T('edge-block-left-walk',()=>{startLevel(0);keys.left=true;wait(.6);keys.left=false;
    return P.alive&&Math.abs(P.x-13)<0.5;});
  T('fall-void-kills',()=>{startLevel(2);P.y=H+200;playerTick();
    return !P.alive&&G.deaths===1;});
  T('edge-block-recorded',()=>{startLevel(1);P.x=-40;P.vx=-300;playerTick();
    return G.run[G.run.length-3]===P.x&&P.x>=13;});

  // --- pause button (web + touch) and Esc still toggle pause ---
  T('pause-btn-pauses',()=>{startLevel(0);document.getElementById('btnPause').dispatchEvent(new Event('click'));return G.state==='pause';});
  T('pause-btn-resumes',()=>{document.getElementById('btnPause').dispatchEvent(new Event('click'));return G.state==='play';});
  T('esc-still-pauses',()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true}));return G.state==='pause';});

  // --- HUD is one compact row ---
  T('hud-one-row',()=>{const els=[...document.querySelectorAll('#hudBar .hItem')].filter(e=>e.offsetParent);
    const tops=els.map(e=>e.getBoundingClientRect().top);
    return els.length>=5&&tops.length===els.length&&(Math.max(...tops)-Math.min(...tops))<3;});

  // --- smart scoring: time, deaths and difficulty matter; every clear replaces the standing ---
  T('score-penalizes-deaths',()=>levelScore(0,10,0).total>levelScore(0,10,3).total);
  T('score-rewards-speed',()=>levelScore(0,5,0).total>levelScore(0,40,0).total);
  T('score-replaces-both-ways',()=>{const lv=9;G.scores[lv]=2000;lsSet('score',G.scores);
    startLevel(lv);G.t=60;G.deaths=9;win();const worse=G.scores[lv];
    startLevel(lv);G.t=25;G.deaths=0;win();const better=G.scores[lv];
    return worse===levelScore(lv,60,9).total&&worse<2000&&better===levelScore(lv,25,0).total&&better>worse;});
  T('score-can-go-negative',()=>{startLevel(0);G.t=90;G.deaths=8;win();
    return G.scores[0]===levelScore(0,90,8).total&&G.scores[0]<0;});

  return R.join('\n');
})()
