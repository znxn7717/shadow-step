// Runs the in-page test suite via agent-browser, using base64 to avoid quoting hell.
const {execSync}=require('child_process');
const fs=require('fs');
const path=require('path');
// Series 2 level data lives in the server database, not in the build: hand the suite the real levels
// straight from that encrypted file (opened with DB_PASSWORD, like the server does), so the stage
// replays still run against the real data.
const lvdb=()=>{try{
  return execSync(`python3 -I -c "import json,os;from dotenv import load_dotenv;from sqlcipher3 import dbapi2 as s;p='${path.join(__dirname,'..','server')}';q=chr(39);load_dotenv(p+'/.env');load_dotenv(p+'/env.example');c=s.connect(p+'/shadowstep.sqlite');c.execute('PRAGMA key = '+q+os.environ['DB_PASSWORD'].replace(q,q*2)+q);print(json.dumps({str(i):json.loads(d) for i,d in c.execute('select id,data from levels')}))"`,{encoding:'utf8'});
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
