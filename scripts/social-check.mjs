import {join} from 'node:path';
import {tmpdir} from 'node:os';
export default async function check(page){
  page.setDefaultTimeout(180000);
  const results=[];
  for(const name of ['community','profile']){
    if(name==='profile') await page.goto(new URL('/profile',page.url()).href);
    await page.locator('.social-copy p:not(:empty)').waitFor();
    const accept=page.getByRole('button',{name:/accept all/i});
    if(await accept.isVisible())await accept.click();
    for(const width of [1280,390]){
      await page.setViewportSize({width,height:840});
      await page.evaluate(()=>document.fonts.ready);
      results.push(await page.evaluate(()=>({title:document.querySelector('h1').innerText,width:innerWidth,overflow:[...document.querySelectorAll('.social a,.social button, footer a, footer button')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).map(el=>el.innerText)})));
      await page.screenshot({path:join(tmpdir(),'opencode',`${name}-${width}.png`),fullPage:true});
    }
    if(name==='community'){
      await page.locator('.forum-tabs button').last().click();
      await page.getByText('No saved discussions').waitFor();
      await page.getByText('Clear filters').click();
      await page.locator('.forum-tabs button[aria-pressed=true]').first().waitFor();
    }
    await page.locator('.end-grid button').click();
    await page.waitForFunction(()=>window.scrollY===0);
  }
  return results;
}
