// API keys stay outside the repository and are never printed: model/ingest/keys.js against a fake CollegeFootballData.
const assert=require('assert'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sa-keys-'));let auth=null;
const srv=http.createServer((q,r)=>{auth=q.headers.authorization;if(auth!=='Bearer abcd1234'){r.writeHead(401);return r.end()}
 r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify({tierName:'Free',monthlyLimit:1000,remainingCalls:999}))});
(async()=>{await new Promise(r=>srv.listen(0,r));process.env.SA_KEY_DIR=dir;process.env.SA_CFBD_BASE=`http://127.0.0.1:${srv.address().port}/`;delete process.env.CFBD_API_KEY;
 const K=require('../model/ingest/keys.js');
 assert.strictEqual(K.readKey('cfbd'),null);assert.throws(()=>K.authHeaders('cfbd'),/No cfbd key/);
 fs.writeFileSync(K.keyFile('cfbd'),'abcd1234\n');assert.strictEqual(K.readKey('cfbd'),'abcd1234');
 assert.strictEqual(K.authHeaders('cfbd').Authorization,'Bearer abcd1234');
 assert.ok(!K.mask('abcd1234').includes('abcd'),'never shows the key');
 process.env.CFBD_API_KEY='zzzz9999';assert.strictEqual(K.readKey('cfbd'),'zzzz9999');delete process.env.CFBD_API_KEY;
 // the key file is outside the project folder
 assert.ok(!path.resolve(K.keyFile('cfbd')).startsWith(path.resolve(__dirname,'..')));
 // check: prints tier and calls, never the key
 const out=[],log=console.log;console.log=(...x)=>out.push(x.join(' '));
 let code=await K.check('cfbd');console.log=log;
 assert.strictEqual(code,0);assert.ok(out.some(l=>/Free tier, 999 of 1000 calls left/.test(l)),out.join('|'));assert.ok(!out.join(' ').includes('abcd1234'));
 fs.writeFileSync(K.keyFile('cfbd'),'wrongkey');out.length=0;console.log=(...x)=>out.push(x.join(' '));code=await K.check('cfbd');console.log=log;
 assert.strictEqual(code,1);assert.ok(out.some(l=>/refused/.test(l)));
 srv.close();fs.rmSync(dir,{recursive:true,force:true});console.log('keys: all checks passed')})().catch(e=>{console.error(e);process.exit(1)});
