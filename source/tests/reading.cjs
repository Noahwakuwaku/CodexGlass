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
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
