// Exercise the generated offline file and the same renderer in an isolated host.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'glass-fit-'));
const preview=path.join(dir,'preview.html');
const clip=path.join(__dirname,'test.webm');
(async()=>{
 execFileSync(process.execPath,[path.join(__dirname,'../make-preview.cjs'),preview]);
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:826}});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(preview).href);
  const checkFit=async(selector,value)=>page.waitForFunction(([s,v])=>{
   const m=document.querySelector(s);
   return m&&(m.videoWidth||m.naturalWidth)&&getComputedStyle(m).objectFit===v&&getComputedStyle(m).transform==='none';
  },[selector,value]);
  const choose=mode=>page.click('[data-fit="'+mode+'"]');
  const pick=async file=>{
   const [dialog]=await Promise.all([page.waitForEvent('filechooser'),page.click('#import')]);
   await dialog.setFiles(file);
  };
  assert.equal(await page.textContent('#total'),'6');
  await checkFit('#picture img','cover');
  await page.click('summary');
  for(const [width,height] of [[960,680],[1280,720],[1366,826]]){
   await page.setViewportSize({width,height});
   assert(await page.evaluate(()=>document.querySelector('#apply').getBoundingClientRect().bottom<=innerHeight));
  }
  await choose('contain');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('glass-design'))?.profiles.art0.fit==='contain');
  await page.reload();
  await checkFit('#picture img','contain');
  await page.click('#next');
  await checkFit('#picture img','cover');
  await page.click('#prev');
  await checkFit('#picture img','contain');
  await page.click('#reset');
  await checkFit('#picture img','cover');
  if(!await page.isVisible('#fit'))await page.click('summary');
  for(const [w,h,fit] of [[240,480,'contain'],[600,600,'contain'],[3200,900,'contain'],[1920,1080,'cover'],[80,45,'cover']]){
   const png=await page.evaluate(([w,h])=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const ctx=c.getContext('2d');ctx.fillStyle='teal';ctx.fillRect(0,0,w,h);
    return c.toDataURL().split(',')[1];
   },[w,h]);
   await pick({name:'sample.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
   await page.waitForFunction(size=>document.querySelector('#meta').textContent.includes(size),w+' × '+h);
   await checkFit('#picture img',fit);
   await choose('scale-down');
   await checkFit('#picture img','scale-down');
  }
  await pick(clip);
  await checkFit('#picture video','cover');
  const video=await page.locator('#picture video').elementHandle();
  await page.click('#expand');
  await page.setViewportSize({width:420,height:850});
  await checkFit('#picture video','contain');
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:1366,height:826});
  await checkFit('#picture video','cover');
  await choose('contain');
  await checkFit('#picture video','contain');
  assert(await video.evaluate(v=>v.isConnected&&!v.paused));
  console.log('PASS offline startup, saved fit, reset, portrait, square, panoramic, small images, video resize and reuse');

  await page.goto('about:blank');
  await page.setContent('<input type="file">');
  await page.setInputFiles('input',clip);
  await page.addScriptTag({path:path.join(__dirname,'../ui/glass.js')});
  await page.evaluate(async()=>{
   const look={x:15,y:80,fit:'auto',glass:15,shade:20};
   await installGlass({id:'clip',video:true,look},document.querySelector('input'));
  });
  await checkFit('#cg-wall-v1 video','cover');
  const player=await page.locator('#cg-wall-v1 video').elementHandle();
  await page.setViewportSize({width:640,height:960});
  await checkFit('#cg-wall-v1 video','contain');
  await page.evaluate(()=>window.__codexGlassLocalV1.adjust({x:15,y:80,fit:'cover',glass:15,shade:20}));
  await checkFit('#cg-wall-v1 video','cover');
  assert.equal(await player.evaluate(v=>getComputedStyle(v).objectPosition),'15% 80%');
  await page.evaluate(()=>window.__codexGlassLocalV1.remove());
  assert(await player.evaluate(v=>!v.isConnected&&v.paused));
  assert.deepEqual(errors,[]);
  console.log('PASS simulated client video resize, manual override, focal position and cleanup');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 if(fs.existsSync(preview))fs.unlinkSync(preview);
 fs.rmdirSync(dir);
});
