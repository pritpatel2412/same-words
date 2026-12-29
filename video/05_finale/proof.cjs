// Read-only production evidence. Chrome and Playwright are local tools, not app dependencies.
// Run with node video/05_finale/proof.cjs. Set PW_MODULE if Playwright is outside the repo.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require(process.env.PW_MODULE || 'playwright');
const snapshot = require('./evidence.json');
const work = path.resolve(__dirname,'../../data/killtest/finale');
const assets = path.join(work,'film/assets');
const origin = 'https://same-words-ten.vercel.app';
const width = 1920, height = 1080, scale = 2;
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));

async function main() {
  await fs.mkdir(assets,{recursive:true});
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  const proof = {width,height,scale,shots:{}};
  try {
    const context = await browser.newContext({
      // The edit supplies camera moves. Use the app's native reduced-motion
      // setting so slow connections cannot cancel a cross-document transition.
      viewport:{width,height},deviceScaleFactor:scale,serviceWorkers:'block',reducedMotion:'reduce',
    });
    await context.route('**/*', route=>{
      const req = route.request();
      return req.method()==='GET' && new URL(req.url()).origin===origin ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error=>{
      const sources = error.stack?.match(/\/assets\/[\w.-]+\.js(?:\?v=\d+)?(?::\d+){0,2}/g) || [];
      console.warn('Page error',error.name,sources);
      errors.push(error.name);
    });
    const $ = s=>page.locator(s);
    page.setDefaultTimeout(24000);
    async function align(selector,y) {
      await $(selector).evaluate((el,top)=>{
        window.scrollBy({top:el.getBoundingClientRect().top-top,behavior:'instant'});
      },y);
      await sleep(300);
    }
    async function shot(name,targets,holdCursor=false) {
      if (!holdCursor) await page.mouse.move(24,24);
      await page.evaluate(()=>document.fonts.ready);
      await sleep(550);
      const visible = await $('body').innerText();
      assert(!/[\w.+-]+@[\w.-]+\.\w+|v\d+[\s:-]*pro\b|preview-[0-9a-f]{8}|api[-_ ]subscription[-_ ]key/i.test(visible),'Unapproved text in view');
      const {scrollY,overflow} = await page.evaluate(()=>({
        scrollY:window.scrollY,overflow:document.documentElement.scrollWidth>window.innerWidth,
      }));
      assert(!overflow);
      const boxes={}, points={};
      for(const [key,selector] of Object.entries(targets)) {
        const b = await $(selector).boundingBox();
        assert(b,key);
        boxes[key] = b;
        points[key] = [b.x+b.width/2,b.y+b.height/2];
      }
      const file = name+'.jpg';
      await page.screenshot({path:path.join(assets,file),type:'jpeg',quality:96});
      proof.shots[name] = {file,scrollY,boxes,points};
      console.log('Captured',file);
    }

    const readerData = page.waitForResponse(r=>r.ok() && r.url()===origin+'/api/reader');
    await page.goto(origin+'/lab',{waitUntil:'domcontentloaded'});
    const reader = await (await readerData).json();
    assert.deepEqual(reader,snapshot.reader,'Reader totals changed. Review before recording.');
    await $('#reader-report').waitFor();
    await $('#kt-score').filter({hasText:/37/}).waitFor();
    await $('#findings-strip').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await $('.stage-btn').count(),4);
    await shot('lab',{hero:'.hero',title:'.hero h1',stats:'#hero-stats',findings:'#findings-strip',nav:'.tabs'});
    await align('#stages',300);
    const steps = {tabs:'#stages',perform:'.stage-btn:nth-child(3)',detail:'#stage-detail',description:'#stage-detail p'};
    await shot('pipeline',steps);
    await $(steps.perform).click();
    assert.equal(await $(steps.perform).getAttribute('aria-selected'),'true');
    await shot('perform',steps);
    await page.goto(origin+'/lab#reader-card',{waitUntil:'domcontentloaded'});
    await $('#reader-report').waitFor();
    const percent = m=>(100*m.hits/m.n).toFixed(1)+'% · '+m.hits+'/'+m.n;
    for(const [i,m] of [reader.reader,reader.listeners].entries()) {
      assert((await $('#chance-compare .cc-row').nth(i).innerText()).includes(percent(m)));
    }
    await align('#reader-card',272);
    await shot('reader',{
      card:'#reader-card',title:'#reader-card h2',bars:'#chance-compare',
      textOnly:'#chance-compare .cc-row:nth-child(1)',listeners:'#chance-compare .cc-row:nth-child(2)',
      method:'#reader-method',link:'#reader-report',
    });

    const reportData = page.waitForResponse(r=>r.ok() && r.url()===origin+snapshot.scope);
    await $('#reader-report').click();
    await $('#copy-summary:enabled').waitFor();
    const report = await (await reportData).json();
    assert.equal(page.url(),origin+'/report?cohort=reader');
    assert.equal(await $('#language').inputValue(),'reader');
    assert.equal(report.reader_rounds,reader.reader.n);
    assert.deepEqual(report.solved,snapshot.solved);
    assert.deepEqual(report.match,snapshot.match);
    assert.deepEqual(report.matrix.sad,snapshot.sad);
    proof.verified = new Date().toISOString();
    const row = 'tbody tr:nth-child(3)';
    const table = {
      matrix:'.matrix',head:'.matrix thead',readout:'#cell-readout',row,
      neutral:row+' td:nth-child(2)',sad:row+' td:nth-child(4)',n:row+' td:nth-child(7)',
    };
    const stats = {numbers:'.numbers',solved:'.kpi:nth-child(1)',match:'.kpi:nth-child(2)',pair:'.kpi-spot'};
    assert.equal(await $(row+' th').textContent(),'sad');
    assert.equal(await $(table.neutral).textContent(),String(snapshot.sad.counts.neutral));
    assert.equal(await $(table.sad).textContent(),String(snapshot.sad.hits));
    assert.equal(await $(table.n).textContent(),String(snapshot.sad.n));
    await shot('report',{title:'h1',sample:'#sample',scope:'.filters',...stats,...table});
    await align('.matrix',330);
    await shot('matrix',{...stats,...table});
    await $(table.neutral).click();
    const value = await $('#cell-readout').innerText();
    assert(value.includes('Sad → Neutral: '+snapshot.sad.counts.neutral+'/'+snapshot.sad.n));
    await shot('sad',{...stats,...table},true);
    await fs.writeFile(path.join(work,'proof.json'),JSON.stringify(proof,null,2)+'\n');
    assert.deepEqual(errors,[]);
    console.log('Verified',proof.verified,value);
  } finally {
    await browser.close();
  }
}
main().catch(error=>{console.error(error.message.slice(0,240));process.exitCode=1;});
