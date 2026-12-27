// Review the very same composition, including its warm-up clock and local fonts.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const path=require('node:path'), fs=require('node:fs');
const prefix='http://local.invalid/';
const out=path.resolve(__dirname,'../../data/killtest/day4');
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await b.newPage({viewport:{width:1920,height:1080},serviceWorkers:'block'});
    page.on('pageerror',e=>console.error(e.message));
    await page.route('**/*',r=>{
      const file=r.request().url().slice(prefix.length);
      return /^(index\.html|assets\/[\w.-]+)$/.test(file)?r.fulfill({path:path.join(out,'film',file)}):r.abort();
    });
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
    await save(path.join(out,'review-stills.jpg'),{w:448,cols:3,times:[
      0,2.5,5.7,7.8,11.6,14.78,18.7,23.32,29,32,35.6,39,41.9,44.8,48,52.8,56.6,59,63,64.8,68.9,73,76.14,79,84.75,87.9,94,97.55,99.2,103.9]});
  }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
