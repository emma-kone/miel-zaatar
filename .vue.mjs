import { chromium } from 'playwright-core'
const [,,S,U]=process.argv,b=await chromium.launch({channel:'chrome'})
await Promise.all([['d',1440,900],['m',390,844],['t',768,1024]].map(async([n,width,height])=>{const p=await b.newPage({viewport:{width,height}}),e=[];p.on('pageerror',x=>e.push(x.message));p.on('response',r=>r.status()>=400&&e.push(r.status()+' '+r.url()));await p.goto(U);await p.waitForTimeout(4000);await p.screenshot({path:`${S}/w-${n}.png`});await p.evaluate(()=>scrollTo(0,innerHeight*5.5));await p.waitForTimeout(4000);await p.screenshot({path:`${S}/w-${n}2.png`});console.log(n,await p.title(),'erreurs',e)}))
await b.close()
