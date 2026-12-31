// QA-only derivative: exact source export; full phone profiles and native Login tap checks.
const fs=require('node:fs');
const assert=require('node:assert/strict');
let s=fs.readFileSync('scripts/ui-ux-audit.mjs','utf8');
function replaceOnce(a,b){assert.ok(s.includes(a),'Missing expected audit anchor: '+a.slice(0,90));s=s.replace(a,b);}
replaceOnce("import { chromium, webkit, expect } from '@playwright/test';","import { chromium, webkit, expect, devices } from '@playwright/test';");
replaceOnce("const ctx=await browser.newContext({hasTouch,deviceScaleFactor,viewport:{width,height:850},serviceWorkers:'block',reducedMotion:'reduce'});",[
  "const model=safari?(width<=360?'iPhone SE':width>=430?'iPhone 14 Pro Max':'iPhone 13'):(width<=360?'Galaxy S9+':'Pixel 7');",
  "const {defaultBrowserType,...profile}=devices[model];",
  "const ctx=await browser.newContext({...profile,viewport:{width,height:profile.viewport.height},screen:{width,height:profile.screen?.height??profile.viewport.height},serviceWorkers:'block',reducedMotion:'reduce'});",
  "console.log('PHONE PROFILE | '+model+' | '+width+'x'+profile.viewport.height+' | DPR '+profile.deviceScaleFactor+' | '+(safari?'WebKit':'Chromium'));"
].join('\n  '));
replaceOnce("if(process.env.UI_AUDIT_CHECK && !label.includes(process.env.UI_AUDIT_CHECK)) return;","if(process.env.UI_AUDIT_CHECK && !label.includes(process.env.UI_AUDIT_CHECK)) return;\n  if (!/\\b(?:320|360|390|412|430)px\\b/.test(label) && !/^Simple login (?:mocked|isolated)/.test(label)) return;");
replaceOnce("for (const [width,touch] of [[320,true],[390,true],[430,true],[768,true],[1024,true],[1366,false],[1797,false]]) await check('Simple login layout and validation at '+width+'px',async()=>{","for (const [width,touch] of [[320,true],[360,true],[390,true],[412,true],[430,true]]) await check('Simple login layout and validation at '+width+'px',async()=>{");
const a=s.indexOf("await check('Simple login layout and validation at ");
const b=s.indexOf("await check('Simple login mocked incorrect credentials",a);
assert.ok(a>0&&b>a);
let login=s.slice(a,b);
const anchor="     const card=p.locator('.login-layout .auth-card');";
assert.ok(login.includes(anchor));
login=login.replace(anchor,[
"     const actual=await p.evaluate(()=>({width:innerWidth,dpr:devicePixelRatio,touch:navigator.maxTouchPoints,pointer:matchMedia('(pointer:coarse)').matches,hover:matchMedia('(hover:none)').matches,ua:navigator.userAgent}));",
"     console.log('LOGIN PHONE RUNTIME | '+JSON.stringify(actual));",
"     assert.equal(actual.width,width);assert.ok(actual.dpr>=2&&actual.pointer&&actual.hover);if(!safari)assert.ok(actual.touch>0);assert.match(actual.ua,safari?/iPhone/:/Android/);",
"     await p.evaluate(()=>{window.__loginTouch=[];for(const type of ['touchstart','touchend','pointerdown'])document.addEventListener(type,e=>window.__loginTouch.push({type,pointer:e.pointerType??null}),{capture:true,passive:true});});",
anchor
].join('\n'));
login=login.replaceAll('.click()','.tap()');
const validation="     await expect(card.getByRole('status').filter({hasText:'Enter a valid email address.'})).toBeVisible();";
assert.ok(login.includes(validation));
login=login.replace(validation,validation+"\n     const events=await p.evaluate(()=>window.__loginTouch);console.log('LOGIN NATIVE TOUCH | '+JSON.stringify(events));assert.ok(events.some(e=>e.type==='touchstart')&&events.some(e=>e.type==='touchend'),'Native login tap required');");
const end="     assert.deepEqual(errors,[],'Unexpected login page errors');";
assert.ok(login.includes(end));
login=login.replace(end,[
"     await p.reload({waitUntil:'domcontentloaded'});",
"     await expect(card.getByRole('heading',{name:'Log in or sign up',exact:true})).toBeVisible();",
"     await expect(card.getByRole('button',{name:'Log in →',exact:true})).toBeVisible();",
"     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Reload overflow');",
end
].join('\n'));
s=s.slice(0,a)+login+s.slice(b);
const marker="await check('Mobile modernization CSS source boundary'";
assert.ok(s.includes(marker));
const test=[
"await check('Actual device properties and touch city selection at '+(safari?390:412)+'px',async()=>{",
"  const width=safari?390:412,ctx=await context(width,true,true,1,'schedule');",
"  try {",
"    const p=await open(ctx,'');",
"    const actual=await p.evaluate(()=>({width:innerWidth,dpr:devicePixelRatio,touch:navigator.maxTouchPoints,pointer:matchMedia('(pointer:coarse)').matches,hover:matchMedia('(hover:none)').matches,ua:navigator.userAgent}));",
"    console.log('PHONE RUNTIME | '+JSON.stringify(actual));",
"    assert.equal(actual.width,width);assert.ok(actual.dpr>=2&&actual.pointer&&actual.hover); if(!safari)assert.ok(actual.touch>0);assert.match(actual.ua,safari?/iPhone/:/Android/);",
"    await p.evaluate(()=>{window.__phoneTouch=[];for(const type of ['touchstart','touchend','pointerdown'])document.addEventListener(type,e=>window.__phoneTouch.push({type,pointer:e.pointerType??null}),{capture:true,passive:true});});",
"    await p.locator('header .city-btn').tap();",
"    const dialog=p.getByRole('dialog',{name:'Choose your city'});await expect(dialog).toBeVisible();",
"    await dialog.getByRole('searchbox',{name:'Search city'}).fill('Jaipur');",
"    await dialog.locator('.mg-city-card[data-city=\"jaipur\"]').tap();await expect(dialog).toBeHidden();",
"    const events=await p.evaluate(()=>window.__phoneTouch);console.log('PHONE TOUCH EVENTS | '+JSON.stringify(events));assert.ok(events.some(e=>e.type==='touchstart')&&events.some(e=>e.type==='touchend'),'Touch tap must dispatch touch events');",
"    await p.screenshot({path:process.env.UI_AUDIT_SCREENSHOT_DIR+'/native-touch-'+(safari?'iphone':'android')+'.png'});",
"  }finally{await ctx.close()}",
"});",
""
].join('\n ');
s=s.replace(marker,test+marker);

fs.writeFileSync('scripts/ui-ux-phone-device.mjs',s);
