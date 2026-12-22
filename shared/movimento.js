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
function movCopiaDe(cartao){
  if (!cartao || !cartao.isConnected || movCalmo() || !cartao.getClientRects().length) return null;
  const copia = cartao.cloneNode(true);
  copia.removeAttribute('id');
  copia.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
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
