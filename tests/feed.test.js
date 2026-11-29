import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseInput} from '../server/rating.js';

test('RSS and Atom preserve entry boundaries, titles and plain summaries',()=>{
  const read=text=>parseInput({genre:'建築',text});
  const rss='<rss><channel><item><title>窓と光</title><description><![CDATA[<p>二つの窓を比べる。</p>]]></description></item></channel></rss>';
  const atom='<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>窓と光</title><summary>二つの窓を比べる。</summary></entry></feed>';
  assert.deepEqual(read(rss),[{title:'窓と光',note:'二つの窓を比べる。'}]);
  assert.deepEqual(read(atom),read(rss));
  assert.throws(()=>read('<rss><item>'));
});
