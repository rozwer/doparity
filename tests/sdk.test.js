import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {GoogleGenAI} from '@google/genai';
import {live} from '../server/rating.js';

test('installed Gemini SDK transmits schema and decodes the provider response over HTTP',async t=>{
  let request;
  const server=createServer(async (req,res)=>{
    const parts=[];
    for await (const part of req)parts.push(part);
    request={url:req.url,config:JSON.parse(Buffer.concat(parts)).generationConfig};
    const rated=[{id:0,surprise:93,density:94,spark:91,bait:2,core:'同じ素材を比較できる。',reason:'比較の件数は少ない。'}];
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({candidates:[{content:{role:'model',parts:[{text:JSON.stringify(rated)}]},finishReason:'STOP'}]}));
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>server.close());
  const client=new GoogleGenAI({apiKey:'fixture',httpOptions:{baseUrl:'http://127.0.0.1:'+server.address().port}});
  const [row]=await live([{title:'味見',note:'同じ出汁で温度を比べる。'}],'料理','fixture','gemini-3.8-flash',client);
  assert.match(request.url,/gemini-3\.8-flash:generateContent/);
  assert.equal(request.config.responseMimeType,'application/json');
  assert.ok(request.config.responseJsonSchema.items.required.includes('bait'));
  assert.deepEqual(row.axes,[93,94,91,2]);
});
