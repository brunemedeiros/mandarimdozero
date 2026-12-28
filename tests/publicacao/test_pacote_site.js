// Pacote publicado em app.profbrune.com.br (decisão da autora, 2026-11-29): o que é só do repositório (anotações das
// sessões, docs com nomes de alunas, testes, scripts, SQL do banco) sai antes da publicação, no passo "Tira do pacote o
// que não é site" de .github/workflows/deploy-pages.yml. Este teste lê ESSE passo (a lista é a do arquivo de verdade),
// monta duas cópias do repositório (completa e podada) e prova:
//   1. a poda tira o que tem que sair (CLAUDE.md, docs/, tests/, .claude/, SQL...) e a trava do passo passa;
//   2. a poda vem depois de todo passo que usa uma pasta que ela apaga (ex.: scripts/csp-atualizar.js);
//   3. nenhuma referência local nova quebrada (src/href/url()/import em html, css e js) em relação à cópia completa;
//   4. no navegador, 15 páginas (raiz, fr, zh, Ajuda, privacidade, contrato, testes de nivelamento...) carregam os
//      mesmos arquivos nas duas cópias, sem nenhum 404 novo.
// Rodar: node tests/publicacao/test_pacote_site.js
const { chromium } = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execSync } = require('child_process');
const ROOT = process.env.REPO_ROOT || path.resolve(__dirname, '..', '..');
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x).slice(0, 800) : ''); } };

// ---------- o passo da poda, lido do workflow ----------
const wf = fs.readFileSync(path.join(ROOT, '.github/workflows/deploy-pages.yml'), 'utf8');
const steps = wf.split(/\n(?=\s+- name: )/);
const idx = steps.findIndex(s => /- name: Tira do pacote o que não é site/.test(s));
check('o workflow tem o passo "Tira do pacote o que não é site"', idx >= 0);
const passo = steps[idx] || '';
const runScript = (passo.split(/run: \|\n/)[1] || '').split('\n').map(l => l.replace(/^ {10}/, '')).join('\n');
const rmLine = (runScript.match(/^rm -rf (.+)$/m) || [])[1] || '';
const apagados = rmLine.split(/\s+/).filter(Boolean);
check('o passo apaga uma lista de pastas/arquivos', apagados.length >= 10, apagados);
const antes = steps.slice(0, idx).join('\n'), depois = steps.slice(idx + 1).join('\n');
const usaApagado = (txt) => apagados.filter(a => new RegExp(`(^|[\\s'"/])${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(/|\\s|$)`, 'm').test(txt.split('\n').filter(l => !/^\s*#/.test(l)).join('\n')));
check('nenhum passo DEPOIS da poda usa o que ela apagou', usaApagado(depois).length === 0, usaApagado(depois));
check('o passo do CSP (usa scripts/) vem ANTES da poda', /scripts\/csp-atualizar\.js/.test(antes));

// ---------- cópias completa e podada (arquivos versionados da árvore atual) ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pacote-site-'));
const completo = path.join(tmp, 'completo'), podado = path.join(tmp, 'podado');
for (const d of [completo, podado]){
  fs.mkdirSync(d);
  execSync(`git -C "${ROOT}" ls-files -z | (cd "${ROOT}" && tar --null -T - -cf -) | tar -xf - -C "${d}"`, { shell: '/bin/bash', maxBuffer: 1 << 26 });
}
let travaOk = true, saida = '';
try { saida = execSync(runScript, { cwd: podado, shell: '/bin/bash' }).toString(); } catch (e) { travaOk = false; saida = String(e.stdout || '') + String(e.stderr || ''); }
check('a trava do passo passa (as peças essenciais do site continuam no pacote)', travaOk, saida);
for (const p of ['CLAUDE.md', 'docs', 'tests', '.claude', 'scripts', 'supabase', 'shared/supabase_migrations', 'fr/scripts'])
  check(`"${p}" não vai para o site`, !fs.existsSync(path.join(podado, p)));
for (const p of ['index.html', 'robots.txt', 'sitemap.xml', 'favicon.ico', 'shared/brand/og', 'fr/index.html', 'zh/index.html', 'shared/pwa.js', 'courses', 'languages/registry.js', 'ajuda/index.html', 'CNAME', 'icons', 'sobre.html'])
  check(`"${p}" continua no site`, fs.existsSync(path.join(podado, p)));

// ---------- referências locais quebradas: só conta as que a poda criou ----------
function refsQuebradas(base){
  const out = new Set();
  const re = /(?:src|href)\s*=\s*["']([^"'#?]+)|url\(\s*["']?([^"')#?]+)|(?:importScripts|import)\s*\(?\s*["']([^"']+\.m?js)/g;
  (function andar(d){
    for (const nome of fs.readdirSync(d)){
      const p = path.join(d, nome), st = fs.statSync(p);
      if (st.isDirectory()){ if (nome !== '.git') andar(p); continue; }
      if (!/\.(html|css|js)$/.test(nome)) continue;
      const rel = path.relative(base, p);
      if (/^(docs|tests|scripts|supabase|infra|\.claude|\.agents|\.github)\//.test(rel) || /\/scripts\/|supabase_migrations\//.test(rel)) continue; // não é site
      const t = fs.readFileSync(p, 'utf8'); let m;
      while ((m = re.exec(t))){
        const u = m[1] || m[2] || m[3];
        if (!u || !u.trim() || /^(https?:|data:|mailto:|tel:|javascript:|\/\/|\$|\{|blob:)/.test(u) || u.includes('${') || u.includes('+')) continue;
        let alvo = u.startsWith('/') ? path.join(base, u) : path.join(path.dirname(p), u);
        if (fs.existsSync(alvo) && fs.statSync(alvo).isDirectory()) alvo = path.join(alvo, 'index.html');
        if (!fs.existsSync(alvo)) out.add(path.relative(base, alvo) + ' <- ' + rel);
      }
    }
  })(base);
  return out;
}
const r1 = refsQuebradas(completo), r2 = refsQuebradas(podado);
const novas = [...r2].filter(x => !r1.has(x));
console.log(`  referências locais quebradas: ${r1.size} já existiam na cópia completa, ${novas.length} novas na podada`);
check('nenhuma referência local nova quebrada pela poda', novas.length === 0, novas);

// ---------- navegador: mesmas páginas, mesmos arquivos, nenhum 404 novo ----------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.jpg': 'image/jpeg' };
const PAGINAS = ['/', '/fr/', '/zh/', '/ajuda/', '/sobre.html', '/privacidade-cookies.html', '/privacidade-google-agenda.html', '/privacidade-login.html', '/privacidade-notion.html', '/contrato/', '/sair-cartoes/', '/teste-de-nivelamento-fr/', '/teste-de-nivelamento-pt/', '/shared/offline.html', '/shared/painel/guia-de-estilo.html'];
async function navegar(browser, base){
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(base, p);
    if (!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await ctx.addInitScript(() => { try { sessionStorage.setItem('guest_mode', '1'); } catch (e) {} });
  const out = {};
  for (const p of PAGINAS){
    const page = await ctx.newPage(); const f404 = new Set(); let total = 0;
    page.on('response', r => { if (r.url().startsWith(url)){ total++; if (r.status() === 404) f404.add(r.url().slice(url.length)); } });
    await page.goto(url + p, { waitUntil: 'load', timeout: 45000 }).catch(e => f404.add('ERRO ' + e.message.slice(0, 80)));
    if (p === '/fr/' || p === '/zh/') await page.waitForFunction(() => typeof LANG_HOOKS === 'object', null, { timeout: 30000 }).catch(() => f404.add('app não iniciou'));
    await page.waitForTimeout(p === '/fr/' || p === '/zh/' ? 2500 : 800);
    out[p] = { total, f404: [...f404] }; await page.close();
  }
  await ctx.close(); server.close();
  return out;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const a = await navegar(browser, completo), b = await navegar(browser, podado);
    for (const p of PAGINAS){
      const novos = b[p].f404.filter(x => !a[p].f404.includes(x));
      check(`${p}: carrega sem 404 novo (${b[p].total} arquivos; completo: ${a[p].total})`, novos.length === 0 && b[p].total === a[p].total && b[p].total > 0, { novos, a: a[p], b: b[p] });
    }
    const antigos = PAGINAS.filter(p => a[p].f404.length).map(p => `${p}: ${a[p].f404.join(', ')}`);
    if (antigos.length) console.log('  404 que já existiam antes da poda (não são deste teste):', antigos.join(' | '));
  } finally { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(`Pacote do site (publicação): ${passed} passaram, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
