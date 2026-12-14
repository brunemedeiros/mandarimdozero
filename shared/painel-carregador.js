/* Carregador dos arquivos do Painel da professora e do Painel de Admin (Etapa 3 da abertura mais leve, 2026-12-12;
   docs/historico/41-abertura-mais-leve.md). A aluna nunca usa esses arquivos: eles saíram do index.html (lista em
   shared/painel-arquivos.js, carregado antes deste) e só são baixados por quem é professora/admin, ao abrir o painel (ou já
   na abertura, no aparelho onde uma professora/admin entrou por último).

   - garantirPainel(): baixa o código (na ordem da lista) e os textos do painel (ensurePanelI18n). Devolve uma promessa:
     true quando o código chegou. Arquivo que falhar (sem internet) ou demorar mais de 20 s: false, e a próxima chamada
     busca SÓ o que faltou (rodar o mesmo arquivo duas vezes quebraria: const/let de topo repetidos).
   - painelPronto(): código E textos já estão aqui.
   - quandoPainelPronto(fn, falhou): se ainda não está pronto, baixa e depois chama fn (devolve true). Sem internet: aviso
     e chama falhou (fn não roda, porque o código não existe). Se o código veio e só os textos falharam, fn roda assim mesmo
     uma vez (mesma regra da Etapa 5). Pronto: devolve false e não chama nada (quem chamou segue normal).
   - comPainel(fn, aba): roda fn agora se pronto; senão baixa e roda depois, uma vez só (vale o último pedido) e só se a
     aba `aba` ainda estiver aberta. Conta sem papel de professora/admin não baixa nada.

   Peça que a aluna também usa fica num arquivo que continua no index.html (ex.: shared/cartao-tipos.js).
   Guardas: tests/i18n-painel/ (navegador) e tests/oauth-confirmar/ (volta do Google/Notion). */
(function(){
  'use strict';
  var ARQUIVOS_PAINEL = (window.ARQUIVOS_PAINEL || []).slice();
  var FLAG = 'i18n-painel'; // o mesmo aviso da Etapa 5: neste aparelho entrou uma professora/admin
  var LIMITE_MS = 20000;

  // Pasta shared/: a mesma deste arquivo.
  var BASE = (function(){
    try { var cs = document.currentScript; if (cs && cs.src) return cs.src.replace(/[^\/]*$/, ''); } catch (e) {}
    return '../shared/';
  })();

  var carregado = {};   // arquivo -> true quando rodou
  var emVoo = {};       // arquivo -> promessa enquanto baixa (nunca injeta o mesmo arquivo duas vezes ao mesmo tempo)
  function codigoPronto(){ return ARQUIVOS_PAINEL.every(function(n){ return carregado[n]; }); }

  function carregarArquivo(n){
    if (carregado[n]) return Promise.resolve(true);
    if (emVoo[n]) return emVoo[n];
    emVoo[n] = new Promise(function(resolve){
      try {
        var s = document.createElement('script');
        s.src = BASE + n + '.js';
        s.async = false; // roda na ordem da lista, como no index.html
        s.onload = function(){ carregado[n] = true; delete emVoo[n]; resolve(true); };
        s.onerror = function(){ delete emVoo[n]; if (s.parentNode) s.parentNode.removeChild(s); resolve(false); };
        (document.head || document.documentElement).appendChild(s);
      } catch (e) { delete emVoo[n]; resolve(false); }
    });
    return emVoo[n];
  }

  function carregarCodigo(){
    if (codigoPronto()) return Promise.resolve(true);
    var todos = Promise.all(ARQUIVOS_PAINEL.map(carregarArquivo)).then(codigoPronto);
    // Rede presa (portal de Wi-Fi, conexão parada): depois de 20 s responde "não deu"; quem chamou destrava e o próximo
    // pedido espera os mesmos arquivos (os que ainda estão a caminho não são injetados de novo).
    var limite = new Promise(function(resolve){ setTimeout(function(){ resolve(false); }, LIMITE_MS); });
    return Promise.race([todos, limite]);
  }

  function textosProntos(){ return typeof window.panelI18nReady !== 'function' || window.panelI18nReady(); }

  function garantirPainel(){
    var textos = typeof window.ensurePanelI18n === 'function' ? window.ensurePanelI18n() : Promise.resolve(true);
    return Promise.all([carregarCodigo(), textos]).then(function(r){ return r[0]; });
  }

  function painelPronto(){ return codigoPronto() && textosProntos(); }

  function avisoFalha(){
    var msg = typeof window.t === 'function' ? window.t('painel.loadFailed') : '';
    if (!msg || msg === 'painel.loadFailed'){
      var en = /^en/.test(document.documentElement.lang || '');
      msg = en ? "Couldn't open the panel. Check your connection and try again." : 'Não foi possível abrir o painel. Confira a internet e tente de novo.';
    }
    if (typeof window.showToast === 'function') window.showToast(msg); else console.error(msg);
  }

  function rodar(fn){
    try { fn(); } catch (e) { setTimeout(function(){ throw e; }, 0); } // erro de tela continua aparecendo no console
  }

  function quandoPainelPronto(fn, falhou){
    if (painelPronto()) return false;
    garantirPainel().then(function(ok){
      if (!ok){ avisoFalha(); if (falhou) falhou(); return; }
      var r = function(){ rodar(fn); };
      // Código aqui; textos ainda não (falharam): whenPanelI18nReady roda fn uma vez assim mesmo.
      if (textosProntos() || typeof window.whenPanelI18nReady !== 'function' || !window.whenPanelI18nReady(r)) r();
    });
    return true;
  }

  // Sem papel de professora/admin (permissões já lidas): não baixa nada. Permissões ainda não lidas: deixa baixar
  // (quem decide o que mostrar é a própria tela, como antes).
  function semPapel(){
    try {
      if (typeof MY_PERMISSIONS === 'undefined' || !MY_PERMISSIONS) return false; // eslint-disable-line no-undef
      return typeof window.isTeacherUser === 'function' && !window.isTeacherUser();
    } catch (e) { return false; }
  }

  var pedidoCom = null; // último pedido de comPainel enquanto espera (uma espera só)
  function comPainel(fn, aba){
    if (painelPronto()) return fn();
    if (semPapel()) return;
    var esperando = !!pedidoCom;
    pedidoCom = { fn: fn, aba: aba };
    if (esperando) return;
    var concluir = function(){
      var p = pedidoCom; pedidoCom = null;
      if (!p) return;
      var app = document.getElementById('app');
      if (p.aba && app && app.dataset.activeTab && app.dataset.activeTab !== p.aba) return; // a pessoa já foi para outra aba
      rodar(p.fn);
    };
    quandoPainelPronto(concluir, function(){ pedidoCom = null; });
  }

  // Marca do aparelho: liga quando a conta aberta é professora/admin e desliga quando não é (ou ao sair da conta), para
  // um celular emprestado não continuar baixando o painel. Chamada por shared/permissions.js e shared/auth.js.
  function marcarAparelho(ligar){
    try { if (ligar) window.localStorage.setItem(FLAG, '1'); else window.localStorage.removeItem(FLAG); } catch (e) {}
  }

  // Volta do login do Google Agenda/Notion (?gcal=... / ?notion=...): o código de confirmação sai do endereço JÁ (como
  // antes, achado A5 da auditoria) e fica guardado (só esses parâmetros) para google-calendar.js/notion-sync.js lerem
  // quando chegarem; eles apagam o guardado depois de ler.
  try {
    if (/[?&](gcal|notion)=/.test(location.search)){
      var u = new URL(location.href), guardar = new URL(location.origin + location.pathname);
      ['gcal', 'notion'].forEach(function(k){
        var v = u.searchParams.get(k);
        if (v === null) return;
        guardar.searchParams.set(k, v);
        u.searchParams.delete(k);
        if (v === 'confirmar' && u.searchParams.has('c')){ guardar.searchParams.set('c', u.searchParams.get('c')); u.searchParams.delete('c'); }
      });
      window.__OAUTH_HREF = guardar.toString();
      history.replaceState(history.state, '', u.toString());
    }
  } catch (e) {}

  // Aparelho de professora/admin (ou voltando do Google/Notion): busca o código logo depois que a página montou
  // (DOMContentLoaded: todos os <script> do index.html já rodaram, então a ordem continua a mesma de antes).
  var adiantar = false;
  try { adiantar = window.localStorage.getItem(FLAG) === '1' || !!window.__OAUTH_HREF; } catch (e) { adiantar = !!window.__OAUTH_HREF; }
  if (adiantar){
    var ir = function(){ carregarCodigo(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ir); else ir();
  }

  // Um arquivo avulso (lista ARQUIVOS_SOB_DEMANDA de shared/painel-arquivos.js), com o mesmo limite de 20 s e sem nunca
  // rodar o mesmo arquivo duas vezes. Devolve uma promessa: true quando o arquivo rodou.
  function carregarAvulso(n){
    if ((window.ARQUIVOS_SOB_DEMANDA || []).indexOf(n) < 0) return Promise.resolve(false);
    var limite = new Promise(function(resolve){ setTimeout(function(){ resolve(false); }, LIMITE_MS); });
    return Promise.race([carregarArquivo(n), limite]);
  }

  window.garantirPainel = garantirPainel;
  window.painelPronto = painelPronto;
  window.quandoPainelPronto = quandoPainelPronto;
  window.comPainel = comPainel;
  window.marcarAparelhoPainel = marcarAparelho;
  window.carregarArquivoAvulso = carregarAvulso;
})();
