import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './style.css';
import { axisNames, initial, learn, rank } from './score.js';
import { drawSpectrum } from './plot.js';
import { exportCard } from './export.js';

const $ = id => document.getElementById(id);
const escape = s => String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const storeKey='doparity-profile-v1';
let profile=initial, count=0;
try {
  const saved=JSON.parse(localStorage.getItem(storeKey));
  if(saved && saved.weights?.length===3 && saved.weights.every(w=>Number.isFinite(w)&&w>0&&w<1) &&
    Math.abs(saved.weights.reduce((a,b)=>a+b)-1)<1e-6 && saved.penalty>=0.1 && saved.penalty<=0.9 &&
    Number.isSafeInteger(saved.count) && saved.count>=0) {profile=saved;count=saved.count;}
} catch { /* Storage is optional. */ }
let items=[], rows=[], genre='', source='', mode='', busy=false, chosen=new Set(), manual=false;
const votes=new Map();
function notice(text) { $('status').textContent=text; }
function weights() {
  $('weights').innerHTML=[...profile.weights,profile.penalty].map((w,i)=>
    '<div class="weight"><span>'+axisNames[i]+'</span><meter min="0" max="1" value="'+w+'"></meter><b>'+(i===3?'×'+w.toFixed(2):Math.round(100*w)+'%')+'</b></div>').join('');
  $('learn-count').textContent=count?'この端末で '+count+' 回学習':'初期プロファイル';
}
function feedback(id) {
  const vote=votes.get(id);
  return '<div class="feedback">'+[1,-1].map(v=>'<button data-vote="'+v+'" data-id="'+id+'" '+(vote?'disabled':'')+' aria-pressed="'+(vote===v)+'">'+(v===1?'🔥 刺さった':'💤 違った')+'</button>').join('')+'</div>';
}
function crystal(row,i) {
  const selected=chosen.has(row.id);
  return '<article class="crystal"><div class="readout"><span>純度</span><b>'+row.score.toFixed(1)+'</b><small>/ 100</small></div><div class="item"><div class="itemtop"><span>抽出順位 '+(i+1)+'</span><label><input aria-label="採集 '+escape(row.title)+'" type="checkbox" data-select="'+row.id+'" '+(selected?'checked':'')+(!selected && chosen.size>=3?' disabled':'')+'>採集</label></div><h3>'+escape(row.title)+'</h3><p>'+escape(row.core)+'</p><div class="axes">'+axisNames.map((n,k)=>'<div><span>'+n+'</span><b>'+row.axes[k]+'</b><i style="--value:'+row.axes[k]+'%"></i></div>').join('')+'</div>' + feedback(row.id) + '</div></article>';
}
function render() {
  rows=rank(items,profile);
  const high=rows.filter(r=>r.score>=80), low=rows.filter(r=>r.score<80);
  chosen=new Set(manual?[...chosen].filter(id=>high.some(r=>r.id===id)):high.slice(0,3).map(r=>r.id));
  $('high-count').textContent=high.length+'件';
  $('batch').textContent=genre?genre+' ／ '+source+' '+rows.length+'件':'素材を選択';
  $('high').innerHTML=high.map(crystal).join('') || '<p class="empty">'+(rows.length?'今回は80点に届いた素材がありません。隔離した素材の理由を確認できます。':'素材集を選ぶと、純度80点以上のクリップがここに並びます。')+'</p>';
  $('noise-summary').textContent='ノイズ '+low.length+'件を濾過済';
  $('low').innerHTML=low.map(r=>'<div class="discard"><b>'+r.score.toFixed(1)+'</b><div><strong>'+escape(r.title)+'</strong><p>'+escape(r.reason)+'</p>'+feedback(r.id)+'</div></div>').join('');
  $('picked').textContent=chosen.size+' / 3 件を選択中';
  $('download').disabled=!chosen.size||busy;
  $('spectrum-count').textContent=rows.length+' 件の分布';
  weights();drawSpectrum($('plot'),rows);
}
function lock(on) {
  busy=on;
  document.querySelectorAll('#presets button,#input button').forEach(b=>b.disabled=on);
  $('high').inert=on;$('download').disabled=on||!chosen.size;
  $('high').setAttribute('aria-busy',String(on));
}
async function filter(payload) {
  if(busy) return;
  lock(true);notice('採点中…');
  try {
    const res=await fetch('/api/filter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const data=await res.json();
    if(!res.ok) throw Error(data.error);
    items=data.items;genre=payload.genre;source=payload.preset?'創作素材集':'自分のクリップ';
    votes.clear();manual=false;chosen.clear();$('noise').open=false;
    for(const b of $('presets').children) b.setAttribute('aria-pressed',String(payload.preset===true && b.dataset.genre===genre));
    $('genre').value=genre;
    $('engine').textContent=data.mode+'採点';
    notice('');render();
  } catch(e) {notice(e.message || '採点に失敗しました。再試行してください。');}
  finally {lock(false);}
}
$('presets').addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b) filter({genre:b.dataset.genre,preset:true});
});
$('input').onsubmit=e=>{e.preventDefault();filter({genre:$('genre').value.trim(),text:$('clips').value});};
$('high').addEventListener('change',e=>{
  if(!e.target.matches('[data-select]')) return;
  manual=true;const id=Number(e.target.dataset.select);
  if(e.target.checked && chosen.size<3) chosen.add(id);else chosen.delete(id);
  render();$('high').querySelector('[data-select="'+id+'"]')?.focus({preventScroll:true});
});
document.querySelector('.results').addEventListener('click',e=>{
  const b=e.target.closest('button[data-vote]');if(!b||busy) return;
  const id=Number(b.dataset.id),vote=Number(b.dataset.vote),before=rows.findIndex(r=>r.id===id);
  if(votes.has(id))return;
  const row=rows[before];
  profile=learn(profile,row.axes,vote);votes.set(id,vote);count++;
  try {localStorage.setItem(storeKey,JSON.stringify({...profile,count}));} catch { /* Usable in memory. */ }
  render();
  const after=rows.findIndex(r=>r.id===id);
  notice('好みを更新　「'+row.title+'」 '+(before+1)+'位 → '+(after+1)+'位');
});
$('download').onclick=async()=>{
  try {await exportCard(rows.filter(r=>chosen.has(r.id)),profile,genre);notice('採集記録をPNGに書き出しました。');}
  catch {notice('PNGを書き出せませんでした。再試行してください。');}
};
new ResizeObserver(()=>drawSpectrum($('plot'),rows)).observe($('plot').parentElement);
render();
try {
  const response=await fetch('/api/mode');
  if(!response.ok)throw Error();
  mode=(await response.json()).mode;
  $('engine').textContent=mode+'採点';
  $('input-help').textContent=mode==='Gemini'?'入力した素材を Gemini に送信します。':'デモは文中の比較・数値・手順・煽り語を採点します。';
  if(mode==='デモ')await filter({genre:'生成AI',preset:true});
} catch {notice('採点サーバーに接続できません。');}
