import {SaxesParser} from 'saxes';

export function readFeed(xml) {
  const parser=new SaxesParser({xmlns:true});
  const clips=[], stack=[];
  let entry, startDepth, field, fieldDepth;
  parser.on('opentag',tag=>{
    stack.push(tag.local);
    if (!entry && ['item','entry'].includes(tag.local)) {
      entry={};startDepth=stack.length;
    } else if(entry && stack.length===startDepth+1 && ['title','description','summary','content','encoded'].includes(tag.local)){
      field=tag.local;fieldDepth=stack.length;entry[field]='';
    }
  });
  function append(s){if(entry && field)entry[field]+=s;}
  parser.on('text',append);parser.on('cdata',append);
  parser.on('closetag',()=>{
    if(stack.length===fieldDepth){field=undefined;fieldDepth=0;}
    if(entry && stack.length===startDepth){
      const clean=s=>(s||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
      const title=clean(entry.title),note=clean(entry.summary||entry.description||entry.encoded||entry.content);
      if(title||note)clips.push({title:title||note,note});
      entry=undefined;
    }
    stack.pop();
  });
  try {parser.write(xml).close();}
  catch {throw Error('RSS／AtomのXMLを読み取れません。');}
  if(!clips.length || clips.length>20 || clips.some(c=>c.title.length+c.note.length>1200)) {
    throw Error('RSS／Atomは1〜20件、各項目の見出しと本文は合わせて1,200字以内です。');
  }
  return clips;
}
