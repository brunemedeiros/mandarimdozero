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
const MOV_LUZ_MS = 1900;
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
// Páginas que entram em cascata (as de "chegar e olhar"; telas de exercício e Configurações ficam como estão).
const MOV_CASCATA_ABAS = ['path', 'review', 'progress', 'teacher-panel', 'student-panel'];
function movCascataAba(aba, raiz){
  if (MOV_CASCATA_ABAS.includes(aba)) movCascataPrimeiraVez('aba:' + aba, raiz);
}
function movCascataPrimeiraVez(chave, raiz){
  if (!raiz || MOV_CASCATA_VISTAS.has(chave)) return;
  MOV_CASCATA_VISTAS.add(chave);
  // Um quadro de espera (roda antes de a tela ser pintada: nada aparece e some). Painel que ainda está carregando (só a rodinha): vigia a página por até 1,5 s e anima
  // no instante em que o conteúdo chega (o vigia roda antes de a tela ser pintada, então nada pisca).
  requestAnimationFrame(() => {
    if (movCascata(raiz) || typeof MutationObserver !== 'function') return;
    const obs = new MutationObserver(() => {
      if (raiz.classList.contains('view') && !raiz.classList.contains('active')){ obs.disconnect(); return; }
      if (movCascata(raiz)) obs.disconnect();
    });
    obs.observe(raiz, { childList: true, subtree: true });
    setTimeout(() => obs.disconnect(), 1500);
  });
}

/* ---------- 3. Números que contam subindo (telas de fim e placar do Modo aula) ----------
   O número continua no texto da página (leitor de tela, cópia e testes leem o valor final na hora); o que conta subindo
   é só o desenho, por um contador de CSS (.mov-num em movimento.css). Só número inteiro simples ("24", "+35 XP", "92%",
   "8/10"); número com milhar ou decimal fica parado. Navegador sem @property mostra o valor final direto. */
const MOV_CONTAR_SEL = '.lesson-complete-stats .lc-stat-value, .rb-class .rb-score';
function movEmbrulharNumero(el, ordem){
  if (!el || el.dataset.movContado) return;
  el.dataset.movContado = '1';
  if (el.children.length) return; // só texto puro
  const m = /^(\D*?)(\d{1,6})(?![.,]\d)(\D.*)?$/s.exec(el.textContent);
  if (!m) return;
  const n = Number(m[2]);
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
