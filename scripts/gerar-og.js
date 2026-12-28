#!/usr/bin/env node
// Gera as imagens de prévia de link (Open Graph, 1200x630) em shared/brand/og/og-<pagina>.jpg a partir de
// scripts/og/molde.html (Etapa G do plano de SEO, docs/seo/plano-app.md). Rodar de novo só quando mudar um texto,
// a foto ou o logo: node scripts/gerar-og.js   (precisa do Playwright, já instalado no ambiente do Claude).
// Depois de publicar, renovar a prévia no WhatsApp pelo depurador de compartilhamento do Facebook.
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const raiz = path.resolve(__dirname, '..');
  const molde = 'file://' + path.join(raiz, 'scripts/og/molde.html');
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await pagina.goto(molde + '?k=inicio');
  const nomes = await pagina.evaluate(() => window.PAGINAS_OG);
  for (const k of nomes) {
    await pagina.goto(molde + '?k=' + encodeURIComponent(k));
    await pagina.evaluate(() => document.fonts.ready);
    await pagina.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
    const destino = path.join(raiz, 'shared/brand/og', 'og-' + k + '.jpg');
    await pagina.screenshot({ path: destino, type: 'jpeg', quality: 86 });
    console.log('ok', path.relative(raiz, destino));
  }
  await navegador.close();
})().catch((e) => { console.error(e); process.exit(1); });
