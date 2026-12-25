// node tools/bake.mjs : 3D 캐릭터와 물건을 art/ 의 webp 그림으로 다시 찍는다
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { srv } from '../tests/serve.js';
const { chromium } = createRequire(import.meta.url)('playwright'), br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage();
p.on('pageerror', e => { console.error(e.stack); process.exit(1); });
await p.goto(`http://localhost:${srv.address().port}/tools/${process.argv[2] ?? 'bake'}.html${process.argv[3] ? `#${process.argv[3]}` : ''}`); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 100000 });
const out = await p.evaluate(() => window.out); mkdirSync(new URL('../art/', import.meta.url), { recursive: true }); let n = 0;
for (const [k, v] of Object.entries(out)) { const b = Buffer.from(v.split(',')[1], 'base64'); n += b.length; writeFileSync(new URL(`../art/${k}.webp`, import.meta.url), b); }
console.log(Object.keys(out).length, '장', Math.round(n / 1024), 'KB'); await br.close(); srv.close(); process.exit(0);
