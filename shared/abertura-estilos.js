// Abertura primeiro (pedido da dona, 2026-12-29; tests/abertura/): para o logo aparecer desde o primeiro instante, o CSS da
// página mora no <body>, depois da tela de abertura, e não mais no <head>. Estilo que um script acrescenta no <head> durante o
// uso (shared/emoji-icons.js, shared/my-courses.js...) ficaria então ANTES do CSS da página e perderia a disputa para ele;
// antes desta mudança ficava DEPOIS. Este arquivo, ligado logo depois do CSS da página, traz cada um desses estilos para cá,
// na ordem em que chegaram: a mesma posição na cascata de antes, então nada muda no que eles desenham.
(function () {
  var marco = document.currentScript;
  if (!marco || !marco.parentNode || typeof MutationObserver !== 'function') return;
  function ehEstilo(n){
    return n.nodeType === 1 && (n.tagName === 'STYLE' || (n.tagName === 'LINK' && /(^|\s)stylesheet(\s|$)/i.test(n.getAttribute('rel') || '')));
  }
  new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++){
      var novos = muts[i].addedNodes;
      for (var j = 0; j < novos.length; j++){
        var n = novos[j];
        if (ehEstilo(n) && n.parentNode === document.head) marco.parentNode.insertBefore(n, marco);
      }
    }
  }).observe(document.head, { childList: true });
})();
