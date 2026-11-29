export function drawSpectrum(canvas, rows) {
  const width = canvas.clientWidth || 440, height = canvas.clientHeight || 108;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = width * dpr; canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr,dpr);
  const left = 9, right = width - 13, base = height - 22;
  const x = v => left + (right - left) * v / 100;
  ctx.fillStyle='#2b302c'; ctx.fillRect(x(80),6,right-x(80),base-6);
  ctx.strokeStyle='#454944'; ctx.lineWidth=1;
  for(let i=0;i<=100;i+=5) {
    ctx.beginPath(); ctx.moveTo(x(i),i%25===0?9:base); ctx.lineTo(x(i),base+4);ctx.stroke();
  }
  const bins = Array(101).fill(0);
  rows.forEach(row=>bins[Math.round(row.score)]++);
  const peak = Math.max(...bins,1);
  // Smoothed density: equal kernel per item, so amplitude reflects local concentration.
  const density = v => bins.reduce((acc,n,i)=>acc + n*Math.exp(-((v-i)**2)/5),0);
  const scale = Math.max(peak, ...bins.map((_,i)=>density(i)));
  for (let i=0;i<=100;i+=0.5) {
    const h = density(i) / scale * (base - 19) + 1;
    ctx.strokeStyle=i>=80?'#ff8755':'#b7c1ac';
    ctx.beginPath();ctx.moveTo(x(i),base);ctx.lineTo(x(i),base-h);ctx.stroke();
  }
  ctx.strokeStyle='#ff8755'; ctx.setLineDash([2,3]);ctx.beginPath();ctx.moveTo(x(80),2);ctx.lineTo(x(80),base);ctx.stroke();ctx.setLineDash([]);
  ctx.font='11px monospace';ctx.fillStyle='#d4d9ce';ctx.textAlign='center';
  for (const i of [0,25,50,75,100]) ctx.fillText(i,x(i),height-3);
}
