// Static approval boards only. Requires the approved project assets and
// the earlier 1920x1080 game audit. No network, video capture or synthesis.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PW_MODULE || 'playwright');
const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'video/evidence/day4');
const read = file => JSON.parse(fs.readFileSync(path.join(root, 'data', file), 'utf8'));
const entry = read('cases.json').cases.find(item => item.case.id === 'c03' && item.approved);
const survey = read('lab_snapshot.json').killtest;
const script = entry.case.sentence;
const prism = entry.case.prism;
assert.equal(script, 'प्लेट मूर्ति के सामने रखी थी।');
assert.equal(survey.listeners_completed, 3);
assert.equal(survey.correct, 37);
assert.equal(survey.n, 90);
assert.deepEqual(Object.values(survey.by_delivery).reduce(
  (totals, row) => [totals[0]+row.correct, totals[1]+row.n], [0,0]
), [survey.correct,survey.n]);
assert.equal(Math.max(prism.happy,prism.sad,prism.afraid,prism.angry).toFixed(3),'0.017');

// Use the same peak scale for A and B. Each bar spans 1/100 of the take.
function profile(key) {
  const clip = entry.audio[key];
  const data = fs.readFileSync(path.join(root, 'data/audio', clip.file));
  assert.equal(data.toString('ascii', 8, 12), 'WAVE');
  assert.equal(data.readUInt16LE(20), 1);
  assert.equal(data.readUInt16LE(22), 1);
  assert.equal(data.readUInt16LE(34), 16);
  let pos = 12;
  while (data.toString('ascii', pos, pos + 4) !== 'data') {
    const size = data.readUInt32LE(pos + 4);
    pos += 8 + size + size % 2;
  }
  const n = data.readUInt32LE(pos + 4) / 2;
  const seconds = n / data.readUInt32LE(24);
  assert.equal(seconds, 2.56);
  assert.equal(clip.transcript, script);
  const bars = Array.from({length:100}, (_, i) => {
    let peak = 0;
    for (let p = Math.floor(i*n/100); p < Math.floor((i+1)*n/100); p++) {
      peak = Math.max(peak, Math.abs(data.readInt16LE(pos+8+p*2)));
    }
    return peak;
  });
  return { key, bars, seconds };
}

async function main() {
  fs.mkdirSync(out, {recursive:true});
  const pair = ['A','B'].map(profile);
  const browser = await chromium.launch({headless:true, channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1920,height:1080},serviceWorkers:'block'});
    await page.route('**/*', r=>r.request().url().startsWith('file:') ? r.continue() : r.abort());
    await page.goto(pathToFileURL(path.join(__dirname,'frames.html')).href+'#hook');
    await page.evaluate(({pair,script,prism,survey}) => {
      const el = id => document.getElementById(id);
      function add(parent, tag, label='', cls='') {
        const node = document.createElement(tag);
        node.textContent=label;
        node.className=cls;
        parent.appendChild(node);
        return node;
      }
      const max=Math.max(...pair.flatMap(take=>take.bars));
      for (const {key,bars,seconds} of pair) {
        const row=add(el('pair'),'div','','voice');
        add(row,'strong',key);
        const wave=add(row,'div','','wave');
        for (const val of bars) add(wave,'i').style.height=Math.max(4,val/max*106)+'px';
        add(row,'span',seconds.toFixed(2)+' s');
      }
      const moods=['neutral','happy','sad','afraid','angry'];
      const label=s=>s[0].toUpperCase()+s.slice(1);
      const pct=n=>(n*100).toFixed(1)+'%';
      el('line').textContent=script;
      el('peak').textContent=pct(Math.max(...moods.slice(1).map(k=>prism[k])));
      for (const mood of moods) {
        const line=add(el('scores'),'div');
        add(line,'span',label(mood));
        add(add(line,'span','','rail'),'i').style.width=pct(prism[mood]);
        add(line,'span',pct(prism[mood]));
        const {correct,n}=survey.by_delivery[mood];
        const row=add(el('slices'),'div','','row');
        add(row,'span',label(mood));
        const bars=add(row,'div','','dots');
        for(let i=0;i<n;i++) add(bars,'i','',i<correct?'hit':'');
        add(row,'b',correct+'/'+n);
      }
      el('total').textContent=survey.correct;
      add(el('total'),'em',' / '+survey.n);
      el('sample').textContent=survey.listeners_completed+' listeners × '+(survey.n/survey.listeners_completed)+' clips';
    },{pair,script,prism,survey});
    for (const [i,scene] of ['hook','gate','pilot'].entries()) {
      await page.evaluate(async scene=>{
        location.hash=scene;
        document.body.offsetWidth;
        await document.fonts.ready;
        await Promise.all(Array.from(document.images).map(image=>image.decode()));
      },scene);
      await page.locator('#'+scene).waitFor({state:'visible'});
      const overflow = await page.locator('#'+scene).evaluate(node =>
        Array.from(node.querySelectorAll('*:not(img)')).filter(e=>{
          const r=e.getBoundingClientRect();
          return r.x<-.1 || r.y<-.1 || r.right>1920.1 || r.bottom>1080.1;
        }).map(e=>e.tagName)
      );
      assert.deepEqual(overflow, [], 'Content outside '+scene);
      await page.screenshot({path:path.join(out,'0'+(i+1)+'-'+scene+'.png')});
    }
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
