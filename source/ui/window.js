// Only structural flags leave the app. Never read text, titles or input values.
(()=>{
 if(!location.href.startsWith('app://-/'))return 'origin';
 if(document.readyState==='loading'||!document.body)return 'loading';
 const has=s=>!!document.querySelector(s);
 const classic=has('[data-app-shell-surface-backing],[data-app-shell-main-pane],[data-app-shell-active-page]');
 const surface=has('[data-app-shell-main-surface],[data-app-shell-page-surface],[data-app-shell-pane-content-viewport]');
 const chrome=has('[data-app-shell-frame],[data-app-shell-leading-sidebar],[data-app-shell-titlebar],[data-app-shell-main-titlebar]');
 const work=has('[data-codex-history-swipe-page]');
 const content=has('[data-composer-surface-variant],[data-thread-scroll-footer]');
 if(!(classic || (surface && (chrome||content||work)) || (work && (chrome||content))))return 'unknown';
 if(document.visibilityState!=='visible')return 'hidden';
 return document.hasFocus()?'focused':'visible';
})()
