import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,score,learn,rank} from '../src/score.js';
import {demo,live,validate,parseInput,schema} from '../server/rating.js';
import {presets} from '../server/presets.js';

test('weighted scoring, clipping and the extraction boundary',()=>{
  assert.equal(score([100,100,100,0],initial),100);
  assert.equal(score([0,0,0,100],initial),0);
  assert.equal(score([80,80,80,0],initial),80);
  assert.equal(score([100,50,0,0],initial),53);
});
test('bait independently reduces an equally stimulating clip',()=>{
  assert.equal(score([90,90,90,0],initial),90);
  assert.equal(score([90,90,90,80],initial),58);
});
test('both votes change ordering and keep parameters bounded',()=>{
  const items=demo(presets['生成AI'],'生成AI');
  const up=learn(initial,items[1].axes,1);
  const down=learn(up,items[3].axes,-1);
  assert.equal(rank(items,up)[0].id,1);assert.equal(rank(items,down)[0].id,0);
  let p=initial;
  for(let i=0;i<500;i++)p=learn(p,[0,40,100,90],1);
  assert.ok(p.weights.every(w=>w>=0.04));
  assert.ok(Math.abs(p.weights.reduce((a,b)=>a+b)-1)<1e-9);
  assert.equal(p.penalty,0.1);
});
test('three original bundles have complete, reproducible demo results',()=>{
  for(const genre of Object.keys(presets)){
    const items=demo(parseInput({genre,preset:true}),genre);
    assert.equal(items.length,15);
    assert.equal(rank(items,initial).filter(x=>x.score>=80).length,4);
    assert.ok(items.every(x=>x.reason&&x.core));
  }
});
test('free input keeps assignments and rejects excess without truncation',()=>{
  const clips=parseInput({genre:'料理',text:'温度を比べる｜2杯の差を測る\n衝撃！最強の料理'});
  assert.equal(clips[0].note,'2杯の差を測る');
  const [a,b]=demo(clips,'料理');
  assert.ok(a.axes[3]<b.axes[3] && a.axes[1]>b.axes[1]);
  assert.doesNotThrow(()=>demo(clips,'constructor'));
  assert.throws(()=>parseInput({genre:'料理',text:'A\n'.repeat(21)}));
  assert.throws(()=>parseInput({genre:'料理',text:' '}));
});
const clips=[{title:'甲',note:''},{title:'乙',note:''}];
const row={id:0,surprise:99,density:55,spark:88,bait:4,core:'実験の条件を変えて比較できる。',reason:'結果はこれから検証する。'};
test('structured JSON requires all four axes, valid values, unique complete IDs and explanations',()=>{
  assert.deepEqual(validate([{...row,id:1},row],clips).map(r=>r.title),['甲','乙']);
  for(const bad of [[row],[row,row],[row,{...row,id:2}],[row,{...row,id:1,spark:101}],
    [row,{...row,id:1,bait:null}],[row,{...row,id:1,density:1.5}],[row,{...row,id:1,core:' '}],
    [row,{...row,id:1,extra:true}]])assert.throws(()=>validate(bad,clips));
});
test('Gemini request sends original texts and genre with schema, leaves calibrations local',async()=>{
  const client={models:{generateContent:async request=>{
    assert.equal(request.config.responseMimeType,'application/json');
    assert.deepEqual(request.config.responseJsonSchema,schema);
    assert.deepEqual(JSON.parse(request.contents),{genre:'料理',clips:[{id:0,...clips[0]}]});
    return {text:JSON.stringify([row])};
  }}};
  const [r]=await live([{...clips[0],axes:[0,0,0,0]}],'料理','test','test-model',client);
  assert.equal(r.axes[0],99);
});
