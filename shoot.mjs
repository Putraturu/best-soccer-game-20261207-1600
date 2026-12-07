// screenshot helper: renders game/index.html headless at 1280x480
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'fs';
import { createServer } from 'http';
import { extname, join, normalize } from 'path';
import { statSync, readFileSync as rf } from 'fs';

const root = process.cwd();
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.json':'application/json', '.svg':'image/svg+xml' };

function serve() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      try {
        const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
        let filePath = normalize(join(root, urlPath));
        if (!filePath.startsWith(root)) { res.statusCode = 403; res.end('forbidden'); return; }
        let st;
        try { st = statSync(filePath); } catch { res.statusCode = 404; res.end('not found'); return; }
        if (st.isDirectory()) filePath = join(filePath, 'index.html');
        const data = rf(filePath);
        res.setHeader('Content-Type', mime[extname(filePath)] || 'application/octet-stream');
        res.end(data);
      } catch (e) {
        res.statusCode = 500; res.end(String(e));
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

const shots = JSON.parse(readFileSync('shots.json', 'utf8'));
mkdirSync('screenshots', { recursive: true });
const { server, port } = await serve();
const base = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 480 } });

for (const s of shots) {
  await page.goto(base + '/game/index.html', { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.game);
  // Make the game canvas fill the viewport for a clean 1280x480 capture.
  await page.addStyleTag({ content: `
    body { margin:0 !important; min-height:0 !important; display:block !important; background:#2f6f35 !important; overflow:hidden !important; }
    .wrap { width:1280px !important; padding:0 !important; margin:0 !important; }
    .hud, .help { display:none !important; }
    .canvas-wrap { width:1280px !important; height:480px !important; border-radius:0 !important; box-shadow:none !important; }
    canvas { width:1280px !important; height:480px !important; display:block !important; }
  ` });
  await page.setViewportSize({ width: 1280, height: 480 });
  await page.waitForTimeout(50);
  if (s.setup) {
    await page.evaluate((code) => {
      const fn = (0, eval)('(' + code + ')');
      if (typeof fn === 'function') return fn();
      return fn;
    }, s.setup);
  }
  // let render settle (two frames)
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(80);
  await page.screenshot({ path: 'screenshots/' + s.name, clip: { x: 0, y: 0, width: 1280, height: 480 } });
  console.log('shot:', s.name);
}

await browser.close();
server.close();
