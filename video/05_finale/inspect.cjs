// Review the very same composition, including its warm-up clock and local fonts.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const path=require('node:path'), fs=require('node:fs');
const prefix='http://local.invalid/';
const out=path.resolve(__dirname,'../../data/killtest/finale');
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await b.newPage({viewport:{width:1920,height:1080},serviceWorkers:'block'});
    page.on('pageerror',e=>console.error(e.message));
    await page.route('**/*',r=>{
      const file=r.request().url().slice(prefix.length);
      return /^(index\.html|assets\/[\w.-]+)$/.test(file)?r.fulfill({path:path.join(out,'film',file)}):r.abort();
    });
    page.on('requestfailed',r=>console.error('Request error',r.request?.url?.()||r.url().slice(0,100)));
    await page.goto(prefix+'index.html');
    await page.waitForFunction(()=>window.framesReady,null,{timeout:60000});
    const save=async(key,options)=>{
      const data=await page.evaluate(({times,w,cols})=>{
        const img=document.createElement('canvas');
        img.width=w*cols;
        const h=w*9/16;
        img.height=h*Math.ceil(times.length/cols);
        const c=img.getContext('2d');
        c.imageSmoothingQuality='high';
        for(const [i,t] of times.entries()){
          if(t==='poster'){box(0,0,W,H,black);opening(2,true)}
          else window.__timelines.main.seek(2+t,false);
          const x=w*(i%cols),y=h*Math.floor(i/cols);
          c.drawImage(ctx.canvas,x,y,w,h);
          if(times.length>1){
            c.fillStyle='#131313';c.fillRect(x,y,48,19);
            c.font='14px sans-serif';c.fillStyle='white';c.fillText(t,x+4,y+14);
          }
        }
        return img.toDataURL(times.length===1?'image/png':'image/jpeg',.94).split(',')[1];
      },options);
      fs.writeFileSync(key,Buffer.from(data,'base64'));
    };
    await save(path.join(__dirname,'thumbnail.png'),{times:['poster'],w:1280,cols:1});
    await save(path.join(out,'review-stills.jpg'),{w:384,cols:5,times:[
      0,2,4.25,6.8,9.8,10.8,12.3,14,17.4,20.4,22.5,24.95,26.6,28.1,29.2,30.45,31.4,34.7,35.92,36.4,37.5,39.4,40.6,41.3,43.98,44.7,46.35,48,49.4,51,53,55,57.4,59,61,63.2,65,66.8,67.8,69.7,71,72.5,74.7,76.7,78.2,80.7,83.5,85.6,87.7,89.9]});
    if(process.argv.length>2) await save(path.join(out,'detail.jpg'),{times:process.argv.slice(2).map(Number),w:800,cols:2});
    console.log('Checked thumbnail and sampled motion.');
  }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
