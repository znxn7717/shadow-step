// Runs the in-page test suite via agent-browser, using base64 to avoid quoting hell.
const {execSync}=require('child_process');
const fs=require('fs');
const path=require('path');
const js=fs.readFileSync(path.join(__dirname,'ss_test.js'),'utf8');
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
