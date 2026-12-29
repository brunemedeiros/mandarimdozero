/* Menus suspensos do app (fr, zh e os próximos sites): o que todo menu feito à mão precisa e se repetia em cada peça.
   Regras: .claude/rules/menus-suspensos.md. Auditoria: docs/auditoria-menus-suspensos.md.
   - MenusSuspensos.setas(e, itens): ↑ ↓ Home End andam entre os itens visíveis (volta ao começo no fim). Devolve true se tratou a tecla.
   - MenusSuspensos.abrirAcima(caixa, gatilho, lista): se a lista não cabe embaixo (até a barra fixa de baixo do celular) e cabe em cima, marca data-abre="acima" na caixa
     (o CSS de cada menu decide como abrir para cima); senão tira a marca. Chamar logo depois de mostrar a lista.
   Só existe window.MenusSuspensos (sem let/const global, ver .claude/rules/frontend-fr-zh.md). */
(function(){
  'use strict';
  if (window.MenusSuspensos) return;
  var FOLGA = 8; // px de respiro até a borda da tela
  function visiveis(itens){
    return Array.prototype.filter.call(itens || [], function(i){ return !i.disabled && i.getAttribute('aria-disabled') !== 'true' && i.getClientRects().length > 0; });
  }
  function setas(e, itens){
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(e.key) < 0) return false;
    var lista = visiveis(itens); if (!lista.length) return false;
    e.preventDefault();
    var i = lista.indexOf(document.activeElement), n = lista.length, prox;
    if (e.key === 'Home') prox = 0;
    else if (e.key === 'End') prox = n - 1;
    else if (i < 0) prox = e.key === 'ArrowDown' ? 0 : n - 1;
    else prox = (i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    lista[prox].focus();
    return true;
  }
  // Fim da tela para um menu: o topo da barra fixa de baixo do celular, quando ela aparece (regra 2: nada escondido atrás de barra fixa;
  // 2026-12-29, o ⋯ a 70-110 px da barra abria para baixo e o último item ficava atrás dela). Na lição e no computador a barra some.
  function fimDaTela(){
    var fim = window.innerHeight, barra = document.querySelector('.bottom-nav');
    if (barra && barra.getClientRects().length && getComputedStyle(barra).position === 'fixed'){
      var topo = barra.getBoundingClientRect().top;
      if (topo > 0 && topo < fim) fim = topo;
    }
    return fim;
  }
  // Começo da tela: o pé do topo parado (🔥 ⭐ sino), que fica por cima ao rolar; abrir para cima só se a lista não entrar atrás dele.
  function inicioDaTela(){
    var topo = document.querySelector('.topbar');
    if (!topo || !topo.getClientRects().length) return 0;
    var pos = getComputedStyle(topo).position;
    if (pos !== 'sticky' && pos !== '-webkit-sticky' && pos !== 'fixed') return 0;
    var pe = topo.getBoundingClientRect().bottom;
    return pe > 0 && pe < window.innerHeight ? pe : 0;
  }
  function abrirAcima(caixa, gatilho, lista){
    if (!caixa || !gatilho || !lista) return;
    caixa.removeAttribute('data-abre');
    var r = lista.getBoundingClientRect(), g = gatilho.getBoundingClientRect();
    if (r.height === 0) return;
    var faltaEmbaixo = r.bottom > fimDaTela() - FOLGA, cabeEmCima = g.top - r.height - FOLGA >= inicioDaTela() + FOLGA;
    if (faltaEmbaixo && cabeEmCima) caixa.setAttribute('data-abre', 'acima');
  }
  // fechar(caixa): fecha um menu feito com <details> devolvendo-o ao botão em --mov-menu-fecha (150 ms, ease-in; Design System, Movimento e
  // resposta, regra 8). O `open` só sai depois da animação (classe .mov-fechando, em shared/movimento.css). "Reduzir movimento": fecha na hora.
  function fechar(caixa){
    if (!caixa || !caixa.open || caixa.classList.contains('mov-fechando')) return;
    var calmo = false;
    try { calmo = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    if (calmo){ caixa.open = false; return; }
    var ms = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mov-menu-fecha')) || 150;
    caixa.classList.add('mov-fechando');
    setTimeout(function(){ caixa.classList.remove('mov-fechando'); caixa.open = false; }, ms);
  }
  window.MenusSuspensos = { setas: setas, abrirAcima: abrirAcima, fechar: fechar };
})();
