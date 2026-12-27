// Read-only public Day 4 capture. Run from anywhere with Playwright and Chrome.
// Set PW_MODULE to the local Playwright module if it is not on the project path.
const {chromium} = require(process.env.PW_MODULE || 'playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'../..');
const work = path.join(root,'data/killtest/day4');
const out = path.join(work,'film/assets');
const origin = 'https://same-words-ten.vercel.app';
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
const save = (file, value) => fs.writeFile(path.join(work,file),JSON.stringify(value,null,2));

async function main(){
  await fs.mkdir(out,{recursive:true});
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try {
    const ctx = await browser.newContext({
      viewport:{width:1920,height:1080},deviceScaleFactor:2,serviceWorkers:'block',
    });
    await ctx.route('**/*', r => {
      const req=r.request();
      return req.method()==='GET' && new URL(req.url()).origin===origin ? r.continue() : r.abort();
    });
    const points = {}, boxes = {}, errors=[];
    const page = await ctx.newPage();
    page.setDefaultTimeout(25000);
    page.on('pageerror', e=>errors.push(e.name));
    const $ = s => page.locator(s);
    const voice = id => $('.voice[data-suspect="'+id+'"]');
    const center = async (name,loc)=>{
      const b=await loc.boundingBox();
      assert(b,name);
      boxes[name]=b;
      return points[name]=[b.x+b.width/2,b.y+b.height/2];
    };
    const shot = async name=>{
      await page.mouse.move(20,20);
      await page.evaluate(()=>document.fonts.ready);
      await sleep(800);
      await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
      console.log('Saved',name);
    };
    async function game(id,name){
      await page.goto(origin+'/?play='+id+'&ui=en',{waitUntil:'domcontentloaded'});
      await $('#case-title').filter({hasText:name}).waitFor();
      await $('#language').filter({hasText:'Hindi'}).waitFor({state:'attached'});
      await $('#listen-all:enabled').waitFor();
      await page.waitForFunction(()=>{
        const times = [...document.querySelectorAll('.voice time')];
        return times.length===3 && times.every(e=>e.textContent.startsWith('0:'));
      });
      await page.evaluate(()=>document.fonts.ready);
      await sleep(800);
      assert.equal(await $('.mood-chip[aria-pressed="true"],.voice input:checked').count(),0);
    }
    await page.addInitScript(()=>{
      // Only change playback speed to get denser samples of the real game's canvas.
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(...args){
        if(this.datasetSuspect) {
          window.playingAudio=this;
          this.playbackRate=.15;
        }
        return play.apply(this,args);
      };
    });
    const audio=new Map();
    page.on('response',res=>{
      if(res.ok()&&res.url().startsWith(origin+'/api/voice/')){
        audio.set(res.url(),res.body().catch(()=>null));
      }
    });
    await game('c03','The offering');
    assert.match(await $('#sentence').innerText(),/प्लेट मूर्ति के सामने रखी थी/);
    assert.match(await $('#evidence').innerText(),/tremble with fear/i);
    const playOnly=process.argv.includes('--playback');
    if(!playOnly) await shot('offering');
    for (const key of ['case-title','evidence','sentence']) await center(key,$('#'+key));
    for (const id of 'ABC'){
      await center('card'+id,voice(id));
      await center('play'+id,voice(id).locator('.play'));
    }
    const entry=JSON.parse(await fs.readFile(path.join(root,'data/cases.json'),'utf8')).cases.find(item=>item.approved&&item.case.id==='c03');
    for(const [id,info] of Object.entries(entry.audio)){
      const wav = await audio.get(origin+'/api/voice/'+info.file.slice(0,32)+'.wav');
      assert(wav && wav.equals(await fs.readFile(path.join(root,'data/audio',info.file))),'Production WAV mismatch: '+id);
    }
    console.log('Verified all three native audio responses.');
    if(!playOnly){
      await game('c01','The park bench');
      await shot('cta');
      await page.goto(origin+'/lab',{waitUntil:'domcontentloaded'});
      await $('#kt-score').filter({hasText:/37/}).waitFor();
      await page.evaluate(()=>document.fonts.ready);
      await sleep(1000);
      const align = async (loc,top)=>{
        await loc.evaluate((element,y)=>window.scrollBy({top:element.getBoundingClientRect().top-y,behavior:'instant'}),top);
        await sleep(500);
      };
      const stages = ['draft','gate','perform','verify'];
      assert.equal(await $('.stage-btn').count(),4);
      await align($('#stages'),310);
      for (const [i,key] of stages.entries()){
        const tab=$('.stage-btn').nth(i);
        await tab.click();
        assert.equal(await tab.getAttribute('aria-selected'),'true');
        await shot(key);
        await center(key,tab);
        await center(key+'Detail',$('#stage-detail'));
      }
      await align($('#killtest-card'),220);
      await shot('pilot');
      await center('pilot',$('#killtest-card'));
      await save('clicks.json',points);
      await save('boxes.json',boxes);
      console.log(boxes);
      if(process.argv.includes('--stills'))return;
      await game('c03','The offering');
    }else{
      // Re-sample without changing other stages, preserving the session handle.
      const prior=JSON.parse(await fs.readFile(path.join(work,'boxes.json'),'utf8'));
      for(const id of 'ABC')assert.deepEqual(boxes['card'+id],prior['card'+id]);
      await shot('offering');
    }
    const frames=[];
    const rect=await voice('A').boundingBox();
    assert.deepEqual(rect,boxes.cardA);
    const clip={x:384,y:Math.floor(rect.y)-16,width:1152,height:Math.ceil(rect.height)+32};
    const playerTime=()=>page.evaluate(()=>[window.playingAudio.datasetSuspect,
      window.playingAudio.currentTime,window.playingAudio.ended]);
    for(const id of 'ABC'){
      await voice(id).locator('.play').click();
      await page.mouse.move(20,20);
      await page.waitForFunction(id=>window.playingAudio?.datasetSuspect===id&&!window.playingAudio.paused&&
        document.querySelector('.voice.playing')?.dataset.suspect===id,id);
      const deadline=Date.now()+55000;
      while(Date.now()<deadline){
        const [who,at,ended]=await playerTime();
        if(ended)break;
        assert.equal(who,id);
        const file='take'+frames.length+'.jpg';
        await page.screenshot({path:path.join(out,file),type:'jpeg',quality:95,clip});
        const [last,to,done]=await playerTime();
        if(last===id&&!done)frames.push({id,at:(at+to)/2,file});
      }
      await page.waitForFunction(()=>window.playingAudio?.ended);
      const samples=frames.filter(f=>f.id===id);
      console.log(id,samples.length,'samples',samples[0]?.at,samples.at(-1)?.at);
      assert(samples.length>20);
      await save('playback.json',{clip,frames});
      await shot('heard'+id);
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error.message.slice(0,450));process.exitCode=1;});
