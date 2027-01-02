#!/usr/bin/env node
/**
 * 스토어 그래픽 이미지(1024x500)와 앱 시작 화면 그림
 *   node tools/make-store-assets.mjs
 * art/cut/ 은 art/source 그림에서 흰 배경을 지운 것. 앱 아이콘은 tools/make-icon.mjs, 스크린샷은 tools/store-shots.mjs
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
const { chromium } = createRequire(import.meta.url)('playwright');
const b64 = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`;
const cut = (n) => b64(`art/cut/${n}.png`, 'image/png');
const head = `<style>@font-face{font-family:G;src:url(${b64('public/fonts/Pretendard-ExtraBold.woff2', 'font/woff2')})}*{margin:0}body{overflow:hidden;position:relative;font-family:G}
h1{position:absolute;width:100%;text-align:center;line-height:1;color:#fff;letter-spacing:2px;-webkit-text-stroke:14px #1c0f45;paint-order:stroke fill;text-shadow:0 0 34px #a46bff}h1 b{color:#ffd75e}`;

const hero = (n, css) => `<img src="${cut(n)}" style="${css}">`;
const feature = `${head}
body{width:1024px;height:500px;background:url(${cut('feature_bg')})}
.v{position:absolute;inset:0;background:radial-gradient(ellipse 60% 70% at 50% 75%,rgba(150,110,255,.35),transparent 70%),linear-gradient(#0d0826cc,#0d082633 45%,#0d082699)}
img{position:absolute;filter:drop-shadow(0 6px 6px #0009)}h1{top:26px;font-size:88px}</style><div class=v></div>
${hero('archer_atk3', 'height:236px;left:52px;top:226px')}${hero('mage_atk', 'height:220px;right:26px;top:242px')}
${hero('knight_win', 'height:300px;left:192px;top:186px')}${hero('dragon_win', 'height:300px;right:196px;top:176px')}
${hero('riftchild_win', 'height:352px;left:404px;top:142px')}<h1>RIFT <b>STACK</b></h1>`;

// 시작 화면: 배경색(values/colors.xml 의 splash_bg)은 안드로이드가 칠하고, 이 그림은 가운데에 원래 크기로 놓인다 (늘어나지 않게)
const face = await sharp('art/source/splash_riftchild.jpg').extract({ left: 60, top: 300, width: 1050, height: 1050 }).resize(900).png().toBuffer();
const splash = `${head}
body{width:960px;height:1140px}
.f{position:absolute;left:30px;top:0;width:900px;height:900px;background:url(data:image/png;base64,${face.toString('base64')});-webkit-mask-image:radial-gradient(circle,#000 58%,transparent 70%)}
h1{top:960px;font-size:110px}</style><div class=f></div><h1>RIFT <b>STACK</b></h1>`;

const br = await chromium.launch();
for (const [html, w, h, out] of [[feature, 1024, 500, 'store/feature-1024x500.png'], [splash, 960, 1140, 'android/app/src/main/res/drawable-xxhdpi/splash_art.webp']]) {
  const p = await br.newPage({ viewport: { width: w, height: h } });
  await p.setContent(html);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const png = await p.screenshot({ omitBackground: true });
  await (out.endsWith('.webp') ? sharp(png).webp({ quality: 90 }) : sharp(png).removeAlpha().png({ compressionLevel: 9 })).toFile(out);
  console.log('완료:', out);
}
await br.close();
