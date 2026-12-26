// One browser, one local game session. Run from the private scratch directory
// with three emotion choices and a portrait letter as arguments.
const {chromium} = require(process.env.PW_MODULE || 'playwright');
const fs = require('node:fs/promises');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:8162';
const out = 'film/assets/';
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
const [,,a,b,c,pick] = process.argv;
const choices = {A:a,B:b,C:c};
assert(Object.values(choices).every(tag => ['neutral','happy','sad','afraid','angry'].includes(tag)));
assert(['A','B','C'].includes(pick));

async function run() {
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  try {
    await fs.mkdir(out,{recursive:true});
    const ctx = await browser.newContext({
      viewport:{width:1920,height:1080},deviceScaleFactor:2,serviceWorkers:'block',
    });
    await ctx.route('**/*', r => r.request().url().startsWith(origin+'/') ? r.continue() : r.abort());
    const page = await ctx.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.name));
    // Sample the browser's live canvas at each clip's own source time. Only
    // slow the initial passes to collect enough frames for the 30 fps edit.
    await page.addInitScript(()=>{
      const play = HTMLMediaElement.prototype.play;
      window.captureSpeed = 1;
      HTMLMediaElement.prototype.play = function(...args) {
        if(this.datasetSuspect) {
          window.playingAudio = this;
          this.playbackRate = window.captureSpeed;
        }
        return play.apply(this,args);
      };
    });
    const $ = s => page.locator(s);
    const voice = id => $('.voice[data-suspect="'+id+'"]');
    const variant = name => $('.variant').filter({hasText:name});
    const points = {};
    const click = async(key,loc)=>{
      await loc.waitFor();
      const bounds = await loc.boundingBox();
      assert(bounds,key);
      points[key]=[bounds.x+bounds.width/2,bounds.y+bounds.height/2];
      await loc.click();
      await page.mouse.move(26,26);
    };
    const shot = async(name,delay=420)=>{
      await sleep(delay);
      await page.screenshot({path:out+name+'.png',animations:'disabled'});
      console.log('Saved',name);
    };
    const waitForRound = async language=>{
      await $('#round:not([hidden])').waitFor();
      await $('#language').filter({hasText:language}).waitFor();
      await $('#listen-all:enabled').waitFor();
      await page.waitForFunction(()=>{
        const times = [...document.querySelectorAll('.voice time')];
        return times.length===3 && times.every(e=>e.textContent.startsWith('0:'));
      });
      await page.evaluate(()=>document.fonts.ready);
      await sleep(850);
    };
    await page.goto(origin+'/?ui=en');
    await waitForRound('Hindi');
    const clue = await $('#evidence').innerText();
    const hindi = await $('#sentence').innerText();
    assert.match(clue,/tremble with fear/i);
    await shot('hindi');
    await click('language',$('#language'));
    await $('#panel.spoken-panel[open]').waitFor();
    assert.equal(await $('.variant').count(),10);
    await shot('menu',680);
    await click('gujarati',variant('Gujarati'));
    await waitForRound('Gujarati');
    const data = await (await page.request.get(origin+'/api/cases/c11')).json();
    assert.equal(data.lang,'gu-IN');
    assert((await $('#sentence').innerText()).includes(data.sentence));
    assert.equal(await $('#evidence').innerText(),clue);
    for(const {id,audio_url} of data.suspects){
      assert.match(audio_url,/^\/api\/voice\/[0-9a-f]{32}\.wav$/);
      const wav = await (await page.request.get(origin+audio_url)).body();
      assert(wav.equals(await fs.readFile(id+'.wav')),'Production WAV mismatch: '+id);
    }
    await shot('gujarati');
    const rect = await voice('A').boundingBox();
    const clip = {x:384,y:Math.floor(rect.y)-16,width:1152,height:Math.ceil(rect.height)+32};
    const frames = [];
    console.log('Lineup',clip,'portraits',data.suspects.map(s=>s.portrait));
    const playerTime = ()=>page.evaluate(()=>[window.playingAudio.datasetSuspect,
      window.playingAudio.currentTime,window.playingAudio.ended]);
    const waitForStart = id => page.waitForFunction(
      id=>window.playingAudio?.datasetSuspect===id && !window.playingAudio.paused &&
        document.querySelector('.voice.playing')?.dataset.suspect===id,id);
    const waitForEnd = ()=>page.waitForFunction(()=>window.playingAudio?.ended);
    await page.evaluate(()=>{window.captureSpeed=.15});
    for (const [id,mood] of Object.entries(choices)){
      await click('play'+id,voice(id).locator('.play'));
      await waitForStart(id);
      const deadline = Date.now()+60000;
      while(Date.now()<deadline){
        const [who,at,ended] = await playerTime();
        if(ended)break;
        assert.equal(who,id);
        const file='take'+frames.length+'.jpg';
        await page.screenshot({path:out+file,type:'jpeg',quality:95,clip});
        const [last,to,done]=await playerTime();
        if(last===id && !done)frames.push({id,at:(at+to)/2,file});
      }
      await waitForEnd();
      const samples = frames.filter(f=>f.id===id);
      assert(samples.length>20);
      console.log(id,samples.length,'samples',samples[0].at,samples.at(-1).at);
      await fs.writeFile('playback.json',JSON.stringify({frames,clip}));
      await shot('heard'+id,820);
      const chip = voice(id).locator('.mood-chip[data-mood="'+mood+'"]');
      await click('tag'+id,chip);
      assert.equal(await chip.getAttribute('aria-pressed'),'true');
      await shot('tag'+id);
    }
    await page.evaluate(()=>{window.captureSpeed=1});
    for(const id of 'BC'){
      const key='replay'+id;
      await shot(key+'Start',80);
      await click(key,voice(id).locator('.play'));
      await waitForStart(id);
      await shot(key,550);
      assert(!(await playerTime())[2]);
      await waitForEnd();
      await shot(key+'End',810);
    }
    await click('select',voice(pick).locator('.identity'));
    await shot('ready');
    const [res] = await Promise.all([page.waitForResponse(r=>r.url()===origin+'/api/guess'),
      click('accuse',$('#accuse'))]);
    assert(res.ok());
    const {culprit,correct,matched,accused} = await res.json();
    assert.equal(accused,pick);
    console.log('App result', {culprit,correct,matched});
    await $('#panel.reveal[open]').waitFor();
    await shot('verdict',1050);
    await click('replayVerdict',page.getByRole('button',{name:'Replay voice '+culprit,exact:true}));
    await waitForStart(culprit);
    await shot('replayVerdict',440);
    assert(!(await playerTime())[2]);
    await waitForEnd();
    await shot('verdictEnd');
    await click('switchBack',page.getByRole('button',{name:'Try this case in another language',exact:true}));
    await $('#panel.spoken-panel[open]').waitFor();
    await shot('menuEnd',750);
    await click('hindi',variant('Hindi'));
    await waitForRound('Hindi');
    assert.equal(await $('#sentence').innerText(),hindi);
    assert.equal(await $('#evidence').innerText(),clue);
    assert.equal(await $('.mood-chip[aria-pressed="true"], .voice input:checked').count(),0);
    await shot('hindiEnd');
    await fs.writeFile('clicks.json',JSON.stringify(points));
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
