import {axisNames} from './score.js';

function lines(ctx, text, width, limit) {
  const rows = [''];
  const kinsoku = /^[、。！？）」』】・：；]/;
  for (const char of text) {
    const i = rows.length-1;
    if (ctx.measureText(rows[i]+char).width <= width || (kinsoku.test(char) && rows[i].length > 0)) rows[i]+=char;
    else if (rows.length < limit) rows.push(char);
    else {rows[i]=Array.from(rows[i]).slice(0,-1).join('')+'…'; break;}
  }
  return rows;
}
export async function exportCard(rows, profile, genre) {
  const canvas=document.createElement('canvas');
  canvas.width=1080; canvas.height=530+rows.length*205;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f7f5ef';ctx.fillRect(0,0,1080,canvas.height);
  ctx.fillStyle='#242823';ctx.fillRect(0,0,1080,220);
  ctx.fillStyle='#ff895a';ctx.font='bold 74px "Barlow Condensed",sans-serif';ctx.fillText('Doparity',56,90);
  ctx.fillStyle='#fff';ctx.font='bold 38px sans-serif';ctx.fillText('結晶の採集記録',58,158);
  ctx.fillStyle='#d0d6ca';ctx.font='24px sans-serif';ctx.fillText(lines(ctx,genre,420,1)[0],565,159);
  rows.forEach((row,i)=>{
    const y=284+i*205;
    ctx.fillStyle='#b13e17';ctx.font='bold 72px "Barlow Condensed",sans-serif';ctx.fillText(row.score.toFixed(1),55,y+24);
    ctx.fillStyle='#242823';ctx.font='bold 34px sans-serif';
    lines(ctx,row.title,795,2).forEach((s,j)=>ctx.fillText(s,224,y+j*43));
    ctx.fillStyle='#555b51';ctx.font='25px sans-serif';
    lines(ctx,row.core,795,2).forEach((s,j)=>ctx.fillText(s,224,y+90+j*35));
    ctx.fillStyle='#cbcbbd';ctx.fillRect(56,y+151,968,2);
  });
  const end=canvas.height-196;
  ctx.fillStyle='#242823';ctx.font='bold 30px sans-serif';ctx.fillText('好みの重み',56,end);
  [...profile.weights,profile.penalty].forEach((w,i)=>{
    const x=56+i*245;ctx.font='24px sans-serif';ctx.fillText(axisNames[i],x,end+57);
    ctx.font='bold 46px "Barlow Condensed",sans-serif';ctx.fillText(i===3?'×'+w.toFixed(2):Math.round(w*100)+'%',x,end+119);
  });
  const blob = await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/png'));
  const a=document.createElement('a');const url=URL.createObjectURL(blob);
  a.href=url;a.download='doparity-selection.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
}
