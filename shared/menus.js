/* Menus suspensos do app (fr, zh e os próximos sites): o que todo menu feito à mão precisa e se repetia em cada peça.
   Regras: .claude/rules/menus-suspensos.md. Auditoria: docs/auditoria-menus-suspensos.md.
   - MenusSuspensos.setas(e, itens): ↑ ↓ Home End andam entre os itens visíveis (volta ao começo no fim). Devolve true se tratou a tecla.
   - MenusSuspensos.abrirAcima(caixa, gatilho, lista): se a lista não cabe embaixo e cabe em cima, marca data-abre="acima" na caixa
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
  function abrirAcima(caixa, gatilho, lista){
    if (!caixa || !gatilho || !lista) return;
    caixa.removeAttribute('data-abre');
    var r = lista.getBoundingClientRect(), g = gatilho.getBoundingClientRect();
    if (r.height === 0) return;
    var faltaEmbaixo = r.bottom > window.innerHeight - FOLGA, cabeEmCima = g.top - r.height - FOLGA >= FOLGA;
    if (faltaEmbaixo && cabeEmCima) caixa.setAttribute('data-abre', 'acima');
  }
  window.MenusSuspensos = { setas: setas, abrirAcima: abrirAcima };
})();
