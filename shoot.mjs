// screenshot helper: renders game/index.html headless at 1280x480
import { chromium } from 'playwright';
const shots = JSON.parse((await import('fs')).readFileSync('shots.json','utf8'));
const browser = await chromium.launch({ args:['--no-sandbox'] });
const page = await browser.newPage({ viewport:{width:1280,height:480} });
for (const s of shots) {
  await page.goto('file://' + process.cwd() + '/game/index.html');
  if (s.setup) await page.evaluate(s.setup);
  await page.waitForTimeout(400);
  await page.screenshot({ path:'screenshots/'+s.name, clip:{x:0,y:0,width:1280,height:480} });
}
await browser.close();
