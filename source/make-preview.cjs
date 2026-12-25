// Build a self-contained, offline design workbench. No client bridge, HTTP or permissions.
const fs=require('fs'),path=require('path'),read=f=>fs.readFileSync(path.join(__dirname,'ui',f),'utf8').replace(/^\uFEFF/,'');
const file=process.argv[2];if(!file)throw Error('Provide a destination .html');
const offline=String.raw`
const local=[],upload=document.createElement('input');upload.type='file';upload.multiple=true;upload.accept='.jpg,.jpeg,.png,.webp,.mp4,.webm';
function prefs(){try{return JSON.parse(localStorage.getItem('glass-design')||'null')}catch{return null}}
async function api(path,data={}){
 if(path==='library'||path==='refresh')return {items:local,state:prefs()};
 if(path==='save'){
   const keep=JSON.parse(JSON.stringify(data));
   if(!keep.id.startsWith('art')){keep.id='art0';keep.look=keep.profiles.art0||defaults}
   keep.stars=keep.stars.filter(id=>id.startsWith('art'));
   keep.profiles=Object.fromEntries(Object.entries(keep.profiles).filter(([id])=>id.startsWith('art')));
   try{localStorage.setItem('glass-design',JSON.stringify(keep))}catch{return {temporary:true}}return {}
 }
 if(path==='pick'){
  return await new Promise(resolve=>{
   upload.value='';
   upload.oncancel=()=>resolve({items:local});
   upload.onchange=()=>{
    let picked;
    for(const file of upload.files){
     const ext=file.name.split('.').pop().toLowerCase();
     if(!['jpg','jpeg','png','webp','mp4','webm'].includes(ext))continue;
     const id='local'+local.length; picked??=id;
     local.unshift({id,title:file.name,ext,url:URL.createObjectURL(file),source:'Local',kind:['mp4','webm'].includes(ext)?'video':'image'});
    }
    resolve({items:local,picked});
   };upload.click();
  });
 }
 throw Error('此文件仅用于预览。')
}
`;
let js=read('app.js').replace(/async function api\([\s\S]*?^}/m,()=>offline)
.replace(/^\$\('about'\).+$/m,'')
.replace(/async function apply\([\s\S]*?(?=select\(arts\[0\],false\);load\(\);)/,()=>String.raw`
$('restore').hidden=true;
$('connection').onclick=$('about').onclick=()=>dialog('离线体验版','本页面支持内置壁纸和本地文件。图片与视频只在当前页面使用，不会上传，也不会接入官方客户端。关闭页面后需要重新选择本地文件。\n\nWindows 版可自动扫描 Steam 壁纸库，并提供实验性的应用和还原功能。');
$('apply').innerHTML=icon('expand')+'放大预览';
$('apply').onclick=()=>zoom(true);
`)
.replace(/setInterval\(\(\)=>fetch\('alive'\)[\s\S]*$/, '})();')
.replace(".then(()=>text('saved','已保存到本机'))",".then(v=>text('saved',v?.temporary||!snap.id.startsWith('art')?'仅当前页面有效':'内置壁纸设置已保存'))");
const html=read('index.html').replace(/<script defer.*?<\/script>/g,'')
.replace('设置保存在本机','本地预览模式')
.replace('<title>','<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: blob:; media-src blob:; base-uri \'none\'; form-action \'none\'"><title>')
.replace('<link rel="stylesheet" href="app.css">',()=>'<style>'+read('app.css')+'</style>')
.replace('</body>',()=>'<script>'+read('art.js')+'\n'+read('glass.js').split('async function installGlass')[0]+'\n'+js+'</script></body>');
if(js.includes('fetch(')||js.includes('api/launch'))throw Error('Offline build references service');
new Function(html.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync(file,html);
