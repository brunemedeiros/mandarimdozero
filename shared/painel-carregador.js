/* Carregador dos arquivos do Painel da professora e do Painel de Admin (Etapa 3 da abertura mais leve, 2026-12-12;
   docs/historico/41-abertura-mais-leve.md). A aluna nunca usa esses arquivos: eles saíram do index.html e só são baixados
   por quem é professora/admin, ao abrir o painel (ou já na abertura, no aparelho que já abriu um painel antes).

   - garantirPainel(): baixa o código (na ordem da lista abaixo) e os textos do painel (ensurePanelI18n). Devolve uma
     promessa: true quando o código chegou. Se um arquivo falhar (sem internet), a próxima chamada busca SÓ o que faltou
     (rodar o mesmo arquivo duas vezes quebraria: const/let de topo repetidos).
   - painelPronto(): código E textos já estão aqui.
   - quandoPainelPronto(fn, falhou): se ainda não está pronto, baixa e depois chama fn (devolve true). Sem internet: aviso
     e chama falhou (fn não roda, porque o código não existe). Se o código veio e só os textos falharam, fn roda assim mesmo
     uma vez (mesma regra da Etapa 5). Pronto: devolve false e não chama nada (quem chamou segue normal).
   - comPainel(fn): roda fn agora se pronto, senão depois de baixar (atalho para os pontos de entrada das abas).

   Arquivo novo de painel: entra em ARQUIVOS_PAINEL (na ordem em que precisa rodar) e NÃO no index.html; peça que a aluna
   também usa fica num arquivo que continua no index.html (ex.: shared/cartao-tipos.js). Guarda: tests/painel-carregador/. */
(function(){
  'use strict';
  var ARQUIVOS_PAINEL = [
    'admin-badges-ui', 'admin-badges', 'student-metrics', 'teacher-students-ui', 'admin-students', 'teacher-roster',
    'admin-plans-ui', 'admin-premium', 'privacy-draft', 'teacher-cards-ui', 'admin-flashcards', 'admin-class-logs',
    'google-calendar', 'notion-sync', 'teacher-materials-ui', 'admin-support-materials', 'review-bank', 'review-bank-class',
    'review-bank-import', 'painel/painel-ui', 'admin-analytics-calc', 'admin-analytics-ui', 'admin-analytics',
    'admin-overview-ui', 'admin-overview', 'admin-reminder-ui', 'admin-reminder', 'admin-panel', 'admin-notifications-ui',
    'admin-notifications', 'admin-reports-ui', 'admin-reports'
  ];
  var FLAG = 'i18n-painel'; // o mesmo aviso da Etapa 5: este aparelho já abriu um painel

  // Pasta shared/: a mesma deste arquivo.
  var BASE = (function(){
    try { var cs = document.currentScript; if (cs && cs.src) return cs.src.replace(/[^\/]*$/, ''); } catch (e) {}
    return '../shared/';
  })();

  var carregado = {};   // arquivo -> true quando rodou
  var codigo = null;    // promessa da busca em andamento
  function codigoPronto(){ return ARQUIVOS_PAINEL.every(function(n){ return carregado[n]; }); }

  function carregarCodigo(){
    if (codigoPronto()) return Promise.resolve(true);
    if (codigo) return codigo;
    codigo = new Promise(function(resolve){
      var falta = ARQUIVOS_PAINEL.filter(function(n){ return !carregado[n]; });
      var resta = falta.length;
      var fim = function(){ if (--resta > 0) return; codigo = null; resolve(codigoPronto()); };
      falta.forEach(function(n){
        try {
          var s = document.createElement('script');
          s.src = BASE + n + '.js';
          s.async = false; // roda na ordem da lista, como no index.html
          s.onload = function(){ carregado[n] = true; fim(); };
          s.onerror = function(){ if (s.parentNode) s.parentNode.removeChild(s); fim(); };
          (document.head || document.documentElement).appendChild(s);
        } catch (e) { fim(); }
      });
    });
    return codigo;
  }

  function textosProntos(){ return typeof window.panelI18nReady !== 'function' || window.panelI18nReady(); }

  function garantirPainel(){
    try { window.localStorage.setItem(FLAG, '1'); } catch (e) {}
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

  function quandoPainelPronto(fn, falhou){
    if (painelPronto()) return false;
    garantirPainel().then(function(ok){
      if (!ok){ avisoFalha(); if (falhou) falhou(); return; }
      var rodar = function(){
        try { fn(); } catch (e) { setTimeout(function(){ throw e; }, 0); } // erro de tela continua aparecendo no console
      };
      // Código aqui; textos ainda não (falharam): whenPanelI18nReady roda fn uma vez assim mesmo.
      if (textosProntos() || typeof window.whenPanelI18nReady !== 'function' || !window.whenPanelI18nReady(rodar)) rodar();
    });
    return true;
  }

  function comPainel(fn){
    if (painelPronto()) return fn();
    quandoPainelPronto(fn);
  }

  // Volta do login do Google Agenda/Notion (?gcal=... / ?notion=...): o código de confirmação sai do endereço JÁ (como
  // antes, achado A5 da auditoria) e fica guardado para google-calendar.js/notion-sync.js lerem quando chegarem.
  try {
    if (/[?&](gcal|notion)=/.test(location.search)){
      window.__OAUTH_HREF = location.href;
      var u = new URL(location.href);
      ['gcal', 'notion', 'c'].forEach(function(k){ u.searchParams.delete(k); });
      history.replaceState(history.state, '', u.toString());
    }
  } catch (e) {}

  // Aparelho que já abriu um painel (ou voltando do Google/Notion): busca o código logo depois que a página montou
  // (DOMContentLoaded: todos os <script> do index.html já rodaram, então a ordem continua a mesma de antes).
  var adiantar = false;
  try { adiantar = window.localStorage.getItem(FLAG) === '1' || !!window.__OAUTH_HREF; } catch (e) { adiantar = !!window.__OAUTH_HREF; }
  if (adiantar){
    var ir = function(){ carregarCodigo(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ir); else ir();
  }

  window.ARQUIVOS_PAINEL = ARQUIVOS_PAINEL.slice();
  window.garantirPainel = garantirPainel;
  window.painelPronto = painelPronto;
  window.quandoPainelPronto = quandoPainelPronto;
  window.comPainel = comPainel;
})();
