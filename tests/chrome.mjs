import {chromium} from 'playwright-core';
import {mkdir, readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const browser=await chromium.launch({channel:'chrome',headless:true});
const base=process.env.APP_URL || 'http://127.0.0.1:3000';
const dir=resolve('docs/screenshots');await mkdir(dir,{recursive:true});
try {
  for(const [device,width,height] of [['desktop',1280,900],['mobile',390,844]]){
    const ctx=await browser.newContext({viewport:{width,height},isMobile:device==='mobile',hasTouch:device==='mobile',deviceScaleFactor:1});
    const page=await ctx.newPage();const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.goto(base);await page.locator('.crystal').first().waitFor();await page.evaluate(()=>document.fonts.ready);
    const select=async genre=>{
      await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/filter')),page.getByRole('button',{name:genre+' 15件'}).click()]);
      await page.waitForFunction(genre=>document.querySelector('#batch').textContent.startsWith(genre),genre);
    };
    for(const genre of ['料理','個人開発','生成AI'])await select(genre);
    assert.equal(await page.locator('.crystal').count(),4);
    await page.screenshot({animations:'disabled',path:dir+'/'+device+'-filter.png'});
    await page.locator('#noise summary').click();
    assert.equal(await page.locator('.discard:visible').count(),11);
    await page.locator('.discard').filter({hasText:'衝撃！ついに人類終了か'}).scrollIntoViewIfNeeded();
    await page.screenshot({animations:'disabled',path:dir+'/'+device+'-noise.png'});
    await page.locator('#noise summary').click();
    const top=()=>page.locator('.crystal h3').first().innerText();
    const first=await top();
    await page.locator('[data-id="1"][data-vote="1"]').click();
    assert.notEqual(await top(),first);
    await page.locator('[data-select="0"]').uncheck();await page.locator('[data-select="2"]').check();
    await page.locator('[data-id="3"][data-vote="-1"]').click();
    assert.equal(await top(),first);
    assert.match(await page.locator('#learn-count').innerText(),/2 回/);
    assert.equal(await page.locator('.crystal').count(),3);
    await page.locator('[data-select="0"]').check();
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
    const output=dir+'/'+device+'-share.png';await download.saveAs(output);
    const png=await readFile(output);assert.equal(png.readUInt32BE(16),1080);assert.equal(png.readUInt32BE(20),1145);
    await page.locator('#custom summary').click();await page.locator('#genre').fill('料理');
    await page.locator('#clips').fill('出汁の温度だけ変えて比べる｜同じ出汁を3杯に分けて温度と塩気を記録し、温度以外の条件をそろえて違いを比較する。\n衝撃！絶対に知らないと損');
    await page.getByRole('button',{name:'濾過する',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#batch').textContent.includes('自分のクリップ 2件'));
    assert.equal(await page.locator('.crystal').count(),1);
    assert.match(await top(),/出汁/);
    assert.match(await page.locator('#noise-summary').innerText(),/1件/);
    await page.locator('.results').scrollIntoViewIfNeeded();
    await page.screenshot({animations:'disabled',path:dir+'/'+device+'-custom.png'});
    const [customPNG]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
    assert.equal((await readFile(await customPNG.path())).readUInt32BE(20),735);
    await page.locator('#clips').fill('<rss><channel><item><title>衝撃！</title><description>必見</description></item></channel></rss>');
    await page.getByRole('button',{name:'濾過する',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#batch').textContent.includes('自分のクリップ 1件'));
    assert.equal(await page.locator('.crystal').count(),0);
    assert.ok(await page.locator('#download').isDisabled());
    await page.locator('#noise summary').click();
    await page.locator('#low [data-vote="-1"]').click();
    assert.match(await page.locator('#learn-count').innerText(),/3 回/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.reload();await page.locator('.crystal').first().waitFor();
    assert.match(await page.locator('#learn-count').innerText(),/3 回/);
    assert.deepEqual(errors,[]);console.log(device,width,height,'all flows passed; 0 browser errors');
    await ctx.close();
  }
} finally {await browser.close();}
