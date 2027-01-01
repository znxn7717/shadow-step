// Runs the in-page test suite via agent-browser, using base64 to avoid quoting hell.
const {execSync}=require('child_process');
const fs=require('fs');
const path=require('path');
// Series 2 level data lives in the server database, not in the build: hand the suite the real levels
// straight from that file (its data column decrypted with DB_CRYPTOGRAPHY_KEY, like the server does), so the stage
// replays still run against the real data.
const lvdb=()=>{try{
  return execSync(`python3 -I -c "import json,os,sqlite3,sys;from dotenv import load_dotenv;p='${path.join(__dirname,'..')}';load_dotenv(p+'/.env');load_dotenv(p+'/env.example');sys.path.insert(0,p+'/server');from level_crypto import decrypt;c=sqlite3.connect(p+'/server/shadowstep.sqlite');print(json.dumps({str(i):json.loads(decrypt(d)) for i,d in c.execute('select id,data from levels')}))"`,{encoding:'utf8'});
}catch(e){console.log('WARN: could not read server/shadowstep.sqlite - the series 2 stage replays will fail');return '{}';}};
const js='window.__SS_DB='+lvdb()+';\n'+fs.readFileSync(path.join(__dirname,'ss_test.js'),'utf8');
const b64=Buffer.from(js).toString('base64');
const cmd=`agent-browser eval "eval(atob('${b64}'))"`;
try{
  const out=execSync(cmd,{encoding:'utf8',timeout:150000,maxBuffer:10*1024*1024});
  console.log(out);
}catch(e){
  console.log('--- STDOUT ---');console.log((e.stdout||'').slice(-4000));
  console.log('--- STDERR ---');console.log((e.stderr||'').slice(-4000));
  process.exit(1);
}
