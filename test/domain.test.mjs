import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../src/server.mjs';
delete process.env.APP_API_KEY;
test('domain workflow',async()=>{const app=createApp(':memory:');const call=(path,body={},method='POST')=>app.dispatch(method,'/api/'+path,body);try{
await call('ingest',{logs:[{service:'api',level:'error',message:'Timeout 12'},{service:'api',level:'error',message:'Timeout 13'}]});assert.equal((await call('incidents',{},'GET'))[0].count,2);assert.equal((await call('overview',{},'GET')).totals[0].count,2);
}finally{app.close();}});
test('health, operation catalogue and HTTP validation',async()=>{const a=createApp(':memory:');await new Promise(r=>a.server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+a.server.address().port;try{assert.equal((await fetch(base+'/health').then(r=>r.json())).ok,true);assert.ok(Array.isArray(await fetch(base+'/api/operations').then(r=>r.json())));assert.equal((await fetch(base+'/api/missing')).status,404);assert.equal((await fetch(base+'/')).status,200);}finally{a.close();}});
