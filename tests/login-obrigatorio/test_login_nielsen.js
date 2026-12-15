// Login, avaliação de Nielsen (2026-12-10): "Entrando..." com o botão travado enquanto o servidor confere a senha,
// olho para mostrar/esconder a senha (login, cadastro e senha nova) e, no erro de senha, uma saída
// (criar senha nova ou entrar pelo Google). "Mínimo de 8 caracteres." numa linha embaixo do campo (cadastro e senha nova). Roda em pt-BR e en, claro e escuro, iPhone SE, iPhone 16 Pro Max e computador.
// Rodar: node tests/login-obrigatorio/test_login_nielsen.js   (SHOTS=/pasta grava as telas da prévia)
const pw = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '/opt/node22/lib/node_modules'] }));
const { chromium, devices } = pw;
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.SHOTS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let passed = 0, failed = 0;
const check = (n, c, x) => { if (c) passed++; else { failed++; console.log('  FALHOU:', n, x !== undefined ? JSON.stringify(x) : ''); } };

// signInWithPassword só responde quando o teste manda (window.__soltar()): dá para ver o "Entrando..." no meio.
const STUB = `window.supabase = { createClient: () => {
  window.__calls = [];
  const q = () => { const b = new Proxy({}, { get(_, p){ if (p === 'then') return (ok) => ok({ data: null, error: null }); return () => b; } }); return b; };
  return {
    from: q, rpc: async () => ({ data: null, error: null }),
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }),
      signInWithPassword: (a) => { window.__calls.push(['signIn', a]);
        if (window.__falhaRede) return Promise.reject(new TypeError('Failed to fetch'));
        return new Promise(ok => { window.__soltar = () => ok({ data: {}, error: { message: 'Invalid login credentials' } }); }); },
      signInWithOAuth: async (a) => { window.__calls.push(['oauth', a]); return { error: null }; },
      resetPasswordForEmail: async () => ({ error: null }), resend: async () => ({ error: null }),
      signUp: async () => ({ data: {}, error: null }), updateUser: async () => ({ data: {}, error: null }), verifyOtp: async () => ({ data: {}, error: null }),
    },
  };
} };`;

const TXT = {
  'pt-BR': { net: 'Não deu para conectar. Confira sua internet e tente de novo.', busy: 'Entrando...', submit: 'Entrar', help: 'Esqueceu a senha ou criou a conta com o Google?', reset: 'Criar uma senha nova', google: 'Entrar com o Google', show: 'Mostrar senha', hide: 'Esconder senha', min: 'Mínimo de 8 caracteres.', phSignup: 'Crie uma senha', phNew: 'Senha nova' },
  'en': { net: 'Couldn\'t connect. Check your internet and try again.', busy: 'Logging in...', submit: 'Log in', help: 'Forgot your password or signed up with Google?', reset: 'Create a new password', google: 'Log in with Google', show: 'Show password', hide: 'Hide password', min: 'At least 8 characters.', phSignup: 'Create a password', phNew: 'New password' },
};
const DEVICES = [['iphone-se', devices['iPhone SE']], ['iphone-16-pro-max', devices['iPhone 16 Pro Max']], ['desktop', { viewport: { width: 1280, height: 860 }, deviceScaleFactor: SHOTS ? 2 : 1 }]];

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  for (const [devName, dev] of DEVICES){
    for (const lang of ['pt-BR', 'en']){
      for (const theme of ['light', 'dark']){
        // tema escuro: só no computador (os celulares já cobrem o tamanho)
        if (theme === 'dark' && devName !== 'desktop') continue;
        const T = TXT[lang];
        const ctx = await browser.newContext(Object.assign({}, dev, { serviceWorkers: 'block', colorScheme: theme, locale: lang }));
        const page = await ctx.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());
        await page.route(/\/shared\/vendor\/supabase-js/, r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
        await page.addInitScript((l) => { try { localStorage.setItem('ui-language', l); localStorage.setItem('pb-consent', JSON.stringify({ v: 1, analytics: false, at: Date.now() })); } catch (e) {} }, lang);
        await page.goto(`http://127.0.0.1:${port}/index.html`);
        await page.waitForSelector('#gate-login', { state: 'visible' });
        const L = (n, c, x) => check(`${devName} ${lang} ${theme}: ${n}`, c, x);
        const mobile = devName !== 'desktop';
        const shot = async (nome) => { if (!SHOTS) return; const card = await page.$('#gate-login .gate-card'); await card.screenshot({ path: `${SHOTS}/${nome}-${devName}-${lang}-${theme}.png` }); };

        // 1) Olho da senha
        const olho = '#gate-login [data-senha-olho="gate-password"]';
        L('olho existe com o rótulo "mostrar"', await page.getAttribute(olho, 'aria-label') === T.show);
        L('olho tem desenho', await page.evaluate((s) => !!document.querySelector(s + ' svg'), olho));
        const box = await page.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); const i = document.getElementById('gate-password').getBoundingClientRect();
          return { w: b.width, h: b.height, dentro: b.left >= i.left && b.right <= i.right + 0.5 && b.top >= i.top && b.bottom <= i.bottom + 0.5 }; }, olho);
        L('olho cabe dentro do campo', box.dentro, box);
        if (mobile) L('olho com 44px no celular', box.w >= 44 && box.h >= 44, box);
        await page.fill('#gate-email', 'aluna@x.com');
        await page.fill('#gate-password', 'segredo123');
        await page.focus('#gate-password');
        await page.click(olho);
        L('olho mostra a senha', await page.getAttribute('#gate-password', 'type') === 'text');
        L('rótulo vira "esconder" e aria-pressed=true', await page.getAttribute(olho, 'aria-label') === T.hide && await page.getAttribute(olho, 'aria-pressed') === 'true');
        L('cursor continua no campo da senha', await page.evaluate(() => document.activeElement && document.activeElement.id === 'gate-password'));
        L('senha digitada continua igual', await page.inputValue('#gate-password') === 'segredo123');
        await shot('1-olho-senha-visivel');
        await page.click(olho);
        L('olho esconde de novo', await page.getAttribute('#gate-password', 'type') === 'password' && await page.getAttribute(olho, 'aria-pressed') === 'false');
        // teclado: Tab chega no olho e Enter/Espaço alternam
        await page.focus(olho); await page.keyboard.press('Space');
        L('olho funciona pelo teclado', await page.getAttribute('#gate-password', 'type') === 'text');
        // trocar de tela esconde a senha
        await page.click('#gate-forgot-btn'); await page.waitForSelector('#gate-forgot', { state: 'visible' });
        await page.click('#gate-forgot-cancel'); await page.waitForSelector('#gate-login', { state: 'visible' });
        L('voltar ao login deixa a senha escondida', await page.getAttribute('#gate-password', 'type') === 'password');

        // 2) "Entrando..." enquanto confere
        await page.click('#gate-submit-btn');
        await page.waitForFunction(() => window.__soltar);
        L('botão diz "Entrando..."', (await page.textContent('#gate-submit-btn')).trim() === T.busy);
        L('botão travado e aria-busy', await page.evaluate(() => { const b = document.getElementById('gate-submit-btn'); return b.disabled && b.getAttribute('aria-busy') === 'true'; }));
        L('botão ocupado fica na cor da marca (não cinza)', await page.evaluate(() => { const b = document.getElementById('gate-submit-btn'); const c = getComputedStyle(b).backgroundColor;
          const d = document.createElement('div'); d.style.background = 'var(--brand-fill)'; document.body.appendChild(d); const m = getComputedStyle(d).backgroundColor; d.remove(); return c === m; }));
        await shot('2-entrando');
        await page.evaluate(() => document.getElementById('gate-email-form').requestSubmit());
        L('2º toque não manda de novo', await page.evaluate(() => window.__calls.filter(c => c[0] === 'signIn').length === 1));

        // 3) erro com saída
        await page.evaluate(() => window.__soltar());
        await page.waitForFunction(() => document.getElementById('gate-login-note').classList.contains('err'));
        L('botão volta a "Entrar" e destravado', await page.evaluate((s) => { const b = document.getElementById('gate-submit-btn'); return !b.disabled && b.textContent.trim() === s && !b.hasAttribute('aria-busy'); }, T.submit));
        L('ajuda aparece com o texto certo', await page.evaluate((t) => { const h = document.getElementById('gate-login-help'); return !h.hidden && h.innerText.includes(t.help) && h.innerText.includes(t.reset) && h.innerText.includes(t.google); }, T));
        if (mobile){
          const alt = await page.evaluate(() => [...document.querySelectorAll('#gate-login-help .gate-link-btn')].map(b => b.offsetHeight));
          L('botões da ajuda com 44px no celular', alt.every(h => h >= 44), alt);
        }
        L('sem rolagem para o lado', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
        await shot('3-erro-com-saida');
        await page.click('#gate-login-help-reset');
        await page.waitForSelector('#gate-forgot', { state: 'visible' });
        L('"Criar uma senha nova" abre o Esqueci a senha com o e-mail preenchido', await page.inputValue('#gate-forgot-email') === 'aluna@x.com');
        await page.click('#gate-forgot-cancel'); await page.waitForSelector('#gate-login', { state: 'visible' });
        // P-154: na volta do Esqueci a senha, o aviso de senha errada e o bloco de saída não ficam lá parados
        L('volta do Esqueci a senha: sem a ajuda e sem o aviso velho', await page.evaluate(() => document.getElementById('gate-login-help').hidden
          && document.getElementById('gate-login-note').textContent === '' && document.getElementById('gate-password').getAttribute('aria-invalid') !== 'true'));
        // erra de novo para testar o botão do Google
        await page.click('#gate-submit-btn'); await page.waitForFunction(() => window.__calls.filter(c => c[0] === 'signIn').length === 2);
        await page.evaluate(() => window.__soltar());
        await page.waitForFunction(() => !document.getElementById('gate-login-help').hidden);
        await page.click('#gate-login-help-google');
        await page.waitForFunction(() => window.__calls.some(c => c[0] === 'oauth'));
        L('"Entrar com o Google" chama o Google', await page.evaluate(() => window.__calls.some(c => c[0] === 'oauth' && c[1].provider === 'google')));
        // nova tentativa esconde a ajuda até o próximo erro
        await page.click('#gate-submit-btn'); await page.waitForFunction(() => window.__calls.filter(c => c[0] === 'signIn').length === 3);
        L('nova tentativa esconde a ajuda', await page.evaluate(() => document.getElementById('gate-login-help').hidden));
        await page.evaluate(() => window.__soltar());
        await page.waitForFunction(() => !document.getElementById('gate-login-help').hidden);
        // P-154: sem internet, o login avisa a conexão (e não "senha errada"), sem ajuda e com o botão de volta ao normal
        await page.evaluate(() => { window.__falhaRede = true; });
        await page.click('#gate-submit-btn');
        await page.waitForFunction(() => !document.getElementById('gate-submit-btn').disabled && /err/.test(document.getElementById('gate-login-note').className));
        L('sem internet: aviso de conexão, sem ajuda de senha', await page.evaluate((net) => document.getElementById('gate-login-note').textContent === net
          && document.getElementById('gate-login-help').hidden, T.net), await page.evaluate(() => document.getElementById('gate-login-note').textContent));
        await page.evaluate(() => { window.__falhaRede = false; });

        // olho também no cadastro e na senha nova
        L('olho no cadastro e nas 2 senhas novas', await page.evaluate(() => ['signup-password', 'gate-new-password-input', 'gate-new-password-confirm'].every(id => !!document.querySelector(`[data-senha-olho="${id}"] svg`))));

        // "Mínimo de 8 caracteres." numa linha embaixo do campo (2026-12-10): a dica de dentro ficou curta e não corta
        for (const [tela, id, dica, ph] of [['gate-signup-data', 'signup-password', 'signup-password-dica', T.phSignup], ['gate-new-password', 'gate-new-password-input', 'gate-new-password-dica', T.phNew]]){
          await page.evaluate((x) => showOnly(x), tela);
          const r = await page.evaluate(([id, dica]) => { const i = document.getElementById(id), d = document.getElementById(dica);
            const ib = i.getBoundingClientRect(), db = d.getBoundingClientRect();
            return { ph: i.placeholder, txt: d.textContent.trim(), desc: i.getAttribute('aria-describedby'), embaixo: db.top >= ib.bottom - 1 && db.height > 0,
              cabe: (() => { const c = document.createElement('canvas').getContext('2d'); const st = getComputedStyle(i); c.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
                // largura de borda a borda menos bordas e recuos (o clientWidth de um <input> no Chrome já desconta o recuo)
                return c.measureText(i.placeholder).width <= i.offsetWidth - parseFloat(st.borderLeftWidth) - parseFloat(st.borderRightWidth) - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight) + 1; })() }; }, [id, dica]);
          L(`${tela}: dica de dentro curta`, r.ph === ph, r.ph);
          L(`${tela}: linha "mínimo 8" embaixo do campo`, r.txt === T.min && r.embaixo, r);
          L(`${tela}: leitor de tela lê a linha junto com o campo`, r.desc === dica, r.desc);
          L(`${tela}: dica de dentro cabe inteira`, r.cabe);
          if (SHOTS){ const card = await page.$(`#${tela} .gate-card`); await card.screenshot({ path: `${SHOTS}/4-${tela}-${devName}-${lang}-${theme}.png` }); }
        }
        // erro no campo soma o aviso à dica, e a dica fica quando a pessoa digita de novo
        await page.evaluate(() => { showOnly('gate-signup-data'); gateMarkFieldError(document.getElementById('signup-password'), 'signup-note'); });
        L('erro soma o aviso à dica', await page.getAttribute('#signup-password', 'aria-describedby') === 'signup-note signup-password-dica');
        await page.type('#signup-password', 'x');
        L('ao digitar, a dica continua ligada ao campo', await page.getAttribute('#signup-password', 'aria-describedby') === 'signup-password-dica');
        L('sem erro na página', errors.length === 0, errors);
        await ctx.close();
      }
    }
  }
  await browser.close(); server.close();
  console.log(`login (Nielsen): ${passed}/${passed + failed} checks`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
