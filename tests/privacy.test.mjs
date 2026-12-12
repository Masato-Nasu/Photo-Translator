import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const app=read('app.js');
test('camera acquired after cancellation is released without attaching to video',async()=>{
 let resolve;
 const camera={getUserMedia:()=>new Promise(r=>resolve=r)};
 const sandbox={navigator:{mediaDevices:camera},document:{hidden:false},cam:{srcObject:null,play:async()=>{}},btnCapture:{},setStatus(){},stream:null,cameraEpoch:0,cameraPending:false};
 const stop=app.slice(app.indexOf('function stopCamera()'),app.indexOf('function cancelAnalysis()'));
 const start=app.slice(app.indexOf('async function initCam()'),app.indexOf('async function freezeFrame()'));
 vm.createContext(sandbox);vm.runInContext(stop+start,sandbox);
 const task=sandbox.initCam();sandbox.stopCamera();
 let stopped=0;resolve({getTracks:()=>[{stop(){stopped++}}]});
 assert.equal(await task,false);assert.equal(stopped,1);assert.equal(sandbox.cam.srcObject,null);
});
test('upload requires consent, cancels stale work and does not retry images',()=>{
 new vm.Script(app);
 assert.match(app,/window\.confirm\(/);
 assert.match(app,/await ensureServerAwake\(signal\).*\n\s*if \(runId !== lastRunId \|\| signal.aborted\) return/);
 assert.match(app,/timeoutMs: 65000,\s*retries: 0/);
 assert.match(app,/redirect:'error', credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer'/);
 assert.match(app,/drawImageToShot\(cam, w, h\);\s*stopCamera\(\)/);
 assert.match(app,/window\.addEventListener\('pagehide', suspendCapture\)/);
});
test('PWA bypasses authenticated, unknown and non-GET requests',()=>{
 const sw=read('sw.js');const handlers={};const scope='https://example.test/Photo-Translator/';
 vm.runInNewContext(sw,{self:{registration:{scope},addEventListener:(n,f)=>handlers[n]=f},URL,Set});
 for(const [url,method,headers,mode] of [[scope+'api','GET',new Headers(),'cors'],[scope+'app.js?v=20261212-security1','POST',new Headers(),'cors'],[scope,'GET',new Headers({Authorization:'fixture'}),'navigate'],[scope+'unknown','GET',new Headers(),'navigate']]){
  let intercepted=false;handlers.fetch({request:{url,method,headers,mode},respondWith:()=>intercepted=true});assert.equal(intercepted,false);
 }
 assert.match(read('index.html'),/app\.js\?v=20261212-security1/);
});
