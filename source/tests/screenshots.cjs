// README captures use the real UI, built-in artwork and an empty fixture library.
const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict');
const output=name=>path.join(__dirname,'../../docs/images',name+'.png');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const {hostname,pathname}=new URL(route.request().url());
   if(hostname!=='fixture.invalid')return route.abort();
   const name=pathname.slice(1)||'index.html';
   if(['index.html','app.js','app.css','glass.js','art.js'].includes(name))
    return route.fulfill({path:path.join(__dirname,'../ui',name)});
   if(name==='api/library')return route.fulfill({json:{items:[],connected:false}});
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
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
