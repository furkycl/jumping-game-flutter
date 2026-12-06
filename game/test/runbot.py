import asyncio, json, sys
from playwright.async_api import async_playwright
BOT=open('test/bot.js').read()
R=json.load(open('test/routes.json'))
sel=[s for s in sys.argv[1].split(',')] if len(sys.argv)>1 and sys.argv[1] else list(R.keys())+[str(i) for i in range(30,36)]
tries=int(sys.argv[2]) if len(sys.argv)>2 else 3
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=await b.new_page(viewport={"width":640,"height":400}); errs=[]
        pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8766/dist/test.html?q=0"); await pg.wait_for_timeout(5000)
        await pg.evaluate("window.__kp.setQuality(0)")
        out={}
        for k in sel:
            res=[]
            for a in range(tries):
                route=R[k] if k in R else await pg.evaluate(f'window.__kp.LEVELS[{k}].route')
                r=await pg.evaluate(BOT,[int(k),route,400]); res.append(r)
                if r['fin'] and r['deaths']==0: break
            okr=[r for r in res if r['fin']]
            bestr=min(okr,key=lambda r:r['runT']) if okr else res[-1]
            print(k, 'OK' if okr else 'FAIL', bestr['runT'] if okr else '', 'deaths',bestr['deaths'], 'wi',bestr['wi'],'/',bestr['n'], bestr['pos'], bestr['log'][:5], flush=True)
            out[k]={'ok':bool(okr),'t':bestr['runT']}
        json.dump(out,open('test/botres.json','w'))
        print('errors',errs[:5])
        await b.close()
asyncio.run(main())
