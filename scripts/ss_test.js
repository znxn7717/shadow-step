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

  // --- scoring: a clear saves the standing; totals sum in the HUD ---
  T('score-saved-and-summed',()=>{startLevel(0);G.t=10;G.deaths=0;win();
    const s=lsGet('score',{});const shown=parseInt(document.querySelector('#hudScore span').textContent,10);
    return s[0]===levelScore(0,10,0).total&&shown===totalScore();});

  // --- screen edges are solid walls (on wide windows they sit at the screen edge: EXT per
  //     side): no wrap, no death — but the void below still kills ---
  T('edge-block-left',()=>{startLevel(0);P.x=13-EXT-40;P.vx=-300;playerTick();
    return P.alive&&G.deaths===0&&P.x>=13-EXT-0.01;});
  T('edge-block-right',()=>{P.x=W+EXT+40;P.vx=300;playerTick();
    return P.alive&&P.x<=W+EXT-13+0.01;});
  T('edge-block-left-walk',()=>{startLevel(0);P.x=13-EXT+60;keys.left=true;wait(.6);keys.left=false;
    return P.alive&&Math.abs(P.x-(13-EXT))<0.5;});
  T('fall-void-kills',()=>{startLevel(2);P.y=H+200;playerTick();
    return !P.alive&&G.deaths===1;});
  T('edge-block-recorded',()=>{startLevel(1);P.x=13-EXT-40;P.vx=-300;playerTick();
    return G.run[G.run.length-3]===P.x&&P.x>=13-EXT;});

  // --- pause button (web + touch) and Esc still toggle pause ---
  T('pause-btn-pauses',()=>{startLevel(0);document.getElementById('btnPause').dispatchEvent(new Event('click'));return G.state==='pause';});
  T('pause-btn-resumes',()=>{document.getElementById('btnPause').dispatchEvent(new Event('click'));return G.state==='play';});
  T('esc-still-pauses',()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true}));return G.state==='pause';});

  // --- HUD is one compact row ---
  T('hud-one-row',()=>{const els=[...document.querySelectorAll('#hudBar .hItem')].filter(e=>e.offsetParent);
    const tops=els.map(e=>e.getBoundingClientRect().top);
    return els.length>=5&&tops.length===els.length&&(Math.max(...tops)-Math.min(...tops))<3;});

  // --- fixed 60 Hz simulation: one second of frames gives the same state at any refresh rate ---
  T('fixed-step-any-refresh-rate',()=>{
    const run=hz=>{startLevel(0);keys.right=true;last=1e6;acc=0;
      for(let i=1;i<=hz;i++)simulate(1e6+i*1000/hz);
      keys.right=false;return [G.t,G.runTick,P.x];};
    const a=run(60);
    return [30,120,144].map(run).every(r=>Math.abs(Math.round(r[0]/TICK)-Math.round(a[0]/TICK))<=1&&Math.abs(r[1]-a[1])<=1&&Math.abs(r[2]-a[2])<8);});

  // --- responsive stage: fills the window; wide windows stretch edge platforms to the walls ---
  T('stage-fills-window',()=>{fit();const st=document.getElementById('stage');
    return st.clientWidth===innerWidth&&st.clientHeight===innerHeight&&
      cv.width===Math.round(innerWidth*Math.min(2,devicePixelRatio||1))&&EXT>=0;});
  T('wide-window-stretches-edge-platforms',()=>{fit();const e=EXT;
    const inner=platRect([300,545,200,24]),floor=platRect([0,660,1280,60]),left=platRect([0,660,340,60]);
    return inner[0]===300&&inner[2]===200&&floor[0]===-e&&Math.abs(floor[2]-(W+2*e))<1e-6&&
      left[0]===-e&&left[2]===340+e;});

  // --- smart scoring: time, deaths and difficulty matter; every clear replaces the standing ---
  T('score-penalizes-deaths',()=>levelScore(0,10,0).total>levelScore(0,10,3).total);
  T('score-rewards-speed',()=>levelScore(0,5,0).total>levelScore(0,40,0).total);
  T('score-replaces-both-ways',()=>{const lv=9;G.scores[lv]=2000;lsSet('score',G.scores);
    startLevel(lv);G.t=60;G.deaths=9;win();const worse=G.scores[lv];
    startLevel(lv);G.t=25;G.deaths=0;win();const better=G.scores[lv];
    return worse===levelScore(lv,60,9).total&&worse<2000&&better===levelScore(lv,25,0).total&&better>worse;});
  T('score-can-go-negative',()=>{startLevel(0);G.t=90;G.deaths=8;win();
    return G.scores[0]===levelScore(0,90,8).total&&G.scores[0]<0;});

  // --- deaths hurt more: escalating penalty, harsher than the old flat 120 ---
  T('score-death-penalty-escalates',()=>{const p1=levelScore(0,25,1).pen,p2=levelScore(0,25,2).pen,p3=levelScore(0,25,3).pen;
    return p1>120&&p2>2*p1&&p3>2*p2;});

  // --- series menu: one card per 10 stages; it opens the stage list ---
  T('series-one-card',()=>{buildPacks();
    return document.querySelectorAll('#packGrid .packCard').length===Math.ceil(LEVELS.length/10);});
  T('series-card-shows-total',()=>{const c=document.querySelector('#packGrid .packCard');
    return c.textContent.includes(String(totalScore()));});
  T('series-card-opens-list',()=>{document.querySelector('#packGrid .packCard').dispatchEvent(new Event('click'));
    return document.getElementById('levelsPanel').classList.contains('show')&&
      document.querySelectorAll('#stageGrid .lvCard').length===Math.min(LEVELS.length,10);});
  T('series-card-shows-name',()=>{buildPacks();
    return document.querySelector('#packGrid .packCard .n').textContent==='First Steps';});
  T('levels-title-shows-name',()=>{showLevels(0);
    return document.getElementById('levelsTitle').textContent==='LEVELS 1-10 \u00b7 FIRST STEPS';});
  T('stage-card-shows-score-not-time',()=>{const c0=[...document.querySelectorAll('#stageGrid .lvCard')][0];
    const txt=c0.querySelector('.b').textContent;
    return txt.includes(String(G.scores[0]))&&!txt.includes('s');});
  T('stage-card-negative-in-red',()=>{const c0=[...document.querySelectorAll('#stageGrid .lvCard')][0];
    return G.scores[0]<0?c0.querySelector('.b .chip').classList.contains('neg'):true;});
  T('stage-card-click-starts-level',()=>{[...document.querySelectorAll('#stageGrid .lvCard')][0].dispatchEvent(new Event('click'));
    return G.state==='play'&&G.lv===0;});
  T('levels-back-returns-title',()=>{showTitle();document.getElementById('btnBackTitle').dispatchEvent(new Event('click'));
    return document.getElementById('titleScreen').classList.contains('show')&&
      !document.getElementById('levelsPanel').classList.contains('show');});
  T('pause-levels-opens-list',()=>{startLevel(0);pause();document.getElementById('btnLevelsP').dispatchEvent(new Event('click'));
    const ok=document.getElementById('levelsPanel').classList.contains('show');showTitle();return ok;});

  return R.join('\n');
})()
