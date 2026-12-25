// The scrollable editor can be rounded even when the toolbar is a sibling.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path');
const fixture=`<html class="dark"><meta charset="utf-8"><style>
 body{margin:0;height:100vh;display:grid;place-items:center;color:white;font:16px/1.5 "Microsoft YaHei UI",sans-serif}
 main{width:min(820px,94vw)}
 #panel{background:#222;border-radius:26px}
 #panel[data-composer-layout=single-line]{border-radius:32px}
 #editor{border-radius:22px;background:#222}
 #prompt-textarea{padding:16px 18px 0;min-height:24px;max-height:145px;overflow:auto}
 footer{display:flex;align-items:center;gap:10px;padding:10px 15px}
 button{color:inherit;background:transparent;border:none;font:inherit;font-size:14px}
 button:last-child{margin-left:auto;border-radius:50%;width:32px;height:32px;background:white;color:#222;font-size:20px}
 </style><body><main data-app-shell-active-page="true"><div data-thread-scroll-footer="true">
 <div data-composer-surface-variant="default" class="ComposerLayoutRoot-example ComposerSurface-example" id="panel" data-composer-layout="multiline">
 <div data-composer-body><div id="editor"><div id="prompt-textarea" contenteditable="true">帮我整理一下这周的提交记录，按功能分类。<br>再把需要回归测试的部分单独列出来。</div></div>
 <footer data-composer-rows="stacked"><button data-composer-leading-controls>＋</button><button>默认权限</button><button data-composer-trailing-controls>↑</button></footer>
 </div></div></div></main></body></html>`;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME});
 try{
  const page=await browser.newPage({viewport:{width:980,height:310}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setContent(fixture);
  await page.addScriptTag({path:path.join(__dirname,'../ui/art.js')});
  const apply=()=>page.evaluate(()=>installGlass({id:'art0',look:{shade:18,glass:14,input:65,reading:2,x:50,y:50}},null));
  if(process.env.COMPARE_017){
   const old=require('node:child_process').execFileSync('git',['show','v0.1.7:source/ui/glass.js'],{encoding:'utf8'});
   await page.addScriptTag({content:old});
   await apply();
   assert.equal(await page.locator('[data-cg-panel=glass]').getAttribute('id'),'editor');
   await page.screenshot({path:'out/composer-before.png',animations:'disabled'});
  }
  await page.addScriptTag({path:path.join(__dirname,'../ui/glass.js')});
  await apply();
  async function check(radius){
   await page.waitForFunction(()=>document.querySelector('#panel')?.dataset.cgPanel==='glass',null,{timeout:2000});
   const state=await page.evaluate(()=>{
    const panel=document.querySelector('#panel'),r=panel.getBoundingClientRect();
    const inside=[...document.querySelectorAll('#prompt-textarea,footer button')].every(el=>{
     const b=el.getBoundingClientRect();
     return panel.contains(el)&&b.top>=r.top&&b.bottom<=r.bottom&&b.left>=r.left&&b.right<=r.right;
    });
    return [document.querySelectorAll('[data-cg-panel=glass]').length,inside,getComputedStyle(panel).borderTopLeftRadius,
     getComputedStyle(document.querySelector('#editor')).backgroundColor];
   });
   assert.deepEqual(state,[1,true,radius+'px','rgba(0, 0, 0, 0)']);
  }
  await check(26);
  if(process.env.COMPARE_017)await page.screenshot({path:'out/composer-after.png',animations:'disabled'});
  for(const width of [360,900,1600]){
   await page.setViewportSize({width,height:640});
   for(const lines of [1,3,12]){
    await page.evaluate(lines=>{
     const editor=document.querySelector('#prompt-textarea');
     editor.innerHTML=Array(lines).fill('示例文本').join('<br>');
     document.querySelector('#panel').dataset.composerLayout=lines===1?'single-line':'multiline';
     editor.dispatchEvent(new Event('input',{bubbles:true}));
    },lines);
    await check(lines===1?32:26);
   }
  }
  // Older clients may expose only a generic host and mount controls later.
  await page.evaluate(()=>{
   const panel=document.querySelector('#panel');
   panel.className='';document.querySelector('footer').remove();
   window.__codexGlassLocalV1.remove();
  });
  await apply();
  assert.equal(await page.locator('[data-cg-panel=glass]').getAttribute('id'),'editor');
  await page.evaluate(()=>document.querySelector('#panel').insertAdjacentHTML('beforeend','<footer role="toolbar"><button>↑</button></footer>'));
  await check(26);
  await page.evaluate(()=>window.__codexGlassLocalV1.remove());
  assert.equal(await page.locator('[data-cg-panel]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS native and fallback composer, toolbar coverage, late mounting, resize, 1/3/12 lines and cleanup');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
