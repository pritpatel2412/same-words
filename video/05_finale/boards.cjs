// Offline editorial proofs. Use the existing catalogue image and the original
// game WAVs. No browser session, product events or video/audio generation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.PW_MODULE || 'playwright');
const root = path.resolve(__dirname,'../..');
const out = path.resolve(root,'video/evidence/finale');
const results = require('./evidence.json');
const round = require('../../data/cases.json').cases.find(x=>x.approved && x.case.id===results.caseId);
assert.equal(round.case.sentence,'बोतल पत्थर के ऊपर रखी थी।');
assert.equal(round.case.target_delivery,'sad');
assert.equal(round.case.culprit,'C');
assert.equal(results.sad.counts.neutral + results.sad.counts.sad,results.sad.n);
assert.equal(results.solved.hits,results.reader.listeners.hits);
assert.equal(results.solved.n,results.reader.listeners.n);
assert.deepEqual(results.portraits,[0,1,2]);

function describe(letter,i) {
  const clip = round.audio[letter];
  const bytes = fs.readFileSync(path.resolve(root,'data/audio',clip.file));
  assert.equal(bytes.toString('ascii',8,12),'WAVE');
  assert.deepEqual([20,22,34].map(p=>bytes.readUInt16LE(p)),[1,1,16]);
  let pos=12;
  while(bytes.toString('ascii',pos,pos+4)!=='data'){
    const len=bytes.readUInt32LE(pos+4);
    pos+=8+len+(len%2);
  }
  const n=bytes.readUInt32LE(pos+4)/2;
  const duration=n/bytes.readUInt32LE(24);
  assert.equal(duration,[2.4,2.8,3.6][i]);
  const bins=64;
  const wave=Array.from({length:bins},(_,j)=>{
    let peak=0;
    for(let k=Math.floor(n*j/bins);k<Math.floor(n*(j+1)/bins);k++)
      peak=Math.max(peak,Math.abs(bytes.readInt16LE(pos+8+k*2)));
    return peak;
  });
  return {letter,slot:results.portraits[i],wave};
}

async function main(){
  const voices=Array.from('ABC',describe);
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1920,height:1080},serviceWorkers:'block'});
    await page.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
    await page.goto(pathToFileURL(path.join(__dirname,'boards.html')).href+'#opening');
    await page.evaluate(({voices,sad})=>{
      const $=s=>document.querySelector(s);
      const peak=Math.max(...voices.flatMap(item=>item.wave));
      for(const {letter,slot,wave} of voices){
        const take=document.createElement('div');
        take.className='take';
        take.innerHTML='<div class="face"></div><b></b><div class="signal"></div>';
        take.querySelector('b').textContent=letter;
        take.querySelector('.face').style.backgroundPosition=(slot*50)+'% center';
        wave.forEach(y=>{
          const b=document.createElement('i');
          b.style.height=Math.max(5,y/peak*108)+'px';
          take.querySelector('.signal').append(b);
        });
        $('#lineup').append(take);
      }
      $('.count').innerHTML=sad.counts.neutral+'<em>of '+sad.n+'</em>';
      $('#legend div').textContent='Neutral · '+sad.counts.neutral;
      $('#legend div:last-child').textContent='Sad · '+sad.counts.sad;
      for(let i=0;i<sad.n;i++){
        const neutral=i<sad.counts.neutral;
        const ink=neutral?'#090909':'#bbb';
        const bg=neutral?'#fff':'#1c1c1c';
        const mouth=neutral?'M34 65H66':'M34 70 Q50 51 66 70';
        $('#faces').insertAdjacentHTML('beforeend','<svg viewBox="0 0 100 100" fill="'+ink+'"><circle cx="50" cy="50" r="49" fill="'+bg+'"/><circle cx="33" cy="40" r="4.1"/><circle cx="67" cy="40" r="4.1"/><path d="'+mouth+'" stroke="'+ink+'" stroke-width="5" stroke-linecap="round" fill="none"/></svg>');
      }
    },{voices,sad:results.sad});
    for(const [i,id] of ['opening','scene','finding'].entries()){
      const issues=await page.evaluate(async id=>{
        location.hash=id;
        const el=document.getElementById(id);
        void el.offsetWidth;
        await document.fonts.ready;
        const art=new Image();
        art.src='../../web/portraits.webp';
        await Promise.all([art,...document.images].map(img=>img.decode()));
        return [...el.querySelectorAll('h1,h2,small,p,.count,#faces,#legend,.take,.viewport')].filter(node=>{
          const r=node.getBoundingClientRect();
          return r.left<0||r.right>1920||r.top<0||r.bottom>1080||r.width===0;
        }).map(node=>node.tagName);
      },id);
      assert.deepEqual(issues,[]);
      await page.screenshot({path:path.join(out,'0'+(i+1)+'-'+id+'.png')});
    }
    console.log('Three full HD review frames saved.');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
