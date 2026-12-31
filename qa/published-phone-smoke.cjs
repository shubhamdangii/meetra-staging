const { chromium, webkit, devices }=require('@playwright/test');
const assert=require('node:assert/strict');
const base='https://shubhamdangii.github.io/meetra-staging/';
(async()=>{
 const safari=process.env.UI_AUDIT_BROWSER==='webkit', model=safari?'iPhone 13':'Pixel 7';
 const {defaultBrowserType,...profile}=devices[model];
 const browser=await (safari?webkit:chromium).launch();
 const ctx=await browser.newContext({...profile,serviceWorkers:'block'});
 const failures=[];
 try {
  const before=await ctx.request.get(base+'ui-version.txt',{timeout:30000}); assert.ok(before.ok()); const version=(await before.text()).trim();
  console.log('PUBLIC STAGING VERSION | '+version+' | '+model);
  await ctx.routeWebSocket('**/*',ws=>ws.close());
  await ctx.route('**/*',r=>{const url=new URL(r.request().url());return ['GET','HEAD','OPTIONS'].includes(r.request().method())&&(url.origin===new URL(base).origin||url.hostname==='xzpujadspyhrtassekkd.supabase.co')?r.continue():r.abort();});
  for(const path of ['', 'events/','saved/','meetups/','games/']){
   const p=await ctx.newPage(); const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   try{
    const res=await p.goto(base+path,{waitUntil:'domcontentloaded',timeout:45000});assert.ok(res?.ok(),'HTTP response '+res?.status());
    await p.locator('#main').waitFor({state:'visible',timeout:20000});
    await p.evaluate(()=>document.fonts.ready);
    const geometry=await p.evaluate(()=>({inner:innerWidth,scroll:document.documentElement.scrollWidth,ua:navigator.userAgent,touch:navigator.maxTouchPoints,dpr:devicePixelRatio,coarse:matchMedia('(pointer:coarse)').matches,hover:matchMedia('(hover:none)').matches}));
    assert.equal(geometry.inner,profile.viewport.width);assert.ok(geometry.scroll<=geometry.inner+1,'Horizontal overflow '+JSON.stringify(geometry));assert.ok(geometry.coarse&&geometry.hover&&geometry.dpr>=2);if(!safari)assert.ok(geometry.touch>0);
    await p.screenshot({path:process.env.UI_AUDIT_SCREENSHOT_DIR+'/public-'+(path.replace('/','')||'home')+'.png',timeout:45000});
    if(!path){await p.evaluate(()=>{window.__qaTouch=[];for(const type of ['touchstart','touchend'])document.addEventListener(type,e=>window.__qaTouch.push(e.type),{capture:true,passive:true});});await p.locator('header .city-btn').tap();await p.getByRole('dialog',{name:'Choose your city'}).waitFor({state:'visible',timeout:10000});const touch=await p.evaluate(()=>window.__qaTouch);assert.ok(touch.includes('touchstart')&&touch.includes('touchend'));console.log('PUBLIC TOUCH EVENTS | '+JSON.stringify(touch));await p.reload({waitUntil:'domcontentloaded'});const footer=p.locator('footer.site-footer');await footer.scrollIntoViewIfNeeded({timeout:15000});await p.screenshot({path:process.env.UI_AUDIT_SCREENSHOT_DIR+'/public-footer.png',timeout:45000});}
    assert.deepEqual(errors,[],'Uncaught page errors');console.log('PUBLIC PASS | '+(path||'home')+' | '+JSON.stringify(geometry));
   }catch(e){failures.push(path||'home');console.log('PUBLIC FAIL | '+(path||'home')+' | '+e.message);}
   finally{await p.close();}
  }
  const after=await ctx.request.get(base+'ui-version.txt',{timeout:30000});assert.equal((await after.text()).trim(),version,'Public version changed mid-run');
 }finally{await ctx.close();await browser.close()}
 if(failures.length)throw Error('Published phone smoke failures: '+failures.join(', '));
})().catch(e=>{console.error(e);process.exitCode=1});
