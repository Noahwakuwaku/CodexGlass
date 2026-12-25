// Standalone fixture with a nested composer. No connection to an actual client.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  const page=await browser.newPage();
  await page.setContent('<html class="dark"><body><div data-app-shell-main-pane><div data-composer-surface-variant style="width:600px;background:#131729"><div style="border-radius:24px;background:#333;width:100%"><textarea id="prompt-textarea"></textarea></div></div></div></body></html>');
  for(const file of ['../ui/art.js','../ui/glass.js','reading.js'])await page.addScriptTag({path:path.join(__dirname,file)});
  await page.waitForFunction(()=>/^(PASS|FAIL)/.test(document.title));
  assert.equal(await page.title(),'PASS reading and glass');
  // The latest turn may mark its full-width wrapper, while other versions
  // mark the rounded message directly. Neither should inherit composer paint.
  await page.evaluate(async()=>{
   document.body.innerHTML='<main data-app-shell-active-page="true" style="max-width:860px;margin:60px auto;color:white;font:18px/1.6 sans-serif"></main>';
   await installGlass({id:'art0',look:{shade:30,glass:12,input:58,reading:2,x:50,y:50}},null);
   const main=document.querySelector('main');
   main.innerHTML='<div data-conversation-bubble style="padding-bottom:32px"><div class="message">短消息</div></div><div data-conversation-bubble class="message"></div>';
   main.lastChild.textContent='这是较长的消息，用来检查窄窗口下自动换行后的气泡背景。'.repeat(3);
   for(const el of main.querySelectorAll('.message'))el.style.cssText='width:fit-content;max-width:70%;margin-left:auto;background:rgb(48,48,48);border-radius:24px;padding:10px 18px';
  });
  await page.waitForFunction(()=>document.getElementById('cg-wall-v1')?.style.getPropertyValue('--cg-soft')==='2px');
  for(const width of [1600,960,380]){
   await page.setViewportSize({width,height:900});
   for(const input of [58,100,0]){
    const colors=await page.evaluate(input=>{
     window.__codexGlassLocalV1.adjust({shade:30,glass:12,input,reading:2,x:50,y:50});
     return [...document.querySelectorAll('main div')].map(el=>getComputedStyle(el).backgroundColor);
    },input);
    assert.deepEqual(colors,['rgba(0, 0, 0, 0)','rgb(48, 48, 48)','rgb(48, 48, 48)']);
   }
  }
  await page.evaluate(()=>window.__codexGlassLocalV1.remove());
  console.log('PASS reading, composer, full-width message rows and native bubbles');
  await page.route('https://fixture.invalid/**',route=>route.fulfill({contentType:'text/html',body:
   '<style>.off{display:none}</style><main data-app-shell-active-page="true"></main><section data-app-shell-active-page="true"><div class="off"><article style="height:20px"></article></div></section>'}));
  await page.goto('https://fixture.invalid/');
  for(const file of ['art.js','glass.js'])await page.addScriptTag({path:path.join(__dirname,'../ui',file)});
  await page.evaluate(()=>installGlass({id:'art1',look:{x:50,y:50,shade:30,glass:12,reading:11}},null));
  const expectBlur=async px=>page.waitForFunction(value=>document.getElementById('cg-wall-v1')?.style.getPropertyValue('--cg-soft')===value,px+'px',{timeout:1200});
  await expectBlur(0);
  // Navigate before the list exists, then switch back before it can load.
  await page.evaluate(()=>history.pushState(null,'','/local/12345678-abcd-4321'));
  await expectBlur(11);
  await page.evaluate(()=>history.replaceState(null,'','/'));
  await expectBlur(0);
  const container=page.locator('section div');
  await container.evaluate(e=>e.className='');
  await page.waitForTimeout(330);
  await page.locator('article').evaluate(e=>e.setAttribute('data-turn-id','sample'));
  await expectBlur(11);
  await container.evaluate(e=>e.className='off');
  await expectBlur(0);
  await container.evaluate(e=>e.className='');
  await expectBlur(11);
  await container.evaluate(e=>e.setAttribute('aria-hidden','true'));
  await expectBlur(0);
  await container.evaluate(e=>e.removeAttribute('aria-hidden'));
  await expectBlur(11);
  await page.evaluate(()=>{
   history.pushState(null,'','/local/aaaaaaaa-bbbb-cccc');
   history.pushState(null,'','/');
   history.pushState(null,'','/local/cccccccc-bbbb-aaaa');
   document.querySelector('article').remove();
  });
  await page.waitForTimeout(350);
  await expectBlur(11);
  await page.evaluate(()=>{history.pushState(null,'','/');window.__codexGlassLocalV1.remove()});
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(()=>document.getElementById('cg-wall-v1')),null);
  console.log('PASS route before messages, delayed turn, cached pane visibility, rapid navigation, cleanup');
  const result=await page.evaluate(async()=>{
   document.body.innerHTML='<main data-app-shell-active-page="true">'+
    '<article data-message-author-role="assistant">Example</article>'.repeat(1000)+
    '<div data-composer-surface-variant><textarea id="prompt-textarea"></textarea></div></main>';
   await installGlass({id:'art2',look:{shade:30,glass:0,input:60,reading:8,x:50,y:50}},null);
   const box=document.querySelector('textarea'),sample=document.querySelector('article');
   const backdrop=getComputedStyle(box.parentElement).backdropFilter;
   let scans=0;
   const original=document.querySelectorAll;
   document.querySelectorAll=function(...args){scans++;return original.apply(this,args)};
   try{
    for(let i=0;i<60;i++){
     box.value+='x';box.dispatchEvent(new Event('input',{bubbles:true}));
     sample.style.opacity=String(.9+i%2*.1);
     await new Promise(resolve=>setTimeout(resolve,5));
    }
    return {scans,backdrop};
   }finally{document.querySelectorAll=original;window.__codexGlassLocalV1.remove()}
  });
  assert.equal(result.backdrop,'none');
  assert.equal(result.scans,0);
  console.log('PASS 1,000 messages, 60 input events, no document-wide scans while typing, zero glass disables backdrop filter');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
