const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
function setup(rpc) {
  let api, now=0;
  const document = {hidden:false};
  const code = fs.readFileSync(path.join(__dirname,'../lib/client.js'),'utf8')
    .replace("return { inject: ['slots'", "return { createOpsPoller, hudOps, inject: ['slots'");
  vm.runInNewContext(code,{Date:{now:()=>now},document,window:{__ModuleLoader__:{load:m=>api=m.factory(()=>({}))}}});
  const updates=[], ids=[...'ABCDE'], view={ids,activity:Object.fromEntries(ids.map(id=>[id,'working']))};
  view.ops=api.hudOps(ids,view.activity,'A',{});
  const poller=api.createOpsPoller(()=>view,(_,body)=>rpc([...body.workspaces]),counts=>updates.push({...counts}));
  return {...poller,view,document,updates,advance:ms=>now+=ms};
}
test('poll the rendered four, then follow children past parent idle until an explicit zero',async()=>{
  const calls=[];
  let answer={ok:true,value:{E:2}};
  const r=setup(ids=>{calls.push(ids);return answer;});
  await r.poll(); assert.deepEqual(calls[0],[...'BCDE']);
  r.view.ops=[]; r.view.activity={};
  await r.poll();assert.deepEqual(calls[1],['E']);
  answer={ok:true,value:{E:0},partial:['E']};await r.poll();
  assert.deepEqual(r.updates,[{E:2}]);
  answer={ok:true,value:{E:0}};await r.poll();await r.poll();
  assert.equal(calls.length,4);assert.deepEqual(r.updates,[{E:2},{}]);
});
test('OPS expires stale samples without overlapping requests or repainting after disposal',async()=>{
  let resolve,calls=0;
  const r=setup(()=>++calls===1?{ok:true,value:{B:3}}:new Promise(done=>resolve=done));
  r.document.hidden=true;await r.poll();assert.equal(calls,0);
  r.document.hidden=false;await r.poll();const inFlight=r.poll();await r.poll();assert.equal(calls,2);
  r.advance(32000);await r.poll();assert.deepEqual(r.updates,[{B:3},{}]);
  r.dispose();resolve({ok:true,value:{B:4}});await inFlight;assert.equal(r.updates.length,2);
});
