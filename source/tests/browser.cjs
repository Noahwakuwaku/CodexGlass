// Use a local Chromium with Playwright. All requests are fulfilled by fixtures.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'../ui',name),'utf8');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true});
 try {
 for(const [width,height] of [[1366,826],[1024,720],[420,850]]){
  const page=await b.newPage({viewport:{width,height}});
  const errors=[],calls=[];page.on('pageerror',err=>errors.push(err.message));page.setDefaultTimeout(4000);
  let fail=true, authorized=false;
  await page.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url()),key=url.pathname.slice(1);
   if(url.hostname!=='fixture.invalid')return route.abort();
   if(!key||['app.css','app.js','art.js','glass.js'].includes(key))
    return route.fulfill({contentType:!key?'text/html; charset=utf-8':key.endsWith('css')?'text/css':'text/javascript',body:read(key||'index.html')});
   calls.push(key);
   if(key==='api/library')return route.fulfill({json:{items:[],connected:false}});
   if(key==='api/apply'&&!authorized)return route.fulfill({json:{confirm:true}});
   if(key==='api/launch')authorized=true;
   if(key==='api/launch'&&fail){
    fail=false;
    return route.fulfill({json:{connected:true,error:'W04  主窗口处于隐藏状态。请还原 Codex 并与管理器并排，再重试。\n\n页面 2 · 应用页 1 · 可见 0 · 隐藏 1 · 加载中 0 · 未匹配 0 · 失败 0'}});
   }
   if(key==='api/apply')return route.fulfill({json:{connected:true,active:'art0',result:'ok'}});
   return route.fulfill({json:{}});
  });
  await page.goto('https://fixture.invalid/');
  assert(await page.isVisible('#restore'));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.click('#apply');await page.click('#back');assert(!calls.includes('api/launch'));
  await page.click('#apply');await page.click('#confirm');await page.waitForSelector('#body:has-text("W04")');
  assert.equal(await page.textContent('#confirm'),'重试');
  assert(await page.evaluate(()=>{const e=document.querySelector('dialog'),r=e.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight && e.scrollWidth<=e.clientWidth+1}));
  if(process.env.SHOT&&width===1366)await page.screenshot({path:process.env.SHOT});
  await page.click('#confirm');await page.waitForSelector('#toast:has-text("主题已加载到客户端")');
  assert.equal(calls.filter(x=>x==='api/launch').length,1);
  assert.equal(await page.isEnabled('#apply'),true);assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'cancel, consent, W04, retry, simulated success');await page.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
