// Original vector landscapes. A single rasterizable image per scene, no animation loop.
function landscape(id){
 const n=+id.slice(-1), colors=[
 ['#1a2556','#786cba','#ffac92','#ffedc7','#403b85','#282960','#101731','#7981c1'],
 ['#052639','#087787','#94ddca','#e9ffd8','#257680','#124854','#042638','#208389'],
 ['#451d48','#c45862','#ffc574','#fff1bd','#a43b50','#5d233f','#250f2a','#e76c59'],
 ['#101432','#283b85','#938ce1','#fff8e2','#423e9a','#202563','#0c1133','#3c4895'],
 ['#222740','#925996','#f7a7b3','#ffe3d4','#824c81','#482a60','#24152f','#aa69a0'],
 ['#18242d','#62717b','#d1cdc1','#fff9ea','#566374','#303e4a','#111d27','#79818c']][n];
 const [sky,middle,horizon,ivory,far,near,ink,lake]=colors;
 let seed=181+n*135,r=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296),round=Math.round;
 const x=[1236,932,1230,1190,1100,976][n],y=[275,368,374,220,286,265][n],radius=[80,58,107,48,84,73][n];
 const gradient=(k,a,b,c)=>'<linearGradient id="'+k+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset=".62" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>';
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1600 900"><defs>'+gradient('s',sky,middle,horizon)+gradient('l',horizon,lake,near)+gradient('a',far,middle,horizon)+
 '<radialGradient id="g"><stop stop-color="'+ivory+'" stop-opacity=".53"/><stop offset="1" stop-color="'+horizon+'" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="620" fill="url(#s)"/><circle cx="'+x+'" cy="'+y+'" r="389" fill="url(#g)"/>';
 for(let i=0;i<160;i++)svg+='<circle fill="white" opacity="'+(r()*.73).toFixed(2)+'" r="'+(.35+r()).toFixed(2)+'" cx="'+round(r()*1600)+'" cy="'+round(r()*320)+'"/>';
 svg+='<circle fill="'+ivory+'" cx="'+x+'" cy="'+y+'" r="'+radius+'"/>';
 for(let i=0;i<36;i++){
   let a=round(r()*1700-150),b=round(r()*330+140),w=round(r()*310+50);
   svg+='<path d="M'+a+' '+b+'q'+round(w*.6)+' -'+round(r()*20)+' '+w+' -8z" fill="'+ivory+'" opacity=".105"/>';
 }
 function ridge(layer,base,height,fill,bottom,opacity){
   let p='M0 '+bottom,noise=0,f=1.7*r()+1;
   for(let j=0;j<=1600;j+=4){
     noise=noise*.84+(r()-.5)*13;
     let h=height*(.55+.26*Math.sin(f*j*.006+layer)+.11*Math.cos(j*.028+layer)+.06*Math.cos(j*.06))*Math.min(1,Math.abs(j-x)/500+.21);
     p+='L'+j+' '+round(base-h+noise);
   }
   svg+='<path d="'+p+'V'+bottom+'Z" fill="'+fill+'" opacity="'+opacity+'"/>';
 }
 ridge(1,535,260,far,618,.46);ridge(3,566,240,far,618,.77);ridge(5,599,220,near,618,.85);
 svg+='<rect y="606" width="1600" height="294" fill="url(#l)"/>';
 for(let i=0;i<360;i++){
  let t=r(),a=i%2?x+(r()-.5)*(100+t*430):r()*1600,b=607+t*293;
  svg+='<path stroke="'+(i%2?ivory:near)+'" stroke-width="'+(r()*2+.5).toFixed(1)+'" opacity="'+(i%2?.45:.23)+'" d="M'+round(a)+' '+round(b)+'h'+round(r()*(12+t*45))+'"/>';
 }
 for(let j=0;j<2;j++){
   let p='M0 900',trees='';
   for(let i=0;i<=1600;i+=4){
    let y0=round(498+j*100+Math.pow(i/1600,.71)*494+Math.sin(i*.018+j)*14+r()*10);
    p+='L'+i+' '+y0;
    let h=round(r()**2*(100-j*38)+7);
    if(y0<895)trees+='M'+i+' '+(y0-h)+'l'+round(h*.15)+' '+(h+12)+'h-'+round(h*.3)+'Z';
   }
   svg+='<path fill="'+(j?ink:near)+'" d="'+p+'V900Z'+trees+'" fill-rule="nonzero" transform="'+(j?'translate(1600,0) scale(-1,1)':'')+'"/>';
 }
 svg+='<path fill="'+ink+'" d="M0 561 Q240 795 598 872 L726 900 H0Z"/>';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg+'</svg>');
}
