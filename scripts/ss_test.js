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

  return R.join('\n');
})()
