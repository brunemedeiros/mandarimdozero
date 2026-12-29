// ---------- Gaveta de compartilhar (decisão da autora, 2026-12-17/19; plano em docs/seo/plano-app.md, "Depois da Etapa G") ----------
// Uma gaveta só para todo botão de compartilhar dos sites (fr, zh, pt e futuros): no celular sobe do rodapé, no computador vira uma
// janelinha no meio. Quatro opções: WhatsApp (abre o WhatsApp com a mensagem pronta), Copiar link, QR code (mostra o código na própria
// gaveta, a biblioteca shared/vendor/qrcode-generator.js só carrega quando a pessoa toca) e Mais opções (o compartilhar do aparelho; some
// quando o navegador não tem). Nada é enviado antes do toque. Tudo grátis. Sem janela de novidades (decisão da autora, 2026-12-19).
// Visual aprovado pela autora (2026-12-19, desenho da prévia): só o WhatsApp tem fundo cheio (verde); Copiar link, QR code e Mais opções
// têm fundo claro e o ícone na cor do site (var(--brand-fill): azul no fr, vermelho no zh, verde no pt).
// É um <dialog> aberto com showModal(): fica por cima de qualquer outra janela, inclusive das janelas <dialog> do Painel.
// API: window.Compartilhar.abrir({ url, texto, titulo }) -> Promise (resolve ao fechar). `url` pode ser uma função que devolve uma
// Promise com o link (ex.: convite de amigos, que busca o link no banco). `texto` é a mensagem do WhatsApp (se não tiver o link, ele
// vai no fim). `titulo` aparece no cartão do link e no compartilhar do aparelho.
// window.Compartilhar.botaoHTML(attrs, classe) devolve o botão "Compartilhar" padrão (só o HTML; quem usa liga o clique).
// O link da agenda (Minhas aulas) NÃO usa a gaveta: é pessoal (dá acesso às aulas da aluna); lá continua só "Copiar".
// Depende de: shared/i18n (t), showToast. CSS em shared/compartilhar.css. Teste: tests/compartilhar/.

(function(){
  if (window.Compartilhar) return;

  function tr(k){ return typeof t === 'function' ? t(k) : k; }
  function esc(s){
    return typeof escapeHTML === 'function' ? escapeHTML(String(s))
      : String(s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function avisar(msg){ if (typeof showToast === 'function') showToast(msg); }
  function reduzido(){ try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  var ICONES = {
    whats: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.4 4.8 5-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.3Z"/></svg>',
    copiar: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>',
    qr: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 3h8v8H3V3Zm2 2v4h4V5H5Zm8-2h8v8h-8V3Zm2 2v4h4V5h-4ZM3 13h8v8H3v-8Zm2 2v4h4v-4H5Zm8-2h3v3h-3v-3Zm5 0h3v3h-3v-3Zm-5 5h3v3h-3v-3Zm5 3v-3h3v3h-3Z"/></svg>',
    mais: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  };

  function carregarQr(){
    if (typeof window.qrcode === 'function') return Promise.resolve();
    return new Promise(function(resolve, reject){
      var sc = document.createElement('script');
      sc.src = '../shared/vendor/qrcode-generator.js'; // MIT, Kazuhiko Arase (cabeçalho do arquivo)
      sc.onload = resolve; sc.onerror = reject;
      document.head.appendChild(sc);
    });
  }

  function iconeDoSite(){
    var l = document.querySelector('link[rel="apple-touch-icon"]') || document.querySelector('link[rel="icon"]');
    return l ? l.href : '';
  }
  function enderecoCurto(url){
    try { var u = new URL(url, location.href); return (u.host + u.pathname).replace(/\/$/, ''); } catch (e) { return url; }
  }
  function mensagemWhats(texto, url){
    var tx = String(texto || '').trim();
    if (!tx) return url;
    return tx.indexOf(url) >= 0 ? tx : tx + ' ' + url;
  }
  function textoSemLink(texto, url){ return String(texto || '').split(url).join('').replace(/\s+/g, ' ').trim(); }

  // Link comprido demais (ex.: "Exportar cartões", que leva os cartões dentro do link) não cabe num QR code que a câmera leia: o botão some.
  var QR_MAX = 1000;
  var aberta = null;

  function montar(op, url){
    var d = document.createElement('dialog');
    d.className = 'cmp-gaveta';
    d.id = 'cmp-gaveta';
    d.setAttribute('aria-labelledby', 'cmp-titulo');
    var temMais = typeof navigator.share === 'function';
    var icone = iconeDoSite();
    var titulo = op.titulo || tr('share.title');
    d.innerHTML = '<div class="cmp-alca" data-cmp-alca aria-hidden="true"><i></i></div>'
      + '<h2 id="cmp-titulo" class="cmp-titulo">' + esc(tr('share.title')) + '</h2>'
      + '<div class="cmp-link">' + (icone ? '<img src="' + esc(icone) + '" alt="" width="44" height="44">' : '')
      + '<div><b>' + esc(titulo) + '</b><span>' + esc(enderecoCurto(url)) + '</span></div></div>'
      + '<div class="cmp-opcoes" role="group" aria-label="' + esc(tr('share.title')) + '">'
      + '<a class="cmp-op cmp-op-whats" data-cmp="whats" href="https://wa.me/?text=' + encodeURIComponent(mensagemWhats(op.texto, url)) + '" target="_blank" rel="noopener">'
      + '<span class="cmp-bola">' + ICONES.whats + '</span>' + esc(tr('share.whatsapp')) + '</a>'
      + '<button type="button" class="cmp-op" data-cmp="copiar"><span class="cmp-bola">' + ICONES.copiar + '</span>' + esc(tr('share.copy')) + '</button>'
      + (url.length <= QR_MAX ? '<button type="button" class="cmp-op" data-cmp="qr" aria-expanded="false" aria-controls="cmp-qr"><span class="cmp-bola">' + ICONES.qr + '</span>' + esc(tr('share.qr')) + '</button>' : '')
      + (temMais ? '<button type="button" class="cmp-op" data-cmp="mais"><span class="cmp-bola">' + ICONES.mais + '</span>' + esc(tr('share.more')) + '</button>' : '')
      + '</div>'
      + '<div class="cmp-qr" id="cmp-qr" hidden></div>'
      + '<button type="button" class="cmp-cancelar" data-cmp="fechar">' + esc(tr('share.cancel')) + '</button>';
    return d;
  }

  // Quando o navegador não deixa copiar sozinho (navegador antigo, site aberto por dentro do Instagram ou do Facebook): a gaveta continua
  // aberta, o link aparece inteiro num campo já selecionado e uma frase diz o que fazer (opção B da autora, 2026-12-24; antes era a
  // caixinha do navegador, window.prompt). No celular a frase fala em segurar o dedo; no computador, em Ctrl+C.
  function copiarAMao(d, url){
    var box = d.querySelector('#cmp-copiar');
    if (!box){
      var toque = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      box = document.createElement('div');
      box.id = 'cmp-copiar';
      box.className = 'cmp-copiar';
      box.innerHTML = '<input id="cmp-copiar-campo" class="cmp-copiar-campo" type="text" readonly aria-label="' + esc(tr('share.copy')) + '" aria-describedby="cmp-copiar-aviso">'
        + '<p id="cmp-copiar-aviso" class="cmp-copiar-aviso" role="status">' + esc(tr(toque ? 'share.copyManualTouch' : 'share.copyManualKeys')) + '</p>';
      var linha = d.querySelector('.cmp-link');
      if (linha){ linha.parentNode.insertBefore(box, linha); linha.hidden = true; }
      else d.insertBefore(box, d.querySelector('.cmp-opcoes'));
      var campo0 = box.querySelector('input');
      campo0.value = url;
      campo0.addEventListener('focus', function(){ try { campo0.setSelectionRange(0, campo0.value.length); } catch (e) {} });
    }
    var campo = box.querySelector('input');
    try { campo.focus({ preventScroll: true }); campo.select(); campo.setSelectionRange(0, campo.value.length); } catch (e) {}
  }

  async function abrir(op){
    op = op || {};
    if (aberta && aberta.isConnected && aberta.open) return;
    var url = op.url;
    if (typeof url === 'function'){
      try { url = await url(); } catch (e) { url = null; }
    }
    if (!url){ avisar(tr('share.noLink')); return; }
    var antes = document.activeElement;
    var d = montar(op, url);
    document.body.appendChild(d);
    aberta = d;
    return new Promise(function(resolve){
      var fechando = false;
      function fechar(){
        if (fechando) return;
        fechando = true;
        var fim = function(){
          try { if (d.open) d.close(); } catch (e) {}
          if (d.parentNode) d.parentNode.removeChild(d);
          aberta = null;
          try { if (antes && antes.isConnected && antes.focus) antes.focus({ preventScroll: true }); } catch (e) {}
          resolve();
        };
        if (reduzido()) fim();
        else { d.classList.add('cmp-saindo'); setTimeout(fim, 150); }
      }
      d.addEventListener('cancel', function(e){ e.preventDefault(); fechar(); });   // Esc
      // Fechada por outro caminho (ex.: outra tela chamou close()): limpa do mesmo jeito.
      d.addEventListener('close', function(){ if (!fechando){ fechando = true; if (d.parentNode) d.parentNode.removeChild(d); aberta = null; resolve(); } });
      // Tocar fora: o clique cai no próprio <dialog> (no fundo escuro), fora da caixa desenhada.
      d.addEventListener('click', function(e){
        if (e.target === d){
          var r = d.getBoundingClientRect();
          var dentro = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
          if (!dentro) fechar();
        }
      });
      d.addEventListener('click', async function(e){
        var b = e.target.closest('[data-cmp]');
        if (!b) return;
        var qual = b.getAttribute('data-cmp');
        if (qual === 'fechar') fechar();
        else if (qual === 'whats') setTimeout(fechar, 0);   // o link abre o WhatsApp em outra aba/app
        else if (qual === 'copiar'){
          try { await navigator.clipboard.writeText(url); avisar(tr('share.copied')); fechar(); }
          catch (err) { copiarAMao(d, url); }
        } else if (qual === 'qr'){
          var box = d.querySelector('#cmp-qr');
          if (!box.hidden){ box.hidden = true; b.setAttribute('aria-expanded', 'false'); return; }
          try { await carregarQr(); } catch (err) { avisar(tr('share.qrError')); return; }
          if (!box.firstChild){
            var qr = window.qrcode(0, 'M');
            qr.addData(url);
            qr.make();
            box.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true, alt: tr('share.qrAlt') })
              + '<small>' + esc(tr('share.qrHint')) + '</small>';
          }
          box.hidden = false;
          b.setAttribute('aria-expanded', 'true');
        } else if (qual === 'mais'){
          try {
            await navigator.share({ title: op.titulo || tr('share.title'), text: textoSemLink(op.texto, url), url: url });
            fechar();
          } catch (err) { /* cancelado: a gaveta fica aberta */ }
        }
      });
      // Setas entre as opções (regra 3 de .claude/rules/menus-suspensos.md; peça comum MenusSuspensos.setas).
      d.querySelector('.cmp-opcoes').addEventListener('keydown', function(e){
        if (!window.MenusSuspensos) return;
        var itens = [].slice.call(d.querySelectorAll('.cmp-op'));
        var tecla = e.key === 'ArrowRight' ? 'ArrowDown' : e.key === 'ArrowLeft' ? 'ArrowUp' : e.key;
        if (tecla === e.key && ['ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(tecla) < 0) return;
        var falso = { key: tecla, preventDefault: function(){ e.preventDefault(); } };
        window.MenusSuspensos.setas(falso, itens);
      });
      // Arrastar a alça para baixo fecha (celular).
      var alca = d.querySelector('[data-cmp-alca]'), y0 = null;
      alca.addEventListener('pointerdown', function(e){ y0 = e.clientY; try { alca.setPointerCapture(e.pointerId); } catch (err) {} });
      alca.addEventListener('pointermove', function(e){
        if (y0 == null) return;
        var dy = Math.max(0, e.clientY - y0);
        d.style.transform = dy ? 'translateY(' + dy + 'px)' : '';
      });
      alca.addEventListener('pointerup', function(e){
        if (y0 == null) return;
        var dy = e.clientY - y0; y0 = null;
        d.style.transform = '';
        if (dy > 60) fechar();
      });
      d.showModal();
      try { d.querySelector('.cmp-op').focus({ preventScroll: true }); } catch (e) {}
    });
  }

  function botaoHTML(attrs, classe){
    return '<button type="button" class="' + esc(classe || '') + '" ' + (attrs || '') + '>' + esc(tr('share.button')) + '</button>';
  }

  window.Compartilhar = { abrir: abrir, botaoHTML: botaoHTML, QR_MAX: QR_MAX, _mensagemWhats: mensagemWhats, _textoSemLink: textoSemLink };
})();
