const fs=require("fs"),vm=require("vm"),assert=require("assert/strict"),path=require("path");
const probe=fs.readFileSync(path.join(__dirname,"../ui/window.js"),"utf8");
let n=0;
function test(expected,attrs,opts={}){
 const flags=attrs.split(' ').map(x=>'[data-'+x+']');
 const document={body:{},visibilityState:opts.hidden?'hidden':'visible',readyState:opts.loading?'loading':'complete',hasFocus:()=>!!opts.focus,querySelector:s=>s.split(',').some(v=>flags.includes(v))?{}:null};
 assert.equal(vm.runInNewContext(probe,{document,location:{href:opts.href||'app://-/index.html'}}),expected);n++;
}
for(const k of ['main-pane','surface-backing','active-page']){
 const attr='app-shell-'+k;
 test('visible',attr);test('focused',attr,{focus:true});test('hidden',attr,{hidden:true,focus:true});
}
test('origin','app-shell-main-pane',{href:'https://example.invalid/'});
test('origin','app-shell-main-pane',{href:'app://-extra/'});
test('loading','app-shell-main-pane',{loading:true});
test('unknown','');
test('unknown','composer-surface-variant');
test('unknown','app-shell-frame');
test('unknown','app-shell-main-surface');
test('visible','app-shell-main-surface app-shell-leading-sidebar');
test('visible','app-shell-pane-content-viewport app-shell-titlebar');
test('focused','codex-history-swipe-page composer-surface-variant',{focus:true});
test('hidden','app-shell-page-surface thread-scroll-footer',{hidden:true});
console.log('PASS',n,'window probe fixtures');
