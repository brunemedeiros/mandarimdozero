const { chromium } = require(require.resolve('playwright', { paths: ['/opt/node22/lib/node_modules'] }));
const H = require('../paridade-sites/quase-iguais-harness.js');
// Configurações > Exportar no site em inglês (2026-11-29): o seletor de unidades era montado no boot, antes de o catálogo
// shared/i18n/en.js e o content.en.js chegarem, e ficava em português ("Unidade", "Todas as unidades", nomes das unidades),
// conforme a corrida. Agora ele se remonta quando o idioma chega (repaintExportForUiLanguage, shared/anki-export.js).
// Testa fr e zh, com o inglês chegando na hora e 1,5 s atrasado (internet lenta). O painel está arquivado (escondido) desde
// 2026-10-23, mas o código segue vivo e testável: docs/historico/23-configuracoes-exportar-arquivado.md.
// Rodar: node tests/configuracoes/test_exportar_idioma_playwright.js
let ok = 0, bad = 0;
const check = (n, c, x) => { if (c) ok++; else { bad++; console.log('  FALHOU:', n, x === undefined ? '' : JSON.stringify(x)); } };
// Paridade (P-100 da revisão diária, 2026-12-10): todo site que tem a exportação (ANKI_EXPORT_CONFIG no app.js) remonta o
// seletor quando o idioma chega, no onApplied do CONTENT_I18N. Os sites são descobertos sozinhos (o pt e os próximos entram).
{
  const fs = require('fs'), path = require('path');
  const ROOT = path.resolve(__dirname, '..', '..');
  const sites = fs.readdirSync(ROOT).filter(d => fs.existsSync(path.join(ROOT, d, 'index.html')) && fs.existsSync(path.join(ROOT, d, 'app.js')));
  check('achou pelo menos fr, zh e pt', ['fr', 'zh', 'pt'].every(s => sites.includes(s)), sites);
  for (const site of sites){
    const src = fs.readFileSync(path.join(ROOT, site, 'app.js'), 'utf8');
    if (!/ANKI_EXPORT_CONFIG\s*=/.test(src)) continue;
    const onApplied = (src.match(/onApplied:[^\n]*/) || [''])[0];
    check(`${site}: onApplied remonta o seletor da exportação`, /repaintExportForUiLanguage\(\)/.test(onApplied), onApplied.slice(0, 200));
  }
}

(async () => {
  const browser = await chromium.launch();
  // O pt não tem trilha (sem cartões no boot): nele vale a checagem do código acima.
  for (const site of ['fr', 'zh']) for (const atraso of [0, 1500]){
    const server = H.serve(require('path').resolve(__dirname, '..', '..')); await new Promise(r => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    const ctx = await browser.newContext({ serviceWorkers: 'block' }); const page = await ctx.newPage();
    await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
    await page.route(/shared\/vendor\/supabase-js|cdn\.jsdelivr/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.supabase={createClient:()=>{const b=new Proxy({},{get(_,p){if(p==="then")return ok=>Promise.resolve({data:[],error:null}).then(ok);return()=>b;}});return{auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({})},from:()=>b,channel:()=>({on(){return this},subscribe(){return this}}),storage:{from:()=>({})},functions:{invoke:async()=>({data:null,error:null})},rpc:async()=>({data:null,error:null})};}};' }));
    if (atraso) await page.route(/i18n\/en\.js|content\.en\.js/, async r => { await new Promise(x => setTimeout(x, atraso)); r.continue(); });
    await page.addInitScript(() => { sessionStorage.setItem('guest_mode', '1'); localStorage.setItem('ui-language', 'en'); });
    await page.goto(`http://127.0.0.1:${port}/${site}/index.html`);
    await page.waitForFunction(() => typeof STATE !== 'undefined' && STATE.cards && STATE.cards.length > 0, null, { timeout: 20000 });
    await page.waitForTimeout(atraso + 1500);
    const r = await page.evaluate(() => { const w = document.getElementById('export-deck-select'); return w ? w.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) : null; });
    const nome = `${site}, inglês chegando ${atraso ? 'com 1,5 s de atraso' : 'na hora'}`;
    const t0 = await page.evaluate(() => UNITS[0].title);
    check(`${nome}: rótulo e "todas" em inglês`, /^Unit All units/.test(r || ''), r);
    check(`${nome}: nenhum texto do seletor em português`, !/Unidade|Todas as unidades/.test(r || ''), r);
    check(`${nome}: nomes das unidades iguais aos da trilha (${t0})`, (r || '').includes(t0), r);
    await ctx.close(); server.close();
  }
  await browser.close();
  console.log(`Exportar no idioma do site (navegador: fr e zh; código: todos os sites): ${ok}/${ok + bad} verificações${bad ? ' — FALHOU' : ' — OK'}`);
  process.exit(bad ? 1 : 0);
})();
