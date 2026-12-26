// Record one demonstration in a disposable, credential-free local copy of the app.
// Run in an empty scratch directory. No writes to a remote game or to production data.
const {chromium} = require(process.env.PW_MODULE || 'playwright');
const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:8158';
const viewport = {width:1920,height:1080};
const dir = 'film/assets/';
const positions = {};
const delay = ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function run(){
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try {
    await fs.mkdir(dir,{recursive:true});
    const open = async url=>{
      assert.equal(new URL(url).origin,origin);
      const ctx = await browser.newContext({viewport,deviceScaleFactor:2,serviceWorkers:'block',
        permissions:['clipboard-read','clipboard-write']});
      await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
      const p=await ctx.newPage();
      p.setDefaultTimeout(9500);
      // Sample the actual speaker cards at high resolution. Slower media playback
      // lets us index the frames by source WAV time without drawing any fake UI.
      await p.addInitScript(()=>{
        const start=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(...args){
          if(this.datasetSuspect){
            window.listening=this;
            this.playbackRate=.16;
          }
          return start.apply(this,args);
        };
      });
      await p.goto(url);
      await p.locator('#round:not([hidden])').waitFor();
      await p.locator('#listen-all:enabled').waitFor();
      await p.evaluate(()=>document.fonts.ready);
      await delay(950);
      return p;
    };
    const page=await open(origin+'/?ui=en&play=c02');
    const shot=async(name,p=page)=>{
      await p.mouse.move(30,30);
      await delay(390);
      await p.screenshot({path:dir+name+'.png',animations:'disabled'});
      console.log('Recorded',name);
    };
    const click=async(name,el)=>{
      const b=await el.boundingBox();
      assert(b,name);
      positions[name]=[b.x+b.width/2,b.y+b.height/2];
      await el.click();
    };
    const btn=name=>page.getByRole('button',{name,exact:true});
    const voice=id=>page.locator('.voice[data-suspect="'+id+'"]');
    // Include the native sequence control and its exact "Stop" state.
    if(process.argv.includes('--control')){
      await page.locator('#listen-all').click();
      await voice('A').and(page.locator('.playing')).waitFor();
      await shot('control');
      return;
    }
    const data=await (await page.request.get(origin+'/api/cases/c02')).json();
    for(const {id,audio_url} of data.suspects){
      assert.match(audio_url,/^\/api\/voice\/[a-f0-9]{32}\.wav$/);
      const response=await page.request.get(origin+audio_url);
      assert(response.ok());
      await fs.writeFile(id+'.wav',await response.body());
    }
    await shot('arrival');
    const region=await page.locator('.voice').first().boundingBox();
    const clip={x:384,y:Math.floor(region.y)-16,width:1152,height:Math.ceil(region.height)+32};
    const frames=[];
    await click('listen',page.locator('#listen-all'));
    await page.mouse.move(30,30);
    const time=()=>page.evaluate(()=>[window.listening?.datasetSuspect,window.listening?.currentTime,
      window.listening?.ended,!!document.querySelector('.voice.playing')]);
    const deadline=Date.now()+100000;
    while(Date.now()<deadline){
      const [id,at,ended,playing]=await time();
      if(id==='C' && ended)break;
      if(!playing){await delay(14);continue;}
      const file='take'+frames.length+'.jpg';
      await page.screenshot({path:dir+file,type:'jpeg',quality:95,clip});
      const [last,to,done]=await time();
      if(last===id && !done)frames.push({id,at:(at+to)/2,file});
    }
    for(const id of 'ABC')assert(frames.filter(x=>x.id===id).length>8);
    await fs.writeFile('playback.json',JSON.stringify({frames,clip}));
    console.log('Play all samples',clip,frames.length);
    await shot('listened');
    // Editorial demonstration choices. Every result is returned by the application.
    for(const [id,mood] of Object.entries({A:'angry',B:'happy',C:'afraid'})){
      const chip=voice(id).locator('.mood-chip[data-mood="'+mood+'"]');
      await click('tag'+id,chip);
      assert.equal(await chip.getAttribute('aria-pressed'),'true');
      await shot('tag'+id);
    }
    await click('select',voice('A').locator('.identity'));
    await shot('ready');
    await click('accuse',page.locator('#accuse'));
    await page.locator('#panel.reveal[open]').waitFor();
    await delay(900);
    await shot('verdict');
    await click('score',btn('See & share score'));
    await page.locator('.score-space canvas, .score-space img').first().waitFor();
    await shot('score');
    await click('copy',btn('Copy link'));
    await page.getByText('Challenge link copied.').waitFor();
    await shot('copied');
    const link=new URL((await page.evaluate(()=>navigator.clipboard.readText())).trim().split('\n').at(-1));
    assert.equal(link.origin,origin);
    assert.equal(link.searchParams.get('play'),'c02');
    const friend=await open(link.href);
    assert.match(await friend.locator('#case-title').innerText(),/bus/i);
    assert.equal(await friend.locator('input[name=suspect]:checked,.mood-chip[aria-pressed="true"]').count(),0);
    await shot('friend',friend);
    const home=await open(origin+'/?ui=en');
    assert.match(await home.locator('#case-title').innerText(),/park/i);
    await shot('park',home);
    await fs.writeFile('clicks.json',JSON.stringify(positions));
  }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
