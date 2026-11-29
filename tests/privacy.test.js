import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'vite';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import net from 'node:net';

test('a server-only sentinel is absent from a fresh browser build and HTTP responses',async t=>{
  const key='private-'+crypto.randomUUID();
  const out=await mkdtemp(join(tmpdir(),'doparity-build-'));
  t.after(()=>rm(out,{recursive:true,force:true}));
  const previous=process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY=key;
  try {await build({logLevel:'silent',build:{outDir:out,emptyOutDir:true}});}
  finally {if(previous===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=previous;}
  for(const name of await readdir(out,{recursive:true})){
    if(!/\.(js|html|css)$/.test(name))continue;
    const asset=await readFile(join(out,name),'utf8');
    assert.ok(!asset.includes(key) && !asset.includes('GEMINI_API_KEY') && !asset.includes('@google/genai'));
  }
  const socket=net.createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');
  const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
  const child=spawn(process.execPath,['server/start.js'],{env:{...process.env,PORT:String(port),GEMINI_API_KEY:key},stdio:['ignore','pipe','pipe']});
  t.after(()=>child.kill());
  await once(child.stdout,'data');
  const base='http://127.0.0.1:'+port;
  const result=await fetch(base+'/api/mode');
  assert.deepEqual(await result.json(),{mode:'Gemini'});
  for(const path of ['/.env','/server/start.js','/package.json']){
    const r=await fetch(base+path);
    assert.equal(r.status,404);assert.ok(!(await r.text()).includes(key));
  }
});
