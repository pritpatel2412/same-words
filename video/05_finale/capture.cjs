// Run with node video/05_finale/capture.cjs. Supply PW_MODULE when Playwright
// is installed with the CLI. Every shot comes from the unmodified local app.
const {chromium} = require(process.env.PW_MODULE || 'playwright');
const fs = require('node:fs/promises');
const {spawn} = require('node:child_process');
const path = require('node:path');
const assert = require('node:assert/strict');
const {once} = require('node:events');

const root = path.resolve(__dirname,'../..');
const work = path.join(root,'data/killtest/finale');
const out = path.join(work,'film/assets');
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
const safe = /^(path|pathext|programfiles(?:\(x86\))?|appdata|localappdata|windir|systemdrive|systemroot|temp|tmp|userprofile|homedrive|homepath|programdata|comspec|number_of_processors|processor_architecture|public|lang|tmpdir|home)$/i;
const env = Object.fromEntries(Object.entries(process.env).filter(([key])=>safe.test(key)));
const records = {points:{},boxes:{},stills:[],frames:[],scale:2};
const save = () => fs.writeFile(path.join(work,'game.json'),JSON.stringify(records,null,2));

async function run(){
  await fs.mkdir(out,{recursive:true});
  const state=await fs.mkdtemp(path.join(work,'review-'));
  const py=process.platform==='win32'?'.venv/Scripts/python.exe':'.venv/bin/python';
  const server=spawn(path.join(root,py),['-I','-B','-c',[
    'import socket, sys, os, uvicorn',
    'sys.path.insert(0, os.getcwd())',
    'from api.main import app',
    'from api.database import connection_url',
    'assert not connection_url()',
    'sock = socket.socket()',
    'sock.bind(("127.0.0.1",0))',
    'print(sock.getsockname()[1],flush=True)',
    'uvicorn.Server(uvicorn.Config(app,log_level="error",access_log=False)).run(sockets=[sock])',
  ].join('\n')],{cwd:root,env:{...env,SAME_WORDS_REVIEW:'1',SAME_WORDS_STATE_DIR:state},
    windowsHide:true,stdio:['ignore','pipe','inherit']});
  let browser;
  try {
    const [chunk]=await Promise.race([once(server.stdout,'data'),once(server,'exit')]);
    assert(/^\d+$/.test(String(chunk).trim()) && Number(chunk)>0,'Server failed to start');
    const origin='http://127.0.0.1:'+Number(chunk);
    console.log('Review app started.');
    browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio'],env,timeout:30000});
    console.log('Browser ready.');
    const errors=[];
    async function newPage(){
      const ctx=await browser.newContext({
        viewport:{width:1920,height:1080},deviceScaleFactor:records.scale,serviceWorkers:'block',
      });
      await ctx.route('**/*',r=>{
        const req=r.request(), url=new URL(req.url());
        const allowed=req.method()==='GET'||(req.method()==='POST'&&['/api/guess','/api/score'].includes(url.pathname));
        return url.origin===origin&&allowed ? r.continue() : r.abort();
      });
      const page=await ctx.newPage();
      page.setDefaultTimeout(18000);
      page.on('pageerror',e=>errors.push(e.name));
      await page.addInitScript(()=>{
        // Keep the real link in the browser. Never change the user's clipboard.
        Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.linkText=text;}}});
        // Sample denser frames at the native media time. The actual soundtrack
        // always uses the approved WAV file at the original playback speed.
        const play=HTMLMediaElement.prototype.play;
        window.speed=.13;
        HTMLMediaElement.prototype.play=function(...args){
          if(this.datasetSuspect){
            window.activeTake=this;
            this.playbackRate=window.speed;
          }
          return play.apply(this,args);
        };
      });
      return page;
    }
    let page=await newPage();
    const $=sel=>page.locator(sel);
    const voice=id=>$('.voice[data-suspect="'+id+'"]');
    const center=async (key,loc)=>{
      await loc.waitFor();
      const box=await loc.boundingBox();
      assert(box,key);
      records.boxes[key]=box;
      records.points[key]=[box.x+box.width/2,box.y+box.height/2];
    };
    const click=async(key,loc)=>{
      await center(key,loc);
      await loc.click();
      await page.mouse.move(20,20);
    };
    async function shot(name,delay=500){
      await page.evaluate(()=>document.fonts.ready);
      await wait(delay);
      const file=name+'.jpg';
      await page.screenshot({path:path.join(out,file),type:'jpeg',quality:98,animations:'disabled'});
      records.stills.push(file);
      console.log('Saved',name);
    }
    async function open(url,name){
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await $('#case-title').filter({hasText:name}).waitFor();
      await $('#listen-all:enabled').waitFor();
      await page.waitForFunction(()=>{
        const times=[...document.querySelectorAll('.voice time')];
        return times.length===3 && times.every(e=>e.textContent.startsWith('0:'));
      });
      await page.evaluate(()=>document.fonts.ready);
      await wait(900);
      assert.equal(await $('.mood-chip[aria-pressed="true"],.voice input:checked').count(),0);
    }
    await open(origin+'/?play=c07&ui=en','The river steps');
    console.log('Case ready.');
    assert.match(await $('#sentence').innerText(),/बोतल पत्थर के ऊपर रखी थी/);
    assert.match(await $('#evidence').innerText(),/sounded sad/i);
    const round=JSON.parse(await fs.readFile(path.join(root,'data/cases.json'),'utf8'))
      .cases.find(x=>x.case.id==='c07'&&x.approved);
    const data=await (await page.request.get(origin+'/api/cases/c07')).json();
    assert.deepEqual(data.suspects.map(s=>s.portrait),[0,1,2]);
    for(const {id,audio_url} of data.suspects){
      const clip=round.audio[id];
      assert.equal(audio_url,'/api/voice/'+clip.file);
      const wav=await (await page.request.get(origin+audio_url)).body();
      assert(wav.equals(await fs.readFile(path.join(root,'data/audio',clip.file))));
    }
    const choices={A:'angry',B:'happy',C:'sad'};
    const tag=id=>voice(id).locator('.mood-chip[data-mood="'+choices[id]+'"]');
    for(const key of ['case-title','evidence','sentence','accuse','score']) await center(key,$('#'+key));
    for(const id of 'ABC'){
      await center('card'+id,voice(id));
      await center('play'+id,voice(id).locator('.play'));
      await center('tag'+id,tag(id));
    }
    await center('select',voice('C').locator('.identity'));
    await center('scene',$('.scene'));
    await shot('scene');
    const box=records.boxes.cardA;
    const clip=records.clip={x:384,y:Math.floor(box.y)-77,width:1152,height:Math.ceil(box.height)+94};
    const player=()=>page.evaluate(()=>[window.activeTake?.datasetSuspect,window.activeTake?.currentTime,window.activeTake?.ended]);
    await click('playAll',$('#listen-all'));
    await page.waitForFunction(()=>window.activeTake?.datasetSuspect==='A'&&!window.activeTake.paused);
    await save();
    console.log('Lineup',clip,records.points);
    const until=Date.now()+160000;
    while(Date.now()<until){
      const [id,t0,end]=await player();
      if(id==='C'&&end)break;
      const file='take'+records.frames.length+'.jpg';
      await page.screenshot({path:path.join(out,file),type:'jpeg',quality:96,clip});
      const [last,t1,done]=await player();
      if(last===id && !end && !done)records.frames.push({id,at:(t0+t1)/2,file});
    }
    await page.waitForFunction(()=>window.activeTake?.datasetSuspect==='C'&&window.activeTake.ended);
    await shot('heardAll',850);
    await save();
    for(const id of 'ABC'){
      const samples=records.frames.filter(f=>f.id===id);
      console.log(id,samples.length,'samples',samples[0]?.at,samples.at(-1)?.at);
      await click('tag'+id,tag(id));
      assert.equal(await tag(id).getAttribute('aria-pressed'),'true');
      await shot('tag'+id);
    }
    await click('select',voice('C').locator('.identity'));
    await shot('ready');
    const [res]=await Promise.all([page.waitForResponse(r=>r.url()===origin+'/api/guess'),click('accuse',$('#accuse'))]);
    assert(res.ok());
    const {correct,culprit,accused,matched}=await res.json();
    assert.deepEqual([correct,culprit,accused,matched],[true,'C','C',3]);
    await $('#panel.reveal[open]').waitFor();
    await shot('verdict',1200);
    await center('verdict',$('#panel'));
    await center('spotlight',$('.spotlight'));
    await center('table',$('.comparison'));
    await page.evaluate(()=>{window.speed=1;});
    await click('replayVerdict',page.getByRole('button',{name:'Replay voice C',exact:true}));
    await page.waitForFunction(()=>window.activeTake?.datasetSuspect==='C'&&!window.activeTake.paused);
    await shot('replayVerdict',520);
    assert(!(await player())[2]);
    await page.waitForFunction(()=>window.activeTake.ended);
    await shot('verdictEnd');
    await click('close',$('#panel .close'));
    await shot('closed');
    const [score]=await Promise.all([page.waitForResponse(r=>r.url()===origin+'/api/score'),click('score',$('#score'))]);
    assert(score.ok());
    assert.deepEqual(await score.json(),{rounds:['c07'],played:1,solved:1,matches:3,voices:3,languages:1});
    await $('.score-preview canvas').waitFor();
    await shot('score',760);
    await center('scorePanel',$('#panel'));
    await center('badge',$('.score-preview canvas'));
    await click('copy',page.getByRole('button',{name:'Copy link',exact:true}));
    await $('.share-status').filter({hasText:'Challenge link copied.'}).waitFor();
    await shot('copied');
    await center('feedback',$('.share-status'));
    const link=await page.evaluate(()=>window.linkText.split('\n').at(-1));
    assert.equal(link,origin+'/?play=c07&ui=en');
    await save();
    page=await newPage();
    await open(link,'The river steps');
    await shot('friend');
    await center('friend',$('#invitation'));
    await center('lab',$('#chip-lab'));
    page=await newPage();
    await open(origin+'/?ui=en','The park bench');
    await shot('park');
    await center('park',$('.scene'));
    await save();
    console.log('Captured',records.stills.length,'screens.',records.points);
    assert.deepEqual(errors,[]);
    assert((await fs.stat(path.join(state,'review.db'))).size>0);
    for(const id of 'ABC'){
      const samples=records.frames.filter(f=>f.id===id), sec=round.audio[id].features.duration_s;
      assert(samples.length>=8*sec && samples[0].at<.2 && samples.at(-1).at>sec-.2);
    }
  }finally{
    if(browser) await browser.close();
    server.kill();
  }
}
run().catch(e=>{console.error(e.message.slice(0,400),e.stack?.split('\n').filter(s=>s.includes('capture.cjs')).slice(-2));process.exitCode=1});
