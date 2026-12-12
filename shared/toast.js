// Notificação temporária (toast) no canto da tela -- usada em erros de
// salvamento, confirmações de ação (desafio publicado, +XP etc). Depende de
// #toast-layer existir no HTML de cada idioma (a div em si fica em cada
// index.html, só a lógica de disparo é compartilhada) e do CSS .toast
// (definido no <style> de cada idioma -- visual pode variar por marca).
//
// A posição vertical era um top fixo (18px) definido só em CSS -- mas o que
// tem no topo da tela muda de altura o tempo todo (topbar normal vs.
// breadcrumb do modo foco de lição, com ou sem os botões de Dicas/Manual, +
// um contador "Palavra X de Y"/"Exercício X de Y" cuja altura também varia
// por conteúdo), e nenhum número fixo cobria todos os casos sem ou sobrepor
// título/conteúdo real em um app, ou ficar exagerado no outro (auditoria de
// UX/UI, 2026-09, P3). Em vez de chutar um número, mede o que está de fato
// no topo da tela nesse momento e posiciona o toast logo abaixo.
function toastTopOffset(){
  const FALLBACK = 18;
  const app = document.getElementById('app');
  // No modo foco de lição, o mais baixo entre a barra de progresso e o
  // contador da etapa atual ("Palavra X de Y"/"Exercício X de Y", quando
  // existe) é o que precisa ser evitado -- nenhum dos dois sozinho cobre
  // os dois apps em todo tipo de etapa.
  const candidates = app && app.classList.contains('lesson-focus')
    ? ['.lesson-focus-bar', '.exercise-counter', '.vocab-card-counter']
    : ['.topbar', '.tabs'];
  let maxBottom = null;
  candidates.forEach(sel => {
    const el = document.querySelector(sel);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // ignora se já rolou pra fora da tela por cima (evita empurrar o toast
    // pra baixo à toa quando o header não está mais visível)
    if (rect.bottom < 0) return;
    if (maxBottom === null || rect.bottom > maxBottom) maxBottom = rect.bottom;
  });
  if (maxBottom === null) return FALLBACK;
  return Math.max(FALLBACK, Math.round(maxBottom + 12));
}

// Tempo na tela pelo tamanho do texto (antes eram 2 s fixos, curto demais para ler; etapa 2 do plano "Voz da
// Prof. Brune", 2026-10-19): 4 s no mínimo, uns 60 ms por letra, até 10 s. Passar o mouse segura o aviso.
// #toast-layer tem role="status" (aria-live) no HTML: leitor de tela anuncia cada aviso.
function toastDurationMs(msg){
  return Math.min(10000, Math.max(4000, String(msg || '').length * 60));
}

// Telas de conclusão (decisão da dona, 2026-10-29): os avisos "+N XP" não ficam por cima do título/conteúdo.
// Solução única para todos os sites e todas as telas: enquanto uma tela de conclusão está visível, aviso de XP não
// aparece (a própria tela já mostra o XP ganho, ex.: "XP ganho +12 ⭐"), e os que estavam na fila somem no instante
// em que ela abre. Os outros avisos (missão concluída, erro ao salvar...) continuam normais.
// Tela nova de conclusão: acrescentar a classe do bloco principal aqui (ou usar data-completion-screen).
const COMPLETION_SCREEN_SELECTOR = [
  '[data-completion-screen]',
  '.lesson-complete',            // Lição concluída, Ponto de verificação, Unidade e Módulo concluídos
  '.exercise-result',            // zh: lição de hanzi concluída
  '.story-complete',             // zh: história concluída
  '.expr-final',                 // Desafios: final das Expressões
  '.challenge-queue-interstitial', // Desafios: revisão/nível concluídos
  '.conj-session-result',        // Conjugação: resultado da prática
  '.cg-result',                  // Jogos da Conjugação
  '.dictation-result',           // Ditados
  '.review-complete-actions',    // Revisão: sessão concluída / fim da Revisão rápida
  '.match-complete',             // Revisão: Combinar concluído
].join(', ');

function completionScreenVisible(){
  const els = document.querySelectorAll(COMPLETION_SCREEN_SELECTOR);
  for (const el of els){ if (el.getClientRects().length) return true; }
  return false;
}

function clearXpToasts(){
  const layer = document.getElementById('toast-layer');
  if (layer) layer.querySelectorAll('.toast[data-kind="xp"]').forEach(el => el.remove());
}

// Observa a página só enquanto existe aviso de XP na tela (dura no máximo uns 10 s): quando uma tela de conclusão
// aparece, os avisos de XP somem na hora.
let xpToastObserver = null;
let xpToastCheckQueued = false;
function watchCompletionForXpToasts(){
  if (xpToastObserver || typeof MutationObserver === 'undefined') return;
  const check = () => {
    xpToastCheckQueued = false;
    const layer = document.getElementById('toast-layer');
    if (!layer || !layer.querySelector('.toast[data-kind="xp"]')){ xpToastObserver.disconnect(); xpToastObserver = null; return; }
    if (completionScreenVisible()) clearXpToasts();
  };
  xpToastObserver = new MutationObserver(() => {
    if (xpToastCheckQueued) return;
    xpToastCheckQueued = true;
    requestAnimationFrame(check);
  });
  xpToastObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
}

// opts.kind 'xp' = aviso "+N XP" (addXP): não aparece por cima de tela de conclusão (ver acima).
// opts.action = { label, onClick }: botão dentro do aviso (ex.: "Desfazer"; avaliação de Nielsen, 2026-12-09). O aviso fica
// no mínimo 8 s para dar tempo de tocar; o clique fecha o aviso e chama onClick uma vez. CSS: shared/avisos-acao.css.
function showToast(msg, opts){
  const isXp = !!(opts && opts.kind === 'xp');
  if (isXp && completionScreenVisible()) return;
  const layer = document.getElementById('toast-layer');
  if (!layer.hasAttribute('role')){ layer.setAttribute('role', 'status'); layer.setAttribute('aria-live', 'polite'); }
  layer.style.top = toastTopOffset() + 'px';
  const el = document.createElement('div');
  el.className = 'toast';
  if (isXp) el.dataset.kind = 'xp';
  el.textContent = msg;
  const action = opts && opts.action && typeof opts.action.onClick === 'function' ? opts.action : null;
  if (action){
    el.classList.add('toast-com-acao');
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'toast-acao'; btn.textContent = action.label;
    btn.addEventListener('click', () => { if (btn.disabled) return; btn.disabled = true; clearTimeout(timer); leave(); action.onClick(); });
    el.appendChild(document.createTextNode(' '));
    el.appendChild(btn);
  }
  layer.appendChild(el);
  let timer = null, removal = null;
  const leave = () => { el.classList.add('saindo'); removal = setTimeout(() => el.remove(), 300); };
  const start = (ms) => { clearTimeout(timer); timer = setTimeout(leave, ms); };
  el.addEventListener('mouseenter', () => { clearTimeout(timer); clearTimeout(removal); el.classList.remove('saindo'); });
  el.addEventListener('mouseleave', () => start(1500));
  if (action){ el.addEventListener('focusin', () => { clearTimeout(timer); }); el.addEventListener('focusout', () => start(1500)); }
  start(action ? Math.max(8000, toastDurationMs(msg)) : toastDurationMs(msg));
  if (isXp) watchCompletionForXpToasts();
}

// "+N" pequeno ao lado da barra da lição (animações, item 5; decisão da dona, 2026-11-25). Dentro da lição da trilha o aviso
// "+N XP" no topo virava uma fila de avisos (um por acerto, 4 s cada); ali ele dá lugar a este número que sobe e some em menos
// de 1 s, no ponto para onde o aluno já está olhando. Fora da lição (Revisão, Desafios...), e com "menos movimento" no aparelho
// (o número sumiria sem ser visto), continua o aviso de sempre. Devolve true quando mostrou; false = quem chamou usa o aviso.
function xpPertoDaBarra(amount){
  const app = document.getElementById('app');
  const barra = document.getElementById('step-progress-wrap');
  if (!app || !app.classList.contains('lesson-focus') || !barra) return false;
  if (typeof prefersReducedMotion === 'function' && prefersReducedMotion()) return false;
  if (typeof COMPLETION_SCREEN_SELECTOR !== 'undefined' && document.querySelector(COMPLETION_SCREEN_SELECTOR)) return false;
  const r = barra.getBoundingClientRect();
  if (!r.width || r.bottom < 0 || r.top > window.innerHeight) return false;
  document.querySelectorAll('.xp-perto-barra').forEach(e => e.remove());
  const el = document.createElement('span');
  el.className = 'xp-perto-barra';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-label', t('toast.xpGain', { amount }));
  el.textContent = `+${amount}`;
  // Preso à página (não à tela): se a tela rolar até o painel de acerto, o número acompanha a barra em vez de flutuar sobre o texto.
  el.style.left = `${Math.round(r.right + window.scrollX)}px`;
  el.style.top = `${Math.round(r.top + r.height / 2 + window.scrollY)}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
  return true;
}
