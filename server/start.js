import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { demo, live, parseInput } from './rating.js';

const dir = fileURLToPath(new URL('../dist/',import.meta.url));
const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.woff':'font/woff','.svg':'image/svg+xml'};
function json(res,status,data) {
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}

http.createServer(async (req,res) => {
  const path = req.url.split('?')[0];
  if (path === '/api/mode' && req.method === 'GET') return json(res,200,{mode:key?'Gemini':'デモ'});
  if (path === '/api/filter' && req.method === 'POST') {
    if (!req.headers['content-type']?.startsWith('application/json')) return json(res,415,{error:'JSONを送信してください。'});
    let payload, clips;
    try {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 100000) return json(res,413,{error:'入力が大きすぎます。'});
        chunks.push(chunk);
      }
      payload = JSON.parse(Buffer.concat(chunks).toString());
    } catch { return json(res,400,{error:'入力を読み取れません。'}); }
    try { clips = parseInput(payload); } catch (e) { return json(res,400,{error:e.message}); }
    try {
      const items = key ? await live(clips,payload.genre,key,model) : demo(clips,payload.genre);
      return json(res,200,{mode:key?'Gemini':'デモ',items});
    } catch { return json(res,502,{error:'Gemini の採点を取得できませんでした。接続・モデル・利用枠を確認して再試行してください。'}); }
  }
  if (req.method === 'GET' && (path === '/' || /^\/assets\/[\w.-]+$/.test(path))) {
    const file = resolve(dir,path === '/' ? 'index.html' : path.slice(1));
    try {
      const bytes = await readFile(file);
      res.writeHead(200,{'Content-Type':mime[extname(file)] || 'application/octet-stream'});
      return res.end(bytes);
    } catch { /* unknown asset */ }
  }
  res.writeHead(404); res.end();
}).listen(Number(process.env.PORT || 3000),'127.0.0.1',()=>console.log('Doparity is ready.'));
