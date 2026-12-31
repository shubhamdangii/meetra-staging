// Derive a disposable phone-only test from the existing suite without modifying the source repo.
const fs = require('node:fs');
const assert = require('node:assert/strict');
let s = fs.readFileSync('scripts/ui-ux-audit.mjs','utf8');
const oldImport = "import { chromium, webkit, expect } from '@playwright/test';";
assert.ok(s.includes(oldImport));
s = s.replace(oldImport, "import { chromium, webkit, expect, devices } from '@playwright/test';");
const oldContext = "const ctx=await browser.newContext({hasTouch,deviceScaleFactor,viewport:{width,height:850},serviceWorkers:'block',reducedMotion:'reduce'});";
assert.ok(s.includes(oldContext));
s = s.replace(oldContext, [
"const model=safari?(width<=360?'iPhone SE':width>=430?'iPhone 14 Pro Max':'iPhone 13'):(width<=360?'Galaxy S9+':'Pixel 7');",
"const {defaultBrowserType,...profile}=devices[model];",
"const ctx=await browser.newContext({...profile,viewport:{width,height:profile.viewport.height},screen:{width,height:profile.screen?.height??profile.viewport.height},serviceWorkers:'block',reducedMotion:'reduce'});",
"console.log('PHONE PROFILE | '+model+' | '+width+'x'+profile.viewport.height+' | DPR '+profile.deviceScaleFactor+' | '+(safari?'WebKit':'Chromium'));"
].join('\n  '));
const oldFilter="if(process.env.UI_AUDIT_CHECK && !label.includes(process.env.UI_AUDIT_CHECK)) return;";
assert.ok(s.includes(oldFilter));
s = s.replace(oldFilter, oldFilter+"\n  if (!/\\b(?:320|360|390|412|430)px\\b/.test(label)) return;");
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
