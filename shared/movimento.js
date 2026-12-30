/* Movimento com JavaScript (pedido da autora, 2026-12-12; vale para fr, zh, pt e o Painel).
   Código original do projeto. As ideias vieram de efeitos vistos no React Bits ("Star Border", "Animated List", "Count Up"),
   mas nada do código de lá entrou aqui (licença deles não permite redistribuir num repositório público).
   O desenho (tempos, curvas, keyframes) fica em shared/movimento.css. Registro: docs/historico/38-animacoes.md.
   Quem pediu menos movimento no aparelho: nada daqui anima (cada função confere movCalmo()). */

function movCalmo(){
  try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}
function movHojeLocal(){
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/* ---------- 1. Luz que dá uma volta na borda do botão ----------
   Uma volta só, e uma vez por dia neste aparelho (chave no localStorage). Só começa quando o botão aparece na tela,
   para a volta do dia não se perder com o botão escondido. Uso: movLuzDoDia(botao, 'professora', 'estudo'): a chave do dia é a mesma para os botões da mesma
   chamada (a faixa da professora existe no Estudo e na Revisão; a volta é uma por dia somando as duas); o lugar separa os vigias. */
const MOV_LUZ_MS = 1300; // a luz dura a CENA (1,2 s, movimento.css); a marca sai um pouco depois
const MOV_LUZ_OBS = {};
function movLuzDoDia(btn, chave, lugar){
  if (!btn || movCalmo()) return;
  const k = 'mov-luz-' + (chave || 'botao');
  const jaHoje = () => { try { return localStorage.getItem(k) === movHojeLocal(); } catch (e) { return false; } };
  if (jaHoje()) return;
  const acende = () => {
    if (jaHoje() || !btn.isConnected) return;
    try { localStorage.setItem(k, movHojeLocal()); } catch (e) {}
    btn.classList.add('mov-luz');
    setTimeout(() => btn.classList.remove('mov-luz'), MOV_LUZ_MS);
  };
  if (typeof IntersectionObserver !== 'function'){ setTimeout(acende, 0); return; }
  // A faixa é desenhada de novo a cada visita à aba: só o botão mais novo de cada lugar fica sendo observado.
  const vigia = k + ':' + (lugar || '');
  if (MOV_LUZ_OBS[vigia]) MOV_LUZ_OBS[vigia].disconnect();
  const io = MOV_LUZ_OBS[vigia] = new IntersectionObserver((es) => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect(); acende();
  }, { threshold: 0.6 });
  io.observe(btn);
}

/* ---------- 2. A página entra em cascata ----------
   Na 1ª abertura de cada página por visita, os blocos sobem um depois do outro (45 ms entre eles). Nas trocas de aba
   seguintes fica só o esmaecer curto de sempre (.view.active em movimento.css; decisão da autora de 2026-11-25).
   Desce pelos invólucros de um filho só até achar o nível com os blocos de verdade. Bloco que já tem animação própria
   (cartão novo, unidade recém-liberada...) fica de fora, para não trocar a animação dele. */
const MOV_CASCATA_VISTAS = new Set();
const MOV_CASCATA_MAX = 10;
function movVisiveis(el){ return [...el.children].filter(c => c.getClientRects().length > 0); }
function movCascata(raiz){
  if (!raiz || movCalmo()) return true;
  let nivel = raiz;
  for (let i = 0; i < 5; i++){
    const vis = movVisiveis(nivel);
    if (vis.length === 1) nivel = vis[0]; else break;
  }
  const blocos = movVisiveis(nivel).slice(0, MOV_CASCATA_MAX).filter(c => {
    try { return getComputedStyle(c).animationName === 'none'; } catch (e) { return false; }
  });
  if (blocos.length < 2) return false;
  blocos.forEach((c, i) => { c.style.setProperty('--mov-i', i); c.classList.add('mov-cascata'); });
  setTimeout(() => blocos.forEach(c => { c.classList.remove('mov-cascata'); c.style.removeProperty('--mov-i'); }), 200 + 45 * MOV_CASCATA_MAX + 150);
  return true;
}
/* Cartões de uma lista (Decks da Revisão, itens do Banco): 40 ms entre um e outro, só os 6 primeiros esperam (o resto chega com o 6º),
   240 ms cada, sobem 8 px (Brune, 2026-12-16; desenho em movimento.css, .mov-cartao). Também só na 1ª abertura da lista por visita. */
const MOV_CARTAO_MAX = 40;
function movCascataCartoes(raiz){
  if (!raiz || movCalmo()) return true;
  return movCascataItens(movVisiveis(raiz));
}
// A mesma cascata para uma lista já escolhida (ex.: grupos e avisos do sino, que ficam em mais de uma <ul>).
function movCascataItens(lista){
  if (movCalmo()) return true;
  const itens = [...lista].slice(0, MOV_CARTAO_MAX).filter(c => {
    try { return getComputedStyle(c).animationName === 'none'; } catch (e) { return false; }
  });
  if (itens.length < 2) return false;
  itens.forEach((c, i) => { c.style.setProperty('--mov-i', i); c.classList.add('mov-cartao'); });
  setTimeout(() => itens.forEach(c => { c.classList.remove('mov-cartao'); c.style.removeProperty('--mov-i'); }), 240 + 40 * 5 + 150);
  return true;
}
// Páginas que entram em cascata (as de "chegar e olhar"; telas de exercício e Configurações ficam como estão).
const MOV_CASCATA_ABAS = ['path', 'review', 'progress', 'teacher-panel', 'student-panel', 'leaderboard', 'friends'];
function movCascataAba(aba, raiz){
  if (MOV_CASCATA_ABAS.includes(aba)) movCascataPrimeiraVez('aba:' + aba, raiz);
  // Listas de dentro da página, também só na 1ª abertura: Conquistas (Progresso) e a tabela de Decks (Revisão).
  if (aba === 'progress') movCascataPrimeiraVez('conquistas', document.getElementById('badge-grid'));
  if (aba === 'review') movCascataPrimeiraVez('decks', document.querySelector('#view-review .deck-table tbody'), movCascataCartoes);
  if (aba === 'progress') movContarAba(raiz);
}
// Números do Progresso: contam toda vez que a página abre (a página é desenhada de novo ao abrir).
function movContarAba(raiz){
  if (!raiz || movCalmo() || !(window.CSS && typeof CSS.registerProperty === 'function')) return;
  raiz.querySelectorAll('.stat-card .num').forEach((el, i) => movEmbrulharNumero(el, i));
}
function movCascataPrimeiraVez(chave, raiz, anima = movCascata){
  if (!raiz || MOV_CASCATA_VISTAS.has(chave)) return;
  MOV_CASCATA_VISTAS.add(chave);
  // Um quadro de espera (roda antes de a tela ser pintada: nada aparece e some). Painel que ainda está carregando (só a rodinha): vigia a página por até 1,5 s e anima
  // no instante em que o conteúdo chega (o vigia roda antes de a tela ser pintada, então nada pisca).
  requestAnimationFrame(() => {
    if (anima(raiz) || typeof MutationObserver !== 'function') return;
    const obs = new MutationObserver(() => {
      if (raiz.classList.contains('view') && !raiz.classList.contains('active')){ obs.disconnect(); return; }
      if (anima(raiz)) obs.disconnect();
    });
    obs.observe(raiz, { childList: true, subtree: true });
    setTimeout(() => obs.disconnect(), 1500);
  });
}

/* ---------- 3. Números que contam subindo (telas de fim e placar do Modo aula) ----------
   O número continua no texto da página (leitor de tela, cópia e testes leem o valor final na hora); o que conta subindo
   é só o desenho, por um contador de CSS (.mov-num em movimento.css). Só número inteiro simples ("24", "+35 XP", "92%",
   "8/10"); número com milhar ou decimal fica parado. Navegador sem @property mostra o valor final direto. */
// Telas de fim, placar do Modo aula, janelas ⭐ XP e 🔥 do topo e números da Visão Geral do Admin (autora, 2026-12-12).
// Os números do Progresso contam só ao abrir a página (movContarAba), não a cada vez que ela é desenhada por trás.
const MOV_CONTAR_SEL = '.lesson-complete-stats .lc-stat-value, .rb-class .rb-score, .tpop-big .tpop-num, .tpop-line-value, [data-aov="numeros"] .p-indicador-valor';
function movEmbrulharNumero(el, ordem){
  if (!el || el.dataset.movContado) return;
  el.dataset.movContado = '1';
  if (el.children.length) return; // só texto puro
  // "1.776" e "1,776" (milhar) também contam: o desenho anda pelo JavaScript, com o mesmo separador (movContarMilhar).
  const m = /^(\D*?)(\d{1,3}(?:[.,\u00a0\u202f]\d{3})+(?![.,]?\d)|\d{1,6}(?![.,]\d))(\D.*)?$/s.exec(el.textContent);
  if (!m) return;
  const sep = (/\d([.,\u00a0\u202f])\d{3}/.exec(m[2]) || [])[1] || '';
  const n = Number(sep ? m[2].split(sep).join('') : m[2]);
  if (!n) return;
  el.textContent = '';
  if (m[1]) el.append(m[1]);
  const num = document.createElement('span');
  num.className = 'mov-num';
  num.style.setProperty('--mov-alvo', n);
  num.style.setProperty('--mov-i', ordem || 0);
  const real = document.createElement('span');
  real.className = 'mov-num-real';
  real.textContent = m[2];
  num.append(real);
  el.append(num);
  if (m[3]) el.append(m[3]);
  if (sep) movContarMilhar(num, n, sep, ordem || 0);
}
// Número com milhar: o contador do CSS não sabe pôr o ponto, então o desenho (data-mov-ver) anda por requestAnimationFrame,
// com os mesmos tempos do CSS (900 ms, começa 150 ms + 120 ms por número). O texto de verdade continua o valor final.
function movContarMilhar(num, n, sep, ordem){
  num.classList.add('mov-num-js');
  const fmt = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  const ini = performance.now() + 150 + ordem * 120;
  num.dataset.movVer = '0';
  const passo = (agora) => {
    if (!num.isConnected) return;
    const p = Math.min(1, Math.max(0, (agora - ini) / 900));
    const e = 1 - Math.pow(1 - p, 3);
    num.dataset.movVer = fmt(Math.round(n * e));
    if (p < 1) requestAnimationFrame(passo); // no fim fica o valor com o ponto (o contador do CSS mostraria 1776)
  };
  requestAnimationFrame(passo);
}
function movContarEm(raiz){
  if (!raiz || !raiz.querySelectorAll || movCalmo()) return;
  if (!(window.CSS && typeof CSS.registerProperty === 'function')) return; // sem @property o contador não anda
  const alvos = raiz.matches && raiz.matches(MOV_CONTAR_SEL) ? [raiz] : [...raiz.querySelectorAll(MOV_CONTAR_SEL)];
  alvos.forEach((el, i) => movEmbrulharNumero(el, i));
}
(function movVigiarNumeros(){
  if (typeof MutationObserver !== 'function' || !document.body) return;
  const obs = new MutationObserver((lista) => {
    for (const r of lista) for (const no of r.addedNodes) if (no.nodeType === 1) movContarEm(no);
  });
  obs.observe(document.body, { childList: true, subtree: true });
})();

/* ---------- 4. O cartão sai da pilha deslizando (Revisão, Expressões e Jogos da Conjugação) ----------
   Na hora da nota (ou do Continuar), movPilhaGuardar(cartão) tira uma cópia de desenho do cartão. Quando o próximo cartão é
   desenhado, movPilhaChegar(novo) põe a cópia por cima, no mesmo lugar: ela desliza para a esquerda girando um pouco e
   some, enquanto o novo cresce no lugar (mistura das opções B e C da prévia, escolha da autora em 2026-12-12).
   A cópia não tem id nem recebe toque. Cópia com mais de 1,5 s (a tela seguinte não era outro cartão) é descartada. */
let MOV_PILHA = null;
// Cópia de desenho nunca leva o "name" dos campos: um rádio marcado copiado com o mesmo name desmarcaria o de verdade.
function movCopiaSemNome(c){ [c, ...c.querySelectorAll('[name]')].forEach(n => n.removeAttribute('name')); return c; }
function movCopiaDe(cartao){
  if (!cartao || !cartao.isConnected || movCalmo() || !cartao.getClientRects().length) return null;
  const copia = cartao.cloneNode(true);
  copia.removeAttribute('id');
  copia.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  movCopiaSemNome(copia);
  copia.classList.remove('mov-entrar', 'mov-revelar', 'mov-vira-chega', 'mov-pilha-chega');
  copia.setAttribute('aria-hidden', 'true');
  copia.setAttribute('inert', '');
  return { copia, altura: cartao.offsetHeight, quando: Date.now() };
}
// Põe a cópia (de movCopiaDe) por cima do cartão novo, no mesmo lugar, com a animação de saída; some sozinha.
function movCopiaPorCima(p, novo, classeCopia, classeNovo, ms){
  if (!p || !novo || movCalmo() || Date.now() - p.quando > 1500) return false;
  const pai = novo.parentElement;
  if (!pai || !novo.getClientRects().length) return false;
  // A cópia fica junto do cartão novo (mesmas regras de CSS do lugar) e é posta em cima dele pela diferença das posições
  // na tela (funciona com qualquer pai, posicionado ou não, e com o pai no meio da própria animação de entrada).
  const c = p.copia;
  c.classList.add(classeCopia);
  c.style.top = '0px';
  c.style.left = '0px';
  c.style.width = novo.offsetWidth + 'px';
  c.style.height = p.altura + 'px';
  pai.appendChild(c);
  const rc = c.getBoundingClientRect(), rn = novo.getBoundingClientRect();
  c.style.top = (rn.top - rc.top) + 'px';
  c.style.left = (rn.left - rc.left) + 'px';
  setTimeout(() => c.remove(), ms);
  novo.classList.add(classeNovo);
  setTimeout(() => novo.classList.remove(classeNovo), ms + 300);
  return true;
}
function movPilhaGuardar(cartao){ MOV_PILHA = movCopiaDe(cartao); }
// palco (opcional): bloco em volta que tem animação de entrada própria (ex.: .cg-stage da Conjugação); ela é desligada nesta troca,
// senão a cópia nasceria apagada junto com ele.
function movPilhaChegar(novo, palco){
  const p = MOV_PILHA;
  MOV_PILHA = null;
  const ok = movCopiaPorCima(p, novo, 'mov-pilha-fantasma', 'mov-pilha-chega', 340);
  if (ok && palco) palco.classList.add('mov-pilha-palco');
  return ok;
}

/* ---------- 4b. "Some e sobe": a pergunta seguinte da lição, do Ponto de verificação, do Hanzi e da Revisão rápida ----------
   (autora, 2026-12-29; prévia 2 "animações com o fluxo de verdade": um padrão só para "passar para a próxima pergunta").
   No Continuar, a pergunta respondida (com o painel de acerto/erro) esmaece no lugar e o painel desce um pouco; a pergunta
   nova chega com as partes subindo uma depois da outra. A troca de verdade é na hora (teclado, leitor de tela e testes não
   esperam): só uma cópia de desenho sai. Uso: movSomeGuardar(el, chave) no começo do desenho; movSomeChegar(novo, chave)
   no fim. Só anima quando a chave (a posição na fila) mudou: redesenhar a mesma pergunta fica parado. Quem chama já avançou a
   fila quando desenha, então a chave de ANTES fica gravada no próprio desenho (data-mov-some, posto por movSomeChegar). */
let MOV_SOME = null;
const MOV_SOME_PAINEL = '.correct-feedback, .wrong-feedback, .answer-panel, .feedback-panel, #typed-next-btn, .btn';
function movSomeGuardar(el, chave){
  MOV_SOME = null;
  if (!el || !el.isConnected || movCalmo() || !el.getClientRects().length || typeof Element.prototype.animate !== 'function') return;
  el.querySelectorAll('input, textarea').forEach(i => { i.setAttribute('value', i.value); });
  const c = el.cloneNode(true);
  // Sem id (nenhuma busca acha a cópia), menos os de dentro de um desenho SVG (máscaras do Hanzi): sem eles o traço some.
  const svgs = new Set([...c.querySelectorAll('svg *')]);
  [c, ...c.querySelectorAll('[id]')].forEach(n => { if (!svgs.has(n)) n.removeAttribute('id'); });
  movCopiaSemNome(c);
  c.classList.add('mov-some-copia');
  c.setAttribute('aria-hidden', 'true'); c.setAttribute('inert', '');
  MOV_SOME = { c, w: el.offsetWidth, h: el.offsetHeight, chave: el.dataset.movSome != null ? el.dataset.movSome : String(chave), quando: Date.now() };
}
// filhos (opcional): quais partes do novo sobem (padrão: todas as que estão à vista).
function movSomeChegar(novo, chave, filhos){
  const p = MOV_SOME;
  MOV_SOME = null;
  if (novo) novo.dataset.movSome = String(chave); // a chave deste desenho, para a próxima troca saber se a pergunta mudou
  if (!p || !novo || !novo.isConnected || movCalmo() || p.chave === String(chave) || Date.now() - p.quando > 1500) return false;
  const pai = novo.parentElement;
  if (!pai || !novo.getClientRects().length) return false;
  const sai = movMs('--mov-some-sai', 160), sobe = movMs('--mov-sobe', 280), espera = movMs('--mov-sobe-espera', 120), passo = movMs('--mov-sobe-passo', 60);
  const cs = getComputedStyle(document.documentElement);
  const curvaSai = cs.getPropertyValue('--mov-some-curva').trim() || 'cubic-bezier(.4, 0, 1, 1)';
  const curvaSobe = cs.getPropertyValue('--mov-ease-out').trim() || 'ease-out';
  const desce = cs.getPropertyValue('--mov-some-desce').trim() || '36px', de = cs.getPropertyValue('--mov-sobe-de').trim() || '14px';
  const c = p.c;
  Object.assign(c.style, { position: 'absolute', top: '0px', left: '0px', width: p.w + 'px', height: p.h + 'px', margin: '0', zIndex: '5',
    boxSizing: 'border-box', pointerEvents: 'none', overflow: 'hidden' });
  pai.appendChild(c);
  const rc = c.getBoundingClientRect(), rn = novo.getBoundingClientRect();
  c.style.top = (rn.top - rc.top) + 'px'; c.style.left = (rn.left - rc.left) + 'px';
  const a = c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: sai, easing: curvaSai, fill: 'forwards' });
  a.onfinish = () => c.remove();
  setTimeout(() => c.remove(), sai + 300);
  [...c.querySelectorAll(MOV_SOME_PAINEL)].filter(f => !f.parentElement.closest(MOV_SOME_PAINEL)).forEach(f => f.animate([{ transform: 'none' }, { transform: `translateY(${desce})` }], { duration: sai, easing: curvaSai, fill: 'forwards' }));
  novo.classList.add('mov-some-chega');
  const partes = (filhos ? [...novo.querySelectorAll(filhos)] : [...novo.children]).filter(k => k.getClientRects().length && k !== c);
  partes.forEach((k, i) => k.animate([{ opacity: 0, transform: `translateY(${de})` }, { opacity: 1, transform: 'none' }],
    { duration: sobe, delay: espera + Math.min(i, 5) * passo, easing: curvaSobe, fill: 'backwards' }));
  setTimeout(() => novo.classList.remove('mov-some-chega'), espera + 5 * passo + sobe + 100);
  return true;
}

/* ---------- 5. O cartão de virar gira ao mostrar a resposta (Revisão da aluna; opção 1 da prévia) ----------
   O verso é desenhado na hora (teclado, testes e leitor de tela não esperam nada). Só o desenho gira: uma cópia da frente
   dá a meia volta para fora (190 ms) por cima do verso, que espera de lado e chega com a outra meia volta (260 ms).
   Uso: movVirarGuardar(frente) antes de desenhar o verso; movVirarChegar(verso) logo depois. */
let MOV_VIRA = null;
function movVirarGuardar(cartao){ MOV_VIRA = movCopiaDe(cartao); }
function movVirarChegar(novo){
  const p = MOV_VIRA;
  MOV_VIRA = null;
  return movCopiaPorCima(p, novo, 'mov-vira-fantasma', 'mov-vira-chega', 210);
}

/* ---------- 6. Perfil: o passaporte se monta ao abrir (autora, 2026-12-12; prévia "animações do Perfil") ----------
   Na 1ª abertura do Perfil na visita: "Dias seguidos" e "XP acumulado" contam subindo, a barra "Rumo ao próximo nível"
   enche, os carimbos dos idiomas caem no passaporte, as conquistas sobem em cascata com o anel de progresso enchendo.
   Conquista nova (ou nível novo) desde a última vez que a aluna viu o Perfil neste aparelho: cai como carimbo, com
   a etiqueta "Nova!" (escolha da autora: Carimbo, sem a luz). Isso vale a cada abertura, não só na 1ª da visita.
   Na 1ª vez de todas neste aparelho nada conta como novo (quem já tinha conquistas não vê todas carimbando).
   Uso: movPerfilAbrir(wrap) no fim de renderProfileBody (shared/profile.js). */
const MOV_PERFIL_MS = 2600;
function movSelosChave(){
  const site = (location.pathname.split('/').filter(Boolean)[0]) || 'raiz';
  // Só o número da conta (nunca o e-mail, P-164, 2026-12-17); a Política e a página de cookies descrevem esta marca.
  const conta = (typeof CURRENT_USER !== 'undefined' && CURRENT_USER && CURRENT_USER.id) || 'convidado';
  return 'mov-selos-vistos:' + site + ':' + conta;
}
// Até 2026-12-17 a chave podia levar o e-mail no lugar do número da conta: apaga essas marcas antigas deste aparelho.
(function movSelosLimparEmail(){
  try {
    const velhas = [];
    for (let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if (k && k.indexOf('mov-selos-vistos:') === 0 && k.indexOf('@') !== -1) velhas.push(k);
    }
    velhas.forEach(k => localStorage.removeItem(k));
  } catch (e) {}
})();
// Conquistas novas: devolve os selos ganhos que ainda não estavam na lista vista e grava a lista atual.
function movSelosNovos(selos){
  const k = movSelosChave();
  // Nível pelo número do rótulo ("Nível 2 de 5" / "Level 2 of 5"), para trocar o idioma do site não fazer tudo parecer novo.
  const nivel = (s) => s.classList.contains('is-max') ? 'max' : ((((s.querySelector('.selo-nivel') || {}).textContent || '').match(/\d+/) || ['c'])[0]);
  const atual = selos.map(s => s.dataset.trackChip + ':' + nivel(s));
  let vistos = null;
  try { vistos = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
  // Perfil sem nenhuma conquista: não grava. Ele pode ter aberto antes de o progresso carregar; gravar a lista vazia faria
  // todas as conquistas parecerem novas quando o progresso chegasse (P-165, 2026-12-17).
  if (!atual.length) return [];
  try { localStorage.setItem(k, JSON.stringify(atual)); } catch (e) {}
  if (!Array.isArray(vistos)) return [];
  const ja = new Set(vistos);
  return selos.filter((s, i) => !ja.has(atual[i]));
}
function movPerfilAbrir(wrap){
  if (!wrap) return;
  const selos = [...wrap.querySelectorAll('.selos-pagina:not(.is-locked-preview) > .selo')];
  const novos = movSelosNovos(selos);
  if (movCalmo()) return;
  const primeira = !MOV_CASCATA_VISTAS.has('perfil');
  MOV_CASCATA_VISTAS.add('perfil');
  const marcados = [];
  const marca = (el, cls, vars) => {
    el.classList.add(cls);
    Object.entries(vars || {}).forEach(([k, v]) => el.style.setProperty(k, v));
    marcados.push([el, cls, Object.keys(vars || {})]);
  };
  if (primeira){
    // Números: o número fica num texto solto depois do emoji; ganha um embrulho para contar (movEmbrulharNumero).
    if (window.CSS && typeof CSS.registerProperty === 'function'){
      wrap.querySelectorAll('.pp-campo-v').forEach((v, i) => {
        const txt = [...v.childNodes].reverse().find(n => n.nodeType === 3 && n.textContent.trim());
        if (!txt) return;
        const s = document.createElement('span');
        s.className = 'pp-campo-n';
        s.textContent = txt.textContent.trim();
        txt.replaceWith(s);
        movEmbrulharNumero(s, i);
      });
    }
    wrap.querySelectorAll('.pp-rumo .profile-lang-bar > div').forEach(b => marca(b, 'mov-encher'));
    wrap.querySelectorAll('.pp-carimbo').forEach((c, i) => marca(c, 'mov-carimbo-cai', { '--mov-a': i }));
    selos.forEach((s, i) => { if (!novos.includes(s)) marca(s, 'mov-selo-sobe', { '--mov-a': Math.min(i, MOV_CASCATA_MAX) }); });
  }
  novos.forEach((s, n) => {
    marca(s, 'mov-selo-novo', { '--mov-n': n, '--mov-a': 0, '--mov-d': primeira ? '900ms' : '250ms' });
    const tag = document.createElement('span');
    tag.className = 'mov-selo-tag';
    tag.setAttribute('aria-hidden', 'true');
    tag.textContent = typeof t === 'function' ? t('profile.badgeNew') : 'Nova!'; // o guia do Design System não tem catálogo de textos
    s.appendChild(tag);
  });
  // As marcas saem no fim (a etiqueta "Nova!" fica até a próxima vez que o Perfil for desenhado).
  setTimeout(() => marcados.forEach(([el, cls, vars]) => { el.classList.remove(cls); vars.forEach(k => el.style.removeProperty(k)); }),
    MOV_PERFIL_MS + novos.length * 300);
}


/* ---------- 6b. Perfil de uma colega: a mesma montagem do seu Perfil (autora, 2026-12-29, prévia 2A) ----------
   Ao abrir o perfil de outra pessoa (Ranking, Amigos, link): a bandeira de cada idioma carimba, a barra do progresso enche,
   "dias seguidos" e XP contam de 0 até o total e as conquistas sobem uma depois da outra, com o anel enchendo. Mesmas classes
   e tempos do seu Perfil (movPerfilAbrir); acontece a cada abertura, porque cada abertura é uma pessoa. Sem "Nova!" (as
   conquistas são dela). Uso: movPerfilColegaAbrir(bodyEl) no fim de renderPublicProfileInto (shared/public-profile.js). */
function movPerfilColegaAbrir(corpo){
  if (!corpo || movCalmo()) return;
  const marcados = [];
  const marca = (el, cls, vars) => {
    el.classList.add(cls);
    Object.entries(vars || {}).forEach(([k, v]) => el.style.setProperty(k, v));
    marcados.push([el, cls, Object.keys(vars || {})]);
  };
  if (window.CSS && typeof CSS.registerProperty === 'function'){
    // Como no seu Perfil: o número fica num texto solto depois do emoji (que vira desenho); ganha um embrulho para contar.
    corpo.querySelectorAll('.public-profile-lang-stat .v').forEach((v, i) => {
      const txt = [...v.childNodes].reverse().find(n => n.nodeType === 3 && n.textContent.trim());
      if (!txt) return;
      const sp = document.createElement('span');
      sp.textContent = txt.textContent;
      txt.replaceWith(sp);
      movEmbrulharNumero(sp, i);
    });
  }
  corpo.querySelectorAll('.public-profile-lang-card .profile-lang-bar > div').forEach(b => marca(b, 'mov-encher'));
  corpo.querySelectorAll('.public-profile-lang-card .profile-lang-flag').forEach((f, i) => marca(f, 'mov-carimbo-cai', { '--mov-a': i }));
  corpo.querySelectorAll('.public-profile-conquests > .selo').forEach((s, i) => marca(s, 'mov-selo-sobe', { '--mov-a': Math.min(i, MOV_CASCATA_MAX) }));
  setTimeout(() => marcados.forEach(([el, cls, vars]) => { el.classList.remove(cls); vars.forEach(k => el.style.removeProperty(k)); }), MOV_PERFIL_MS);
}

/* ---------- 6c. Recado da Prof. Brune: a foto carimba e o resto sobe (autora, 2026-12-29, prévia 4A) ----------
   No cartão antes da 1ª palavra da 1ª lição (A) e no bloco da tela "Lição concluída!" dessa lição (B): a foto carimba e
   depois o título, o texto, cada item da lista e "Leva poucos minutos" sobem um depois do outro. Uma vez por desenho do
   recado (o cartão A repintado na mesma visita não anima de novo: quem chama decide). Uso: movRecado(section). */
function movRecado(caixa){
  if (!caixa || movCalmo() || typeof Element.prototype.animate !== 'function') return;
  const foto = caixa.querySelector('.bv-foto');
  if (foto) foto.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.15)', offset: .65 }, { opacity: 1, transform: 'none' }],
    { duration: movMs('--mov-recado-foto', 420), easing: 'ease-out', fill: 'backwards' });
  const partes = [caixa.querySelector('.bv-quem > div'), caixa.querySelector('.bv-titulo, h3'), caixa.querySelector('.bv-texto'),
    ...caixa.querySelectorAll('.bv-lista > li'), caixa.querySelector('.bv-tempo')].filter(Boolean);
  const espera = movMs('--mov-recado-espera', 200), passo = movMs('--mov-recado-passo', 80);
  partes.forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(var(--mov-sobe-de, 14px))' }, { opacity: 1, transform: 'none' }],
    { duration: movMs('--mov-sobe', 280), delay: espera + Math.min(i, 7) * passo, easing: movCurva(), fill: 'backwards' }));
}

/* ---------- Cinco lugares novos (autora, 2026-12-16; desenho em movimento.css) ---------- */
// Lê um tempo do :root (ex.: '--mov-cena' -> 1200), para o JS seguir os tokens em vez de número solto.
function movMs(nome, padrao){
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
    const m = v.match(/^([\d.]+)(ms|s)$/);
    if (m) return parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1);
  } catch (e) {}
  return padrao;
}
function movCurva(){
  try { return getComputedStyle(document.documentElement).getPropertyValue('--mov-curva-entrar').trim() || 'ease-out'; } catch (e) { return 'ease-out'; }
}

// Botão que afunda no toque (TOQUE, 160 ms): para ações que trocam o botão por outra coisa logo depois (ex.: Cutucar).
function movAperto(btn){
  if (!btn || movCalmo() || typeof btn.animate !== 'function') return;
  btn.animate([{ transform: 'none' }, { transform: 'scale(.94) translateY(2px)' }, { transform: 'none' }],
    { duration: movMs('--mov-toque', 160), easing: 'ease-out' });
}

/* 1. Ranking: você subiu de posição. A sua linha começa onde estava e desliza até o lugar novo, passando pelos outros, que
   descem um degrau; o número da posição acompanha a cada pessoa passada. Dura uma CENA (espera de 0,3 s + deslize).
   Mostra no máximo 4 degraus de deslize (subida maior: os números contam do mesmo jeito). Devolve false se não animou. */
const MOV_RANK_MAX_LINHAS = 4;
function movRankingSubiu(meRow, posAntes, posAgora, rotulo){
  const passos = posAntes - posAgora;
  if (!meRow || !meRow.parentElement || movCalmo() || !(passos > 0) || typeof meRow.animate !== 'function') return false;
  const rows = [...meRow.parentElement.children].filter(r => r.classList.contains('leaderboard-row'));
  const i = rows.indexOf(meRow);
  const outros = rows.slice(i + 1, i + 1 + Math.min(passos, MOV_RANK_MAX_LINHAS));
  const k = outros.length;
  if (!k) return false;
  const meR = meRow.getBoundingClientRect(), cs = getComputedStyle(meRow);
  const dist = outros[k - 1].getBoundingClientRect().bottom - meR.bottom;
  const degrau = meR.height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
  const espera = movMs('--mov-revelar-janela', 300), dur = movMs('--mov-cena', 1200) - espera, curva = movCurva();
  const o = { duration: dur, delay: espera, easing: curva, fill: 'backwards' };
  meRow.animate([
    { transform: `translateY(${dist}px)`, filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' },
    { offset: .45, transform: `translateY(${dist * .35}px) scale(1.03)`, filter: 'drop-shadow(0 10px 14px rgba(0,0,0,.18))' },
    { transform: 'none', filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' }], o);
  outros.forEach(r => r.animate([{ transform: `translateY(${-degrau}px)` }, { transform: 'none' }], o));
  // Números: quem foi passado mostra a posição de antes (um a menos) até ser passado; a sua conta de posAntes até posAgora.
  const rk = r => r.querySelector('.leaderboard-rank');
  const rot = n => (typeof rotulo === 'function' ? rotulo(n) : n);
  const finais = outros.map(r => rk(r) && rk(r).innerHTML), meuFinal = rk(meRow) && rk(meRow).innerHTML;
  if (!rk(meRow) || finais.some(f => f == null)) return true;
  outros.forEach((r, m) => { rk(r).textContent = rot(posAgora + m); });
  rk(meRow).textContent = rot(posAntes);
  // A curva começa rápida: a linha passa pela j-ésima pessoa (de baixo para cima) quando já andou (j - 0,5)/k do caminho.
  // Inversa aproximada de "ease-out" cúbica: t = 1 - (1 - fração)^(1/3).
  for (let j = 1; j <= k; j++){
    const t = 1 - Math.pow(1 - (j - 0.5) / k, 1 / 3);
    setTimeout(() => {
      if (!meRow.isConnected) return;
      const m = k - j; // quem fica logo abaixo da posição nova é o último a ser passado
      rk(outros[m]).innerHTML = finais[m];
      if (j === k) rk(meRow).innerHTML = meuFinal; else rk(meRow).textContent = rot(posAgora + k - j);
    }, espera + dur * t);
  }
  return true;
}

/* ---------- Mais sete lugares (autora, 2026-12-17; prévia aprovada "mais 7 lugares para animação"; desenho em movimento.css) ---------- */
// Toca uma marca de animação (classe) num elemento UMA vez: só quando ele aparece na tela (vigia de visibilidade) e só se a
// chave do localStorage ainda não tem aquele valor. Sem chave: toca na primeira vez que aparecer. A classe sai depois de `ms`.
function movQuandoAparecer(el, classe, ms, chave, valor){
  if (!el || movCalmo()) return;
  const ja = () => { if (!chave) return false; try { return localStorage.getItem(chave) === valor; } catch (e) { return false; } };
  if (ja()) return;
  const toca = () => {
    if (ja() || !el.isConnected) return;
    if (chave){ try { localStorage.setItem(chave, valor); } catch (e) {} }
    el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe);
    setTimeout(() => el.classList.remove(classe), ms);
  };
  if (typeof IntersectionObserver !== 'function'){ setTimeout(toca, 0); return; }
  if (el.__movVigia) el.__movVigia.disconnect();
  const io = el.__movVigia = new IntersectionObserver((es) => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect(); el.__movVigia = null; toca();
  }, { threshold: 0.6 });
  io.observe(el);
}

/* 1. Meta do dia batida: a barra de lições enche até o fim (a partir de onde estava), o 🎯 pula, o ✓ carimba e uma luz verde
   passa pela borda. Uma vez por dia neste aparelho. renderDailyGoalChip (shared/wizard.js) chama a cada desenho do quadro. */
function movMetaDoDia(chip, pctLicoes, batida){
  if (!chip) return;
  if (!batida){ chip.dataset.movDe = String(pctLicoes); return; } // guarda onde a barra estava antes de a meta fechar
  const de = chip.dataset.movDe != null ? Number(chip.dataset.movDe) : pctLicoes;
  chip.style.setProperty('--mov-de', Math.min(de, pctLicoes) + '%');
  movQuandoAparecer(chip, 'mov-meta-batida', movMs('--mov-cena', 1200) + 400, 'mov-meta-batida', movHojeLocal());
}

/* 2. Missão em dupla cumprida: a bolinha de hoje acende com um estalo, o "4/4" pula, luz dourada e "Missão cumprida!" sobe.
   Uma vez por missão neste aparelho (a chave guarda a semana e a dupla). friendsRefreshDuoMissionCard chama. */
function movDuplaCumprida(cartao, idMissao){
  if (!cartao || !cartao.classList.contains('is-done')) return;
  movQuandoAparecer(cartao, 'mov-dupla-ok', movMs('--mov-cena', 1200) + 400, 'mov-dupla-cumprida', String(idMissao));
}

/* 3. Figurinha nova no álbum de Expressões: só a que acabou de ser concluída (o "Concluir" chama com o id dela). */
function movFigurinhaNova(lista, id){
  if (!lista || !id) return;
  const cartao = lista.querySelector('.expr-card[data-challenge-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
  if (cartao && cartao.parentElement) movQuandoAparecer(cartao.parentElement, 'mov-figurinha-nova', movMs('--mov-cena', 1200) + 400);
}

/* 4. Resultado do Ditado: as palavras aparecem num varrido rápido (a ordem vai em --mov-i; só as 30 primeiras esperam).
   Ligado pelo mesmo vigia dos números (qualquer .dictation-result que entra na página). */
function movPalavrasEm(raiz){
  if (!raiz || !raiz.querySelectorAll || movCalmo()) return;
  const textos = raiz.matches && raiz.matches('.dictation-result-text') ? [raiz] : [...raiz.querySelectorAll('.dictation-result-text')];
  textos.forEach(tx => [...tx.children].forEach((s, i) => s.style.setProperty('--mov-i', Math.min(i, 30))));
}
(function movVigiarPalavras(){
  if (typeof MutationObserver !== 'function' || !document.body) return;
  new MutationObserver((lista) => {
    for (const r of lista) for (const no of r.addedNodes) if (no.nodeType === 1) movPalavrasEm(no);
  }).observe(document.body, { childList: true, subtree: true });
})();

/* 5. Lição, acertou a alternativa: a classe .mov-acertou (desenho em movimento.css) entra só logo depois do CLIQUE que
   acertou e sai no fim da cena. Antes ela vinha só do CSS (.correct sem .incorrect) e tocava de novo quando a tela já
   respondida voltava a aparecer (P-182, 2026-12-17). Um vigia só, na fase de captura: o clique pelo teclado (1 a 4) também
   é um clique; o setTimeout espera a tela marcar .correct/.incorrect. Errou ou "Não sei" (dica na questão): nada anima. */
const MOV_OPCOES = '.exercise-option, .tf-option, .cloze-option';
function movAcertouAgora(wrap){
  if (!wrap || !wrap.isConnected || movCalmo()) return false;
  if (wrap.querySelector('.incorrect, .inline-hint-block')) return false;
  const certa = [...wrap.querySelectorAll(MOV_OPCOES)].find(b => b.classList.contains('correct'));
  if (!certa || certa.dataset.movAcertou) return false;
  certa.dataset.movAcertou = '1'; // uma vez por opção: outro clique na mesma questão já respondida não repete
  certa.classList.add('mov-acertou');
  setTimeout(() => certa.classList.remove('mov-acertou'), movMs('--mov-cena', 1200) + 100);
  return true;
}
document.addEventListener('click', (e) => {
  const op = e.target && e.target.closest ? e.target.closest(MOV_OPCOES) : null;
  // Opção desativada = questão já respondida (ou reaberta): o clique não responde nada, então a luz não toca (P-188, 2026-12-21).
  if (!op || op.disabled || op.classList.contains('disabled') || op.getAttribute('aria-disabled') === 'true') return;
  const wrap = op.closest('.exercise-wrap');
  if (wrap && !op.classList.contains('correct')) setTimeout(() => movAcertouAgora(wrap), 0);
}, true);

/* 6. Revisão rápida: o placar pula quando soma e o coração perdido incha e apaga. renderSpeedReview (shared/core/licao-base.js)
   chama depois de desenhar a questão; compara com a questão anterior da MESMA sessão. */
let MOV_RAPIDA = null;
function movPlacarRapido(el, s){
  if (!el || !s) return;
  const ant = MOV_RAPIDA && MOV_RAPIDA.sessao === s.session ? MOV_RAPIDA : null;
  MOV_RAPIDA = { sessao: s.session, pontos: s.score, vidas: s.hearts };
  if (!ant || movCalmo()) return;
  const placar = el.querySelector('.speed-score');
  if (placar && s.score > ant.pontos) placar.classList.add('mov-placar-pulou');
  const coracao = el.querySelectorAll('.speed-hearts > span')[s.hearts];
  if (coracao && s.hearts < ant.vidas) coracao.classList.add('mov-coracao-perdido');
}

/* ==========================================================================
   Cadastro, Aulas da aluna e sugestões de amigos (autora, 2026-12-19; prévia aprovada "animação no cadastro, nas Aulas e nas
   sugestões de amigos", com a troca Lista | Calendário em deslize lateral). Desenho em movimento.css. A página de entrada
   (index.html da raiz, onde fica o cadastro) também carrega este arquivo. Registro: docs/historico/38-animacoes.md.
   ========================================================================== */
// Põe uma classe de animação e tira quando a animação DO PRÓPRIO elemento termina (para poder tocar de novo depois).
function movClasseUmaVez(el, cls){
  if (!el || movCalmo()) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  const fim = (e) => { if (e.target !== el) return; el.classList.remove(cls); el.removeEventListener('animationend', fim); };
  el.addEventListener('animationend', fim);
}
// Conteúdo novo entra deslizando do lado para onde a pessoa "foi": 'dir' (aba/mês/passo seguinte) ou 'esq' (anterior).
// tipo 'aba' anda 64 px em 0,3 s (troca Lista | Calendário, pedido da autora: bem visível); o resto, 28 px em 0,25 s.
// Para quando a animação é dos FILHOS (o elemento em si não anima, então não há animationend nele): a classe fica um tempo e sai.
function movClassePorUmTempo(el, cls, ms){
  if (!el || movCalmo()) return;
  clearTimeout(el['__mov_' + cls]);
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  el['__mov_' + cls] = setTimeout(() => el.classList.remove(cls), ms || 900);
}
function movDeslizar(els, lado, tipo){
  if (movCalmo()) return;
  const lista = (els && typeof els.length === 'number') ? [...els] : [els];
  lista.filter(Boolean).forEach(el => {
    if (tipo === 'aba'){ el.style.setProperty('--mov-dx', 'var(--mov-deslize-aba)'); el.style.setProperty('--mov-dur', 'var(--mov-revelar-janela)'); }
    movClasseUmaVez(el, lado === 'esq' ? 'mov-vem-esq' : 'mov-vem-dir');
  });
}
// Cartão de uma fileira (sugestões de amigos) sai: encolhe e esmaece, e o espaço fecha para os vizinhos deslizarem.
// depois() roda quando o cartão já saiu (ou na hora, para quem pediu menos movimento).
function movSairDaFila(card, depois){
  const fim = () => { if (card && card.isConnected) card.remove(); if (typeof depois === 'function') depois(); };
  if (!card || movCalmo()){ fim(); return; }
  const fila = card.parentElement;
  const vao = fila ? (parseFloat(getComputedStyle(fila).columnGap) || 0) : 0;
  card.style.setProperty('--mov-largura', card.getBoundingClientRect().width + 'px');
  card.style.setProperty('--mov-vao', vao + 'px');
  card.classList.add('mov-sai-da-fila');
  setTimeout(fim, movMs('--mov-menu-fecha', 150) + movMs('--mov-revelar-janela', 300) + 30);
}

/* ==========================================================================
   Mural, Meus cartões e barra da lição (autora, 2026-12-24; prévia "Mural, Meus cartões, barra da lição e Aulas da
   professora", Mural na opção A). Desenho em movimento.css. Só visual: sem janela de novidades. Registro: docs/historico/38-animacoes.md.
   ========================================================================== */
// Lista que ganha um item novo (recado no Mural, cartão em "Meus cartões"): movListaAntes guarda onde cada item estava (pela
// chave, ex.: data-post-id) ANTES de a lista ser desenhada de novo; movListaDepois, logo depois de desenhar, faz os que já
// estavam deslizarem do lugar antigo até o novo e o item novo (chave que não existia) entrar com a classe dada.
// Devolve os itens novos. Quem pediu menos movimento: movListaAntes devolve null e nada anima.
// A chave de cada item: o nome de um atributo (ex.: 'data-post-id') ou uma função que recebe o item e devolve a chave.
function movChaveDe(el, chave){ return typeof chave === 'function' ? chave(el) : el.getAttribute(chave); }
function movListaAntes(lista, sel, chave){
  if (!lista || movCalmo()) return null;
  const m = new Map();
  lista.querySelectorAll(sel).forEach(el => { const k = movChaveDe(el, chave); if (k != null) m.set(k, el.getBoundingClientRect().top); });
  return m;
}
function movListaDepois(lista, sel, chave, antes, classeNovo){
  if (!lista || !antes || movCalmo()) return [];
  const novos = [], dur = movMs('--mov-revelar', 250), curva = movCurva();
  lista.querySelectorAll(sel).forEach(el => {
    const k = movChaveDe(el, chave);
    if (k == null) return;
    if (!antes.has(k)){ novos.push(el); return; }
    const d = antes.get(k) - el.getBoundingClientRect().top;
    if (Math.abs(d) >= 1 && typeof el.animate === 'function') el.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: dur, easing: curva });
  });
  // Com a lista toda nova (ex.: a 1ª vez que ela é desenhada), nada é "novo": não pisca tudo.
  if (antes.size || novos.length === 1) novos.forEach(el => movClassePorUmTempo(el, classeNovo || 'mov-item-novo', movMs('--mov-cena', 1200) + 100));
  return (antes.size || novos.length === 1) ? novos : [];
}
// O número de um rótulo ("Ativos (3)") dá um pulinho: embrulha só os algarismos num <span> (o texto continua igual).
function movPularNumero(rotulo){
  if (!rotulo || movCalmo()) return;
  let alvo = rotulo.querySelector('.mov-num-pula');
  if (!alvo){
    const it = document.createTreeWalker(rotulo, NodeFilter.SHOW_TEXT);
    let no;
    while ((no = it.nextNode())){
      const m = /\d+/.exec(no.nodeValue);
      if (!m) continue;
      const resto = no.splitText(m.index); resto.splitText(m[0].length);
      alvo = document.createElement('span'); alvo.className = 'mov-num-pula';
      resto.replaceWith(alvo); alvo.append(resto);
      break;
    }
  }
  if (alvo) movClasseUmaVez(alvo, 'mov-numero-pulou');
}
// Barra da lição chega a 100%: um brilho passa por ela e ela dá um pulinho, uma vez (CENA). Vale para todo lugar que enche
// a barra do topo da lição (#step-progress-fill: lição, Ponto de verificação, Teste de Nível), sem mexer em cada um.
function movVigiarBarraDaLicao(){
  const fill = document.getElementById('step-progress-fill');
  if (!fill || fill.__movVigia || typeof MutationObserver !== 'function') return;
  fill.__movVigia = true;
  let antes = parseFloat(fill.style.width);
  new MutationObserver(() => {
    const agora = parseFloat(fill.style.width);
    if (agora >= 100 && antes < 100 && fill.getClientRects().length){
      const track = fill.parentElement;
      setTimeout(() => { if (parseFloat(fill.style.width) >= 100) movClassePorUmTempo(track, 'mov-barra-cheia', movMs('--mov-cena', 1200) + 50); },
        movMs('--mov-revelar-janela', 300));
    }
    antes = agora;
  }).observe(fill, { attributes: true, attributeFilter: ['style'] });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', movVigiarBarraDaLicao);
else movVigiarBarraDaLicao();

/* ==========================================================================
   Menus de abas: o destaque desliza e o conteúdo troca (autora, 2026-12-24; prévia "destaque que desliza nos menus de abas",
   opção B, nas seis famílias: .deck-topbar, .leaderboard-tabs, .conj-modes, .p-abas, .rb-tabs, .side-ranking-tabs).
   Uma peça só, por delegação: nenhum menu precisa chamar nada. No toque numa aba, guarda onde estava o destaque (a aba
   escolhida) e uma cópia de desenho do conteúdo; quando a aba escolhida MUDA (o menu pode ser o mesmo elemento ou
   redesenhado), uma peça com o fundo/borda da aba escolhida desliza da aba antiga até a nova (0,3 s), a cópia do conteúdo
   antigo sai para o outro lado e esmaece (0,15 s) e o conteúdo novo entra do lado da aba escolhida (64 px, 0,3 s).
   A troca de verdade acontece na hora (teclado, testes e leitor de tela não esperam nada): só o desenho anda.
   2026-12-29 (autora: "inclua todos os menus da lista"): entram as Configurações, Trilha | Mapa, Alunos da professora, Google
   Agenda, Notion, idioma na ficha do aluno, 7 dias | 4 semanas e os modos do Modo aula; menu de abas novo feito com .p-seg leva
   data-abas. A barra de baixo e as abas do topo têm peça própria (movTrocaDeTela, abaixo). O menu lateral é tratado em
   outra conversa; o "Mais" abre uma gaveta (não é aba).
   ========================================================================== */
const MOV_ABAS_MENUS = '.deck-topbar, .leaderboard-tabs, .conj-modes, .p-abas, .rb-tabs, .side-ranking-tabs, .cfg-abas, .trail-view-toggle, .gcal-tabs, .aov-janela, .rb-modes, [data-abas]';
// Botões de escolha que ficam lado a lado e não trocam a vista (velocidade do ditado, 2026-12-28; filtros de lista e "Eu falo...",
// 2026-12-29): só o destaque desliza. Um .p-seg que troca a vista entra em MOV_ABAS_MENUS (data-abas), que vale primeiro.
const MOV_DESTAQUE_SO = '.dictation-speed-controls, .p-seg, .challenges-filter-chips, .rb-toolbar, .rb-seg, .gate-speak, .bottom-nav, .tabs';
const MOV_ABA_ATIVA = '.is-active, .active, [aria-selected="true"], [aria-current="page"], [aria-pressed="true"]';
function movAbasDoMenu(menu){ return [...menu.children].filter(el => /^(BUTTON|A)$/.test(el.tagName)); }
function movAbaAtiva(menu){ return movAbasDoMenu(menu).find(el => el.matches(MOV_ABA_ATIVA)) || null; }
// O conteúdo que a aba troca: os irmãos seguintes do menu que estão à vista (se o menu não tem, os do pai dele). Botões soltos ao
// lado do menu (ex.: "Aprovar todas" do Notion, tela cheia do Modo aula) não são conteúdo.
function movConteudoDaAba(menu){
  for (let el = menu, n = 0; el && el.parentElement && n < 2; el = el.parentElement, n++){
    const irmaos = [];
    for (let s = el.nextElementSibling; s; s = s.nextElementSibling) if (s.getClientRects().length && !s.classList.contains('mov-aba-copia') && s.tagName !== 'BUTTON') irmaos.push(s);
    if (irmaos.length) return { pai: el.parentElement, itens: irmaos };
  }
  return null;
}
function movRetanguloNoMenu(menu, r){
  const m = menu.getBoundingClientRect();
  return { x: r.left - m.left - menu.clientLeft + menu.scrollLeft, y: r.top - m.top - menu.clientTop + menu.scrollTop, w: r.width, h: r.height };
}
const MOV_ABA_ESTILO = ['backgroundColor', 'backgroundImage', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor',
  'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderTopStyle', 'borderRightStyle', 'borderBottomStyle',
  'borderLeftStyle', 'borderRadius', 'boxShadow'];
// A cópia do conteúdo antigo é só desenho: cada elemento leva o estilo já calculado (cores, medidas, letra) e perde classe, id,
// data-*, aria-* e afins. Assim nenhuma busca do site ou dos testes (.rb-item, [data-rb], #id) acha um segundo item nos 0,15 s
// em que ela sai. Partes abaixo da tela ficam de fora; conteúdo grande demais (mais de MOV_COPIA_MAX elementos) fica sem cópia.
const MOV_COPIA_PROPS = ['display', 'box-sizing', 'width', 'height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius',
  'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat', 'background-clip',
  'color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-transform',
  'text-decoration-line', 'text-decoration-color', 'text-shadow', 'white-space', 'word-break', 'overflow-wrap', 'text-overflow',
  'overflow-x', 'overflow-y', 'opacity', 'visibility', 'box-shadow', 'transform', 'filter', 'position', 'top', 'right', 'bottom', 'left',
  'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-content', 'align-self', 'row-gap', 'column-gap',
  'flex-grow', 'flex-shrink', 'flex-basis', 'order', 'grid-template-columns', 'grid-template-rows',
  'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end', 'vertical-align', 'list-style-type',
  'list-style-position', 'object-fit', 'fill', 'stroke', '-webkit-line-clamp', '-webkit-box-orient'];
const MOV_COPIA_MAX = 600;
const MOV_COPIA_TIRAR = /^(id|class|name|for|role|tabindex|title|href|style|data-|aria-|on)/;
function movCopiaDesenhada(orig, alto){
  const c = orig.cloneNode(true);
  const de = [orig, ...orig.querySelectorAll('*')], para = [c, ...c.querySelectorAll('*')];
  if (de.length > MOV_COPIA_MAX) return null;
  const fora = [];
  for (let i = 0; i < de.length; i++){
    const o = de[i], k = para[i];
    if (i && o.getBoundingClientRect().top > alto + 40){ fora.push(k); continue; }
    const cs = getComputedStyle(o);
    const estilo = MOV_COPIA_PROPS.map(p => { const v = cs.getPropertyValue(p); return v ? `${p}:${v}` : ''; }).filter(Boolean).join(';');
    [...k.attributes].forEach(a => { if (MOV_COPIA_TIRAR.test(a.name)) k.removeAttribute(a.name); });
    k.setAttribute('style', estilo);
  }
  fora.forEach(k => k.remove());
  c.classList.add('mov-aba-copia'); c.setAttribute('aria-hidden', 'true'); c.setAttribute('inert', '');
  return c;
}
function movAbaFotografar(menu, aba, soDestaque){
  if (menu.__movDestaqueFim) menu.__movDestaqueFim(); // toque rápido: a peça anterior sai antes de ler as cores das abas
  const vista = soDestaque ? null : movConteudoDaAba(menu);
  if (vista) vista.pai.querySelectorAll(':scope > .mov-aba-copia').forEach(c => c.remove()); // e as cópias que ainda saíam
  const copias = [];
  if (vista){
    const alto = window.innerHeight || 800;
    vista.itens.forEach(it => {
      const r = it.getBoundingClientRect();
      if (r.bottom < 0 || r.top > alto || copias.length >= 6) return;
      const c = movCopiaDesenhada(it, alto);
      if (!c) return;
      copias.push({ c, r, altura: Math.min(r.height, alto - r.top + 40) });
    });
  }
  return { menu, classe: movClasseDoMenu(menu), rotulo: menu.getAttribute('aria-label') || '', indice: movAbasDoMenu(menu).indexOf(aba),
    rect: aba.getBoundingClientRect(), cor: getComputedStyle(aba).color, vista, copias, quando: Date.now(), soDestaque: !!soDestaque };
}
// O menu de antes pode ter sido redesenhado (ou ser outro, na tela nova, como no Perfil): acha o que está à vista pela mesma
// classe (sem as marcas de animação mov-*) e o mesmo rótulo.
function movClasseDoMenu(m){ return [...m.classList].filter(c => !c.startsWith('mov-')).sort().join(' '); }
function movMenuDeNovo(f){
  if (f.menu.isConnected && f.menu.getClientRects().length) return f.menu;
  return [...document.querySelectorAll(MOV_ABAS_MENUS + ', ' + MOV_DESTAQUE_SO)].find(m => movClasseDoMenu(m) === f.classe && (m.getAttribute('aria-label') || '') === f.rotulo && m.getClientRects().length) || null;
}
function movDestaqueDeslizar(menu, f, nova){
  const dur = movMs('--mov-revelar-janela', 300), curva = movCurva();
  menu.querySelectorAll(':scope > .mov-destaque').forEach(p => p.remove());
  // Abas que trocam de cor com transição (botão do Pico, por exemplo) estariam no meio dela: a transição sai até o fim, para ler
  // as cores finais da aba escolhida e de uma aba comum (de preferência nem a nova nem a antiga).
  const abas = movAbasDoMenu(menu), velhaAqui = abas[f.indice];
  const transicao = abas.map(el => el.style.transition);
  abas.forEach(el => { el.style.transition = 'none'; });
  const outra = abas.find(el => el !== nova && el !== velhaAqui) || abas.find(el => el !== nova);
  const csNova = getComputedStyle(nova), csOutra = outra ? getComputedStyle(outra) : null;
  const peca = document.createElement('span');
  peca.className = 'mov-destaque'; peca.setAttribute('aria-hidden', 'true');
  MOV_ABA_ESTILO.forEach(k => { peca.style[k] = csNova[k]; });
  const posicionado = getComputedStyle(menu).position !== 'static';
  if (!posicionado) menu.style.position = 'relative';
  menu.classList.add('mov-destaque-menu');
  menu.prepend(peca);
  // A aba nova fica com a cara das outras enquanto a peça chega (a borda dela some; o fundo de todas fica transparente).
  const borda = {};
  if (csOutra) ['borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'boxShadow'].forEach(k => { borda[k] = nova.style[k]; nova.style[k] = csOutra[k]; });
  const de = movRetanguloNoMenu(menu, f.rect), ate = movRetanguloNoMenu(menu, nova.getBoundingClientRect());
  const pos = (r) => ({ width: r.w + 'px', height: r.h + 'px', transform: `translate(${r.x}px, ${r.y}px)` });
  Object.assign(peca.style, pos(ate));
  const a = peca.animate([pos(de), pos(ate)], { duration: dur, easing: curva });
  if (csOutra) nova.animate([{ color: csOutra.color }, { color: csNova.color }], { duration: dur, easing: 'ease-out' });
  const velha = movAbasDoMenu(menu)[f.indice];
  if (velha && velha !== nova) velha.animate([{ color: f.cor }, { color: getComputedStyle(velha).color }], { duration: dur, easing: 'ease-out' });
  // Termina uma vez só: no fim da animação, pelo relógio (se a animação ficou pausada) ou num toque seguinte antes da hora.
  let feito = false;
  const fim = () => {
    if (feito) return; feito = true;
    peca.remove(); menu.classList.remove('mov-destaque-menu');
    if (!posicionado) menu.style.position = '';
    Object.keys(borda).forEach(k => { nova.style[k] = borda[k]; });
    // o fundo final entra já, sem transição (lido antes de devolver a transição: senão a aba piscaria de transparente à cor)
    abas.forEach(el => { getComputedStyle(el).backgroundColor; });
    abas.forEach((el, i) => { el.style.transition = transicao[i]; });
    if (menu.__movDestaqueFim === fim) menu.__movDestaqueFim = null;
  };
  menu.__movDestaqueFim = fim;
  a.onfinish = fim; a.oncancel = fim;
  setTimeout(fim, dur + 100);
}
function movConteudoTrocar(f, menu, lado){
  const sai = movMs('--mov-menu-fecha', 150), entra = movMs('--mov-revelar-janela', 300), curva = movCurva();
  // A cópia do conteúdo antigo: no mesmo pai (as mesmas regras de CSS), posta por cima do lugar onde estava e sai.
  // Só quando o lugar antigo ainda está à vista e a troca veio logo (Perfil troca a tela inteira; Ranking espera a rede): senão
  // o conteúdo novo só entra, sem a cópia.
  // O pai antigo pode ter sido redesenhado junto com o menu (Banco): aí a cópia vai para o pai novo, no mesmo lugar da tela.
  const agora = movConteudoDaAba(menu);
  const paiVelho = f.vista && f.vista.pai && f.vista.pai.isConnected && f.vista.pai.getClientRects().length ? f.vista.pai : null;
  const paiNovo = !paiVelho && f.menu !== menu && !f.menu.isConnected && agora ? agora.pai : null;
  const pai = Date.now() - f.quando < 400 ? (paiVelho || paiNovo) : null;
  const comCopia = !!(pai && f.copias.length);
  // O que entra de lado (64 px) e a cópia que sai ficam recortados no próprio quadro do conteúdo: a página não fica mais larga
  // que a tela nem por um instante (no celular não aparece rolagem de lado; scrollWidth não muda).
  const quadro = (agora && agora.pai) || pai;
  if (quadro){
    if (quadro.__movRecorte == null){ quadro.__movRecorte = quadro.style.overflowX; quadro.__movMargem = quadro.style.overflowClipMargin; }
    quadro.style.overflowX = 'clip'; quadro.style.overflowClipMargin = '8px';
    clearTimeout(quadro.__movRecorteT);
    quadro.__movRecorteT = setTimeout(() => { quadro.style.overflowX = quadro.__movRecorte; quadro.style.overflowClipMargin = quadro.__movMargem;
      quadro.__movRecorte = null; }, (comCopia ? sai : 0) + entra + 100);
  }
  if (pai && pai !== quadro){ pai.style.overflowX = 'clip'; setTimeout(() => { pai.style.overflowX = ''; }, sai + 100); }
  if (comCopia) f.copias.forEach(({ c, r, altura }) => {
    Object.assign(c.style, { position: 'absolute', top: '0px', left: '0px', width: r.width + 'px', height: altura + 'px', margin: '0',
      overflow: 'hidden', pointerEvents: 'none', zIndex: '2', boxSizing: 'border-box' });
    pai.appendChild(c);
    const rc = c.getBoundingClientRect();
    c.style.top = (r.top - rc.top) + 'px'; c.style.left = (r.left - rc.left) + 'px';
    const a = c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${lado * -24}px)` }],
      { duration: sai, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' });
    a.onfinish = () => c.remove();
    setTimeout(() => c.remove(), sai + 200);
  });
  if (agora) agora.itens.forEach(el => {
    if (el.classList.contains('mov-aba-copia')) return;
    el.animate([{ opacity: 0, transform: `translateX(${lado * 64}px)` }, { opacity: 1, transform: 'none' }],
      { duration: entra, delay: comCopia ? sai : 0, easing: curva, fill: 'backwards' });
  });
}
function movAbaTrocou(f){
  const menu = movMenuDeNovo(f);
  if (!menu) return false;
  const nova = movAbaAtiva(menu);
  if (!nova) return false;
  const i = movAbasDoMenu(menu).indexOf(nova);
  if (i === f.indice) return false;
  const lado = i > f.indice ? 1 : -1;
  movDestaqueDeslizar(menu, f, nova);
  if (!f.soDestaque) movConteudoTrocar(f, menu, lado);
  return true;
}
document.addEventListener('click', (e) => {
  if (movCalmo() || typeof Element.prototype.animate !== 'function') return;
  const aba = e.target && e.target.closest ? e.target.closest('button, a') : null;
  const menu = aba && aba.parentElement;
  if (!menu || aba.matches(MOV_ABA_ATIVA)) return;
  const comConteudo = menu.matches(MOV_ABAS_MENUS), soDestaque = !comConteudo && menu.matches(MOV_DESTAQUE_SO);
  if (!soDestaque && !comConteudo) return;
  if (menu.querySelector('[data-topbar-decks]')) return; // barra da Revisão: botões de ação (abrem janelas), não abas
  const antiga = movAbaAtiva(menu);
  if (!antiga) return;
  const f = movAbaFotografar(menu, antiga, soDestaque);
  // Espera a troca: no quadro seguinte ou até ~1,5 s depois (menu que some enquanto busca dados, como o do Ranking).
  let quadros = 0;
  const olhar = () => { if (movAbaTrocou(f) || ++quadros > 90) return; requestAnimationFrame(olhar); };
  requestAnimationFrame(olhar);
}, true);

/* ==========================================================================
   Barra de baixo e abas do topo: o destaque desliza (peça dos menus de abas, MOV_DESTAQUE_SO) e a tela inteira desliza junto
   (autora, 2026-12-29, opção B da prévia 2: "destaque e tela deslizam, como nos demais menus"). A tela de antes sai para o
   lado contrário (64 px, 0,2 s, esmaecendo) e a nova entra do lado da aba tocada (0,3 s). A troca de verdade é na hora
   (switchTab); só uma cópia de desenho sai, sem id, sem toque e escondida do leitor de tela.
   ========================================================================== */
const MOV_TELA_MENUS = '.bottom-nav, .tabs';
document.addEventListener('click', (e) => {
  if (movCalmo() || typeof Element.prototype.animate !== 'function') return;
  const b = e.target && e.target.closest ? e.target.closest('.tab-btn[data-tab]') : null;
  const menu = b && b.parentElement;
  if (!menu || !menu.matches(MOV_TELA_MENUS) || b.classList.contains('active')) return;
  const abas = [...menu.querySelectorAll(':scope > .tab-btn[data-tab]')];
  const de = abas.findIndex(x => x.classList.contains('active')), para = abas.indexOf(b);
  const velha = document.querySelector('.view.active');
  if (de < 0 || para < 0 || !velha || !velha.getClientRects().length) return;
  const lado = para > de ? 1 : -1, r = velha.getBoundingClientRect(), alto = window.innerHeight || 800;
  const c = velha.cloneNode(true);
  [c, ...c.querySelectorAll('[id]')].forEach(n => n.removeAttribute('id'));
  movCopiaSemNome(c);
  c.classList.remove('view', 'active');
  c.classList.add('mov-tela-copia');
  c.setAttribute('aria-hidden', 'true'); c.setAttribute('inert', '');
  requestAnimationFrame(() => {
    const nova = document.querySelector('.view.active');
    if (!nova || nova === velha || !velha.parentElement) return;
    const sai = movMs('--mov-tela-sai', 200), entra = movMs('--mov-revelar-janela', 300), espera = movMs('--mov-tela-espera', 60);
    const passo = getComputedStyle(document.documentElement).getPropertyValue('--mov-tela-passo').trim() || '64px';
    const curvaSai = getComputedStyle(document.documentElement).getPropertyValue('--mov-some-curva').trim() || 'ease-in';
    const curvaEntra = getComputedStyle(document.documentElement).getPropertyValue('--mov-ease-out').trim() || 'ease-out';
    Object.assign(c.style, { display: 'block', position: 'fixed', left: r.left + 'px', top: Math.max(r.top, 0) + 'px', width: r.width + 'px',
      height: Math.max(0, alto - Math.max(r.top, 0)) + 'px', overflow: 'hidden', margin: '0', zIndex: '20', pointerEvents: 'none' });
    velha.parentElement.appendChild(c);
    if (r.top < 0) c.scrollTop = -r.top;
    const a = c.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${lado > 0 ? '-' : ''}${passo})`, opacity: 0 }],
      { duration: sai, easing: curvaSai, fill: 'forwards' });
    a.onfinish = () => c.remove();
    setTimeout(() => c.remove(), sai + 300);
    // A página não fica mais larga que a tela enquanto a tela nova entra de lado: recorte no quadro das telas (no <html> a
    // rolagem de lado continuaria existindo, só escondida).
    const raiz = nova.parentElement, antes = raiz.style.overflowX;
    raiz.style.overflowX = 'clip';
    nova.classList.add('mov-tela-chega');
    nova.animate([{ transform: `translateX(${lado > 0 ? '' : '-'}${passo})`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: entra, delay: espera, easing: curvaEntra, fill: 'backwards' });
    setTimeout(() => { nova.classList.remove('mov-tela-chega'); raiz.style.overflowX = antes; }, espera + entra + 100);
  });
}, true);

/* ==========================================================================
   Decks, Conjugação e Ditados (autora, 2026-12-28; prévia aprovada com as 9 animações, inclusive a exceção do + dos Decks
   à regra "acordeões sem animação"). Desenho em movimento.css. Só visual: sem janela de novidades.
   Registro: docs/historico/38-animacoes.md. O destaque da velocidade do ditado (T3) é a peça dos menus de abas (MOV_DESTAQUE_SO).
   ========================================================================== */
// Conteúdo que troca dentro da mesma tela (abrir um Deck e voltar, verbo seguinte/anterior): desliza 64 px como a troca
// Lista | Calendário, recortado no próprio quadro para a página não ficar mais larga que a tela nem por um instante.
function movDeslizarNoQuadro(els, lado, quadro){
  if (movCalmo()) return;
  if (quadro){
    if (quadro.__movRecorteQ == null) quadro.__movRecorteQ = quadro.style.overflowX;
    quadro.style.overflowX = 'clip'; quadro.style.overflowClipMargin = '8px';
    clearTimeout(quadro.__movRecorteQT);
    quadro.__movRecorteQT = setTimeout(() => { quadro.style.overflowX = quadro.__movRecorteQ; quadro.style.overflowClipMargin = ''; quadro.__movRecorteQ = null; },
      movMs('--mov-revelar-janela', 300) + 100);
  }
  movDeslizar(els, lado, 'aba');
}
// Linhas da tabela de Decks: a chave é o id do Deck (o "+ Criar Deck" também entra, para deslizar junto).
function movDecksLinha(tr){
  return tr.getAttribute('data-deck-row') || (tr.classList.contains('deck-table-create-row') ? 'criar' : null);
}
// D2. Abrir ou fechar um grupo de Decks (+ / −), depois de a tabela ser desenhada de novo: o sinal gira, os subdecks que
// apareceram descem em cascata (.mov-cartao) e as linhas que já estavam deslizam do lugar antigo até o novo.
// `antes` vem de movListaAntes(box, 'tbody > tr', movDecksLinha), tirado antes de redesenhar.
function movDecksGrupo(box, id, antes, abrindo){
  if (!box || !antes || movCalmo()) return;
  const sinal = box.querySelector(`[data-deck-toggle="${id}"]`);
  movClasseUmaVez(sinal, abrindo ? 'mov-gira-abre' : 'mov-gira-fecha');
  const dur = movMs('--mov-revelar', 250), curva = movCurva(), novos = [];
  box.querySelectorAll('tbody > tr').forEach(tr => {
    const k = movDecksLinha(tr);
    if (k == null) return;
    if (!antes.has(k)){ novos.push(tr); return; }
    const d = antes.get(k) - tr.getBoundingClientRect().top;
    if (Math.abs(d) >= 1 && typeof tr.animate === 'function') tr.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: dur, easing: curva });
  });
  if (!abrindo) return;
  novos.slice(0, MOV_CARTAO_MAX).forEach((tr, i) => { tr.style.setProperty('--mov-i', i); tr.classList.add('mov-cartao'); });
  setTimeout(() => novos.forEach(tr => { tr.classList.remove('mov-cartao'); tr.style.removeProperty('--mov-i'); }), movMs('--mov-cartao', 240) + 40 * 5 + 150);
}
// C2. Conjugação, depois de Verificar (a tela já foi desenhada com as correções): cada campo corrigido aparece um depois do outro.
function movConjCorrigiu(raiz){
  const grade = raiz && raiz.querySelector('.conj-tense-grid');
  if (!grade || movCalmo()) return;
  const campos = [...grade.querySelectorAll('.conj-field')].filter(f => f.querySelector('.conj-answer-view'));
  campos.forEach((f, i) => f.style.setProperty('--mov-i', i));
  movClassePorUmTempo(grade, 'mov-corrigindo', campos.length * movMs('--mov-correcao-passo', 70) + movMs('--mov-revelar-janela', 300) + movMs('--mov-menu', 150) + 100);
}
// T2. Ditado tocando: três barrinhas no botão (só desenho, escondidas do leitor de tela). O botão troca o próprio texto ao
// pausar e ao terminar, e isso já tira as barrinhas; aqui só se põem.
function movEqualizador(btn){
  if (!btn || btn.querySelector('.mov-eq')) return;
  const eq = document.createElement('span');
  eq.className = 'mov-eq'; eq.setAttribute('aria-hidden', 'true');
  eq.innerHTML = '<i></i><i></i><i></i>';
  btn.append(eq);
}


/* ---------- Lição, Desafios, Conjugação e Metas (autora, 2026-12-29; prévia "animações da lição, Desafios, Conjugação e Metas",
   escolhidas 1B, 1D, 2A, 2B, 3A, 3C, 4A, 4B e 4C). Só visual: sem janela de novidades. Registro: docs/historico/38-animacoes.md. ---------- */
// 1B. Lição, cartão da palavra nova: ao tocar em "Próxima palavra" o cartão é guardado (movLicaoPalavraSai, antes de desenhar a
// próxima) e o novo chega como na pilha da Revisão (o velho sai para a esquerda girando). A frase de exemplo sobe logo depois e a
// bolinha da palavra nova carimba. A 1ª palavra (nada guardado) chega parada, como antes.
function movLicaoPalavraSai(conteudo){
  if (conteudo) movPilhaGuardar(conteudo.querySelector(':scope > .vocab-card'));
}
function movLicaoPalavraChega(conteudo){
  if (!conteudo || movCalmo()) return;
  if (!movPilhaChegar(conteudo.querySelector(':scope > .vocab-card'))) return;
  const frase = conteudo.querySelector(':scope > .vocab-phrase-example');
  if (frase) movClasseUmaVez(frase, 'mov-frase-sobe');
  const acesas = conteudo.querySelectorAll('.vocab-card-counter .vc-dot.on');
  if (acesas.length) movClasseUmaVez(acesas[acesas.length - 1], 'mov-ponto-carimba');
}
// 2A. Desafios: na 1ª vez que as categorias aparecem na visita, os cartões chegam um depois do outro (como os Ditados).
// A chave só é gasta com os cartões na tela (a lista desenhada escondida não conta).
function movDesafiosCategorias(caixa){
  if (!caixa || MOV_CASCATA_VISTAS.has('desafios:categorias') || !caixa.getClientRects().length) return;
  MOV_CASCATA_VISTAS.add('desafios:categorias');
  movCascataCartoes(caixa);
}
// 2B. Desafios: abrir uma categoria desliza a lista da direita; "Voltar às categorias" desliza as categorias da esquerda (como os Decks).
function movDesafiosDeslizar(id, lado){
  const el = document.getElementById(id);
  if (el) movDeslizarNoQuadro([el], lado, document.getElementById('view-challenges'));
}
// 3C. Conjugação, ao marcar ou desmarcar um tempo: o total "≈ N formas" conta do número anterior até o novo e acende na cor
// da marca. O número de verdade fica no texto (leitor de tela e testes leem o valor final na hora); só o desenho conta.
function movContarDeAte(el, de){
  if (!el || movCalmo()) return;
  const m = /^(\D*?)(\d{1,6})(?![.,]?\d)(\D.*)?$/s.exec(el.textContent);
  if (!m) return;
  const para = Number(m[2]);
  if (!Number.isFinite(de) || de === para) return;
  el.textContent = '';
  if (m[1]) el.append(m[1]);
  const num = document.createElement('span');
  num.className = 'mov-num mov-num-js';
  const real = document.createElement('span');
  real.className = 'mov-num-real';
  real.textContent = m[2];
  num.append(real);
  el.append(num);
  if (m[3]) el.append(m[3]);
  const dur = movMs('--mov-conta-total', 600), ini = performance.now();
  num.dataset.movVer = String(de);
  const passo = () => {
    if (!num.isConnected) return; // o texto foi trocado de novo (outro tempo marcado): a contagem nova assume
    const p = Math.min(1, Math.max(0, (performance.now() - ini) / dur));
    num.dataset.movVer = String(Math.round(de + (para - de) * (1 - Math.pow(1 - p, 3))));
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
  movClasseUmaVez(el, 'mov-numero-acende');
}
// 4A, 4B e 4C. Metas: ao abrir a aba (movMetasPedir, em renderGoalsView), o próximo desenho do cartão (movMetasDesenhou, no fim
// de renderStudyPlanCard) enche o anel da semana com o número contando, carimba as bolinhas dos dias estudados uma de cada vez
// e enche a barra de "Meta de hoje", com o ícone de cada etapa feita carimbando. Redesenho depois disso (tocar num dia, o banco
// responder) não anima de novo. Conta nova, sem nada feito: nada se mexe.
let MOV_METAS_PEDIDO = false;
function movMetasPedir(){ MOV_METAS_PEDIDO = true; }
function movMetasDesenhou(corpo){
  if (!MOV_METAS_PEDIDO){ if (corpo) corpo.classList.remove('mov-metas-abre'); return; } // redesenho logo depois (tocar num dia): parado
  MOV_METAS_PEDIDO = false;
  if (!corpo || movCalmo()) return;
  const num = corpo.querySelector('.mj-anel .mj-anel-num');
  if (num && window.CSS && typeof CSS.registerProperty === 'function') movEmbrulharNumero(num, 0);
  corpo.querySelectorAll('.mj-semana .mj-dia:not(.is-futuro):not(.is-vazio) .mj-dot').forEach((d, i) => d.style.setProperty('--mov-i', i));
  corpo.querySelectorAll('.mj-hoje .mj-etapa.ok > span:first-child').forEach((s, i) => s.style.setProperty('--mov-i', i));
  movClassePorUmTempo(corpo, 'mov-metas-abre', 2000);
}
