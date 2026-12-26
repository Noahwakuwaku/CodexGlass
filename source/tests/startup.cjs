const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
  for(const [width,height] of [[1440,900],[1024,720],[420,840],[360,640],[320,570]]){
   const p=await b.newPage({viewport:{width,height}});
   p.setDefaultTimeout(4000);
   let options={login:false,silent:true,tray:true,launch:false,resume:true,reload:true,shortcut:false};
   const errors=[],calls=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',route=>{
    const req=route.request(),{hostname,pathname}=new URL(req.url());
    if(hostname!=='fixture.invalid')return route.abort();
    const file=pathname.slice(1)||'index.html';
    if(['index.html','app.css','art.js','glass.js','app.js'].includes(file))
     return route.fulfill({path:path.join(__dirname,'../ui',file)});
    calls.push(file);
    if(file==='api/library')return route.fulfill({json:{items:[],desktop:true,connected:false}});
    if(file==='alive')return route.fulfill({json:{connected:true,active:'art0',trayRevision:1,applied:{id:'art0',look:{autoRead:false}}}});
    if(file==='api/check')return route.fulfill({json:{connected:true,active:'art0',matched:true}});
    if(file==='api/startup')return route.fulfill({json:{options,saved:true}});
    if(file==='api/configure'){
     const request=req.postDataJSON();
     if(!request.consent&&request.options.launch)return route.fulfill({json:{confirm:true}});
     options=request.options;
    }
    return route.fulfill({json:{}});
   });
   await p.goto('https://fixture.invalid/');
   await p.click('#startup');await p.waitForSelector('#preferences');
   assert(await p.isDisabled('[name=silent]'));
   assert(await p.isHidden('#portWarning'));
   await p.click('[name=login]');
   assert(await p.isEnabled('[name=silent]'));
   await p.click('[name=launch]');
   await p.click('[name=shortcut]');
   assert(await p.isVisible('#portWarning'));
   await p.click('#savePrefs');
   await p.waitForSelector('#savePrefs:has-text("确认并启用")');
   assert(!options.login);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('header').scrollWidth<=innerWidth && document.querySelector('#preferences').scrollWidth<=document.querySelector('#preferences').clientWidth+1),'overflow '+width);
   await p.keyboard.press('Escape');
   assert(!options.launch);
   await p.click('#startup');await p.waitForSelector('#preferences');
   assert(!await p.isChecked('[name=login]'));
   for(const field of ['login','launch','shortcut'])await p.click('[name='+field+']');
   await p.click('#savePrefs');await p.waitForSelector('#savePrefs:has-text("确认并启用")');
   await p.click('#savePrefs');await p.waitForSelector('#preferences',{state:'hidden'});
   assert(options.login&&options.shortcut&&options.launch&&options.tray);
   await p.click('#startup');await p.waitForSelector('#preferences');
   assert(await p.isChecked('[name=launch]'));
   if(width===1440||width===360)await p.screenshot({path:path.join(__dirname,'../../out/startup-'+width+'.png')});
   await p.click('[name=resume]');
   assert(await p.isDisabled('[name=launch]')&&!await p.isChecked('[name=launch]'));
   await p.click('#savePrefs');await p.waitForSelector('#preferences',{state:'hidden'});
   assert(!options.resume&&!options.launch);
   await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await p.waitForSelector('#autoRead[aria-checked="false"]');
   await p.waitForSelector('#syncState:has-text("已同步")');
   assert(!calls.includes('api/launch'));assert.deepEqual(errors,[]);
   console.log('PASS desktop settings',width,height);await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
