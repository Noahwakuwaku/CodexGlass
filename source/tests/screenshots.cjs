// README captures use the manager UI and a synthetic local Workshop video.
const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const output=name=>path.join(__dirname,'../../docs/images',name+'.png');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const camera=await page.context().newCDPSession(page);
  async function capture(name,locator){
   const clip=await locator.boundingBox();
   const {data}=await camera.send('Page.captureScreenshot',{format:'webp',quality:90,clip:{...clip,scale:1}});
   fs.writeFileSync(path.join(__dirname,'../../docs/images',name+'.webp'),Buffer.from(data,'base64'));
  }
  await page.addScriptTag({path:path.join(__dirname,'../ui/art.js')});
  const demo=await page.evaluate(async()=>{
   const scene=new Image();scene.src=landscape('art0');await scene.decode();
   const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=900;
   const ctx=canvas.getContext('2d');ctx.drawImage(scene,0,0,1600,900);
   document.body.append(canvas);
   const stream=canvas.captureStream(0);
   const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:6000000});
   const chunks=[];recorder.ondataavailable=e=>chunks.push(e.data);
   const done=new Promise(resolve=>recorder.onstop=resolve);
   recorder.start(300);
   for(let i=0;i<80&&(i<12||!chunks.some(c=>c.size>4096));i++){
    ctx.drawImage(scene,0,0,1600,900);
    ctx.fillStyle='white';ctx.fillRect(240+3*i,170-i,2,2);
    stream.getVideoTracks()[0].requestFrame();
    await new Promise(resolve=>setTimeout(resolve,135));
   }
   recorder.stop();await done;stream.getTracks().forEach(t=>t.stop());
   const reader=new FileReader();
   const result=new Promise(resolve=>reader.onload=()=>resolve(reader.result.split(',')[1]));
   reader.readAsDataURL(new Blob(chunks));
   return {video:await result};
  });
  assert(demo.video.startsWith('GkXf')&&demo.video.length>4096, 'Expected WebM frames, got '+demo.video.length+' base64 characters');
  let workshop=false;
  await page.route('**/*',route=>{
   const {hostname,pathname}=new URL(route.request().url());
   if(hostname!=='fixture.invalid')return route.abort();
   const name=pathname.slice(1)||'index.html';
   if(['index.html','app.js','app.css','glass.js','art.js'].includes(name))
    return route.fulfill({path:path.join(__dirname,'../ui',name)});
   if(name==='api/library'){
    const items=workshop?[{id:'lake',title:'湖畔星轨',source:'Workshop',kind:'video',ext:'webm',url:'data:video/webm;base64,'+demo.video}]:[];
    return route.fulfill({json:{items,connected:false}});
   }
   if(name==='api/save')return route.fulfill({json:{}});
   return route.abort();
  });
  await page.goto('https://fixture.invalid/');
  await page.waitForFunction(()=>document.querySelector('#total').textContent==='6');
  await page.click('#presets button:first-child');
  await page.waitForSelector('#saved:has-text("已保存到本机")');
  await page.mouse.move(0,0);
  await page.screenshot({path:output('studio'),animations:'disabled'});
  await page.click('#next');
  await page.locator('#picture img').evaluate(img=>img.decode());
  await page.mouse.move(0,0);
  const stage=page.locator('#stage');
  await stage.screenshot({path:output('home'),animations:'disabled'});
  await page.click('#thread');
  await stage.screenshot({path:output('conversation'),animations:'disabled'});
  await page.click('#gallery');
  await page.mouse.move(0,0);
  await page.locator('#grid img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
  await page.locator('#collection').screenshot({path:output('library'),animations:'disabled'});
  workshop=true;
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#total').textContent==='7');
  await page.click('#prev');
  await page.click('#presets button:first-child');
  await page.mouse.move(0,0);
  await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2,null,{timeout:6000}).catch(async err=>{
   console.log(await page.evaluate(()=>[document.querySelector('#meta').textContent,document.querySelector('video')?.error?.message]));
   throw err;
  });
  await page.waitForTimeout(450);
  await capture('workshop',page.locator('body'));
  await page.click('#thread');
  await page.mouse.move(0,0);
  await page.waitForTimeout(250);
  await capture('reading',stage);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
