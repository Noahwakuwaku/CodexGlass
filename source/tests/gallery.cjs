// Exercise returning from preview with a long lazy-loaded gallery.
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const items=Array.from({length:448},(_,i)=>({
 id:'scene'+i,title:'Lake '+i,kind:'scene',source:'Workshop',ext:'png',
 url:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="teal"/></svg>')
}));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:826}});
  page.setDefaultTimeout(5000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1)||'index.html';
   if(url.hostname!=='fixture.invalid')return route.abort();
   if(['index.html','app.css','app.js','glass.js','art.js'].includes(file))
    return route.fulfill({path:path.join(__dirname,'../ui',file)});
   if(file==='api/library')return route.fulfill({json:{items,connected:false,state:{
    id:'art0',look:{},stars:items.slice(0,180).map(p=>p.id),profiles:{}
   }}});
   return route.fulfill({json:{connected:false}});
  });
  await page.goto('https://fixture.invalid/');
  await page.waitForFunction(()=>document.getElementById('total').textContent==='454');
  const card=id=>page.locator('#grid .thumb[title="Lake '+id+'"]');
  const top=id=>card(id).evaluate(el=>el.getBoundingClientRect().top);
  async function preview(id){
   await page.evaluate(index=>{
    const grid=document.querySelector('#grid'),load=document.querySelector('#load');
    while(grid.children.length<index+40&&!load.hidden)load.click();
    grid.querySelector('[title="Lake '+index+'"]').scrollIntoView({block:'center'});
   },id);
   await page.waitForTimeout(250);
   const y=await top(id);
   assert(await page.evaluate(()=>scrollY>1000));
   await card(id).click();
   assert(await page.isVisible('#stage'));
   assert.equal(await page.evaluate(()=>scrollY),0);
   return y;
  }
  async function restored(id,y,search){
   await page.waitForTimeout(350);
   assert.equal(await page.inputValue('#search'),search);
   assert.equal(await page.textContent('#filters .active'),search?'场景':'全部');
   const current=await top(id);
   assert(Math.abs(current-y)<3,'Lake '+id+' was at '+y+' and returned to '+current);
   assert(await page.evaluate(()=>scrollY>1000));
  }
  await page.click('#gallery');
  await page.getByRole('button',{name:'场景',exact:true}).click();
  await page.fill('#search','lake');
  const gallery=await preview(237);
  await page.click('#gallery');
  await restored(237,gallery,'lake');
  await card(237).click();
  await page.click('#favorites');
  assert.equal(await page.inputValue('#search'),'');
  const favorites=await preview(101);
  await page.click('#expand');
  await page.keyboard.press('Escape');
  assert(await page.isVisible('#stage'));
  await page.keyboard.press('Escape');
  await restored(101,favorites,'');
  await card(101).click();
  await page.setViewportSize({width:420,height:850});
  await page.click('#more');
  await restored(237,gallery,'lake');
  await card(237).click();
  await page.keyboard.press('Escape');
  await restored(237,gallery,'lake');
  assert.deepEqual(errors,[]);
  console.log('PASS gallery and favorites independently restore filters, search and card position after preview, zoom and resize');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
