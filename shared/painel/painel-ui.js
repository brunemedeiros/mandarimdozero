/* Comportamento das peças interativas do Design System do painel (Seleção, Popover, Redimensionável, Questionário, Aviso,
   Menu de navegação, Barra de menus, Menu de ações, Rolagem de mensagens, Código de dígitos, Janela, Janela de alerta, Anexos).
   JavaScript puro, sem dependências. Tudo fica dentro de uma função: só existe window.PainelUI (nada de let/const global,
   para não colidir com o app, ver .claude/rules/frontend-fr-zh.md). Texto vindo de fora entra sempre por textContent.
   Carregar DEPOIS do CSS do painel. Os eventos são delegados no document, então peças criadas depois também funcionam.
   O que cada peça espera no HTML está no guia: shared/painel/guia-de-estilo.html. */
(function(){
  'use strict';
  if (window.PainelUI) return;

  var ABERTOS = 'details.p-selecao[open], details.p-popover[open], details.p-data[open], details.p-menu[open], .p-menunav details[open], .p-barramenus details[open]';

  /* ---------- Seleção e Popover: fechar com Esc e com clique fora ---------- */
  document.addEventListener('click', function(e){
    document.querySelectorAll(ABERTOS).forEach(function(d){ if (!d.contains(e.target)) fecharAberto(d, false); });
  });
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Escape') return;
    document.querySelectorAll(ABERTOS).forEach(function(d){
      if (d.matches(MENU)){ menuFechar(d, d.contains(document.activeElement) || !!(d._menu && d._menu.folha)); return; }
      var tinhaFoco = d.contains(document.activeElement);
      d.open = false;
      if (tinhaFoco){ var s = d.querySelector('summary'); if (s) s.focus(); }
    });
  });

  /* ---------- Seleção: trocar o texto do gatilho ao escolher ---------- */
  document.addEventListener('change', function(e){
    var inp = e.target;
    if (!inp.matches || !inp.matches('details.p-selecao input[type="radio"]')) return;
    var d = inp.closest('details'), rotulo = inp.closest('label'), s = d.querySelector('summary');
    s.textContent = rotulo.textContent.trim();
    d.open = false;
    s.focus();
    d.dispatchEvent(new CustomEvent('p-selecao:mudou', { bubbles: true, detail: { valor: inp.value, rotulo: s.textContent } }));
  });

  /* ---------- Redimensionável: arrastar a alça ou usar o teclado ---------- */
  function limites(alca){ var m = parseFloat(alca.getAttribute('data-min')); if (!(m > 0 && m < 50)) m = 20; return [m / 100, 1 - m / 100]; }
  function emColuna(alca){ return alca.parentElement.getAttribute('data-direcao') === 'coluna'; }
  function tamanho(el, col){ var r = el.getBoundingClientRect(); return col ? r.height : r.width; }
  // Define a fatia do painel anterior dentro do par (anterior + seguinte); o resto do contêiner não muda.
  function definir(alca, fatia){
    var a = alca.previousElementSibling, b = alca.nextElementSibling; if (!a || !b) return;
    var col = emColuna(alca), lim = limites(alca);
    var soma = tamanho(a, col) + tamanho(b, col), total = tamanho(alca.parentElement, col) || soma;
    var f = Math.max(lim[0], Math.min(lim[1], fatia)), par = soma / total * 100;
    a.style.flex = '1 1 ' + (f * par) + '%'; b.style.flex = '1 1 ' + ((1 - f) * par) + '%';
    alca.setAttribute('aria-valuenow', String(Math.round(f * 100)));
    alca.dispatchEvent(new CustomEvent('p-redimensionou', { bubbles: true, detail: { fatia: f } }));
  }
  function fatiaAtual(alca){
    var a = alca.previousElementSibling, b = alca.nextElementSibling, col = emColuna(alca);
    return tamanho(a, col) / ((tamanho(a, col) + tamanho(b, col)) || 1);
  }
  document.addEventListener('pointerdown', function(e){
    var alca = e.target.closest && e.target.closest('.p-alca'); if (!alca || !alca.previousElementSibling || !alca.nextElementSibling) return;
    e.preventDefault();
    var cont = alca.parentElement, col = emColuna(alca), a = alca.previousElementSibling, b = alca.nextElementSibling;
    var iniA = tamanho(a, col), soma = iniA + tamanho(b, col), ini = col ? e.clientY : e.clientX;
    alca.classList.add('p-arrastando'); cont.classList.add('p-arrastando');
    try { alca.setPointerCapture(e.pointerId); } catch (x) {}
    function mover(ev){ definir(alca, (iniA + (col ? ev.clientY : ev.clientX) - ini) / soma); }
    function soltar(){
      alca.removeEventListener('pointermove', mover); alca.removeEventListener('pointerup', soltar); alca.removeEventListener('pointercancel', soltar);
      alca.classList.remove('p-arrastando'); cont.classList.remove('p-arrastando');
    }
    alca.addEventListener('pointermove', mover); alca.addEventListener('pointerup', soltar); alca.addEventListener('pointercancel', soltar);
  });
  document.addEventListener('keydown', function(e){
    var alca = e.target.closest && e.target.closest('.p-alca'); if (!alca) return;
    var col = emColuna(alca), menos = col ? 'ArrowUp' : 'ArrowLeft', mais = col ? 'ArrowDown' : 'ArrowRight', f = fatiaAtual(alca), lim = limites(alca);
    if (e.key === menos) f -= 0.05; else if (e.key === mais) f += 0.05; else if (e.key === 'Home') f = lim[0]; else if (e.key === 'End') f = lim[1]; else return;
    e.preventDefault(); definir(alca, f);
  });

  /* ---------- Questionário em passos ---------- */
  var LETRAS = 'ABCDEFGHIJ';
  function respondido(passo){
    var campos = passo.querySelectorAll('input, textarea');
    for (var i = 0; i < campos.length; i++){
      var c = campos[i];
      if ((c.type === 'radio' || c.type === 'checkbox') ? c.checked : c.value.trim() !== '') return true;
    }
    return false;
  }
  function valores(passo){
    var out = [], campos = passo.querySelectorAll('input, textarea');
    campos.forEach(function(c){
      if (c.type === 'radio' || c.type === 'checkbox'){ if (c.checked) out.push(c.value); }
      else if (c.value.trim() !== '') out.push(c.value.trim());
    });
    return out;
  }
  function mostrar(f){
    var passos = f._passos, i = f._i, passo = passos[i], ultimo = i === passos.length - 1;
    passos.forEach(function(p, j){ p.hidden = j !== i; });
    f.querySelector('.p-contador').textContent = 'Pergunta ' + (i + 1) + ' de ' + passos.length;
    f.querySelector('[data-p-anterior]').disabled = i === 0;
    var pular = f.querySelector('[data-p-pular]'); pular.hidden = !passo.hasAttribute('data-pular');
    var prox = f.querySelector('[data-p-proximo]');
    prox.textContent = ultimo ? (f.getAttribute('data-rotulo-fim') || 'Concluir') : 'Próxima';
    prox.disabled = passo.hasAttribute('data-obrigatorio') && !respondido(passo);
  }
  function iniciarQuestionario(f){
    if (f._passos) return;
    f._passos = Array.prototype.slice.call(f.querySelectorAll('.p-passo')); f._i = 0;
    f._passos.forEach(function(p){
      p.querySelectorAll('.p-opcao').forEach(function(o, k){
        if (!o.querySelector('.p-letra')){ var l = document.createElement('span'); l.className = 'p-letra'; l.setAttribute('aria-hidden', 'true'); l.textContent = LETRAS.charAt(k); o.appendChild(l); }
      });
    });
    mostrar(f);
  }
  function concluir(f){
    var respostas = {};
    f._passos.forEach(function(p, j){ respostas[p.getAttribute('data-id') || String(j + 1)] = valores(p); });
    f._passos.forEach(function(p){ p.hidden = true; });
    f.querySelector('.p-contador').hidden = true; f.querySelector('.p-rodape').hidden = true;
    var fim = f.querySelector('.p-fim'); if (fim) fim.hidden = false;
    f.dispatchEvent(new CustomEvent('p-questionario:fim', { bubbles: true, detail: { respostas: respostas } }));
  }
  document.addEventListener('click', function(e){
    var f = e.target.closest && e.target.closest('form.p-questionario'); if (!f) return;
    iniciarQuestionario(f);
    if (e.target.closest('[data-p-anterior]') && f._i > 0){ f._i--; mostrar(f); }
    else if (e.target.closest('[data-p-pular]')){ if (f._i < f._passos.length - 1){ f._i++; mostrar(f); } else concluir(f); }
    else if (e.target.closest('[data-p-proximo]')){ if (f._i < f._passos.length - 1){ f._i++; mostrar(f); } else concluir(f); }
  });
  document.addEventListener('input', function(e){
    var f = e.target.closest && e.target.closest('form.p-questionario'); if (!f || !f._passos) return;
    mostrar(f);
  });
  document.addEventListener('submit', function(e){ if (e.target.matches && e.target.matches('form.p-questionario')) e.preventDefault(); });

  /* ---------- Menu de ações: abre para cima quando não cabe embaixo (regra 2 de .claude/rules/menus-suspensos.md) ---------- */
  var FOLGA = 8; // px de respiro até a borda da tela
  function posicionarMenu(d){
    var lista = d.querySelector(':scope > .p-menu-lista'); if (!lista) return;
    d.removeAttribute('data-abre');
    var r = lista.getBoundingClientRect(), gatilho = d.querySelector(':scope > summary').getBoundingClientRect();
    var faltaEmbaixo = r.bottom > window.innerHeight - FOLGA, cabeEmCima = gatilho.top - r.height - FOLGA >= FOLGA;
    if (faltaEmbaixo && cabeEmCima) d.setAttribute('data-abre', 'acima');
  }

  /* ---------- Menu de ações e Balão com conteúdo (details.p-menu, details.p-popover): mola, pontinha e folha no celular ----------
     Escolhas da autora (2026-12-28, docs/paineis-baloes/lista.md): cresce a partir do botão com a mola de --mov-balao, com pontinha; até 600 px
     é uma folha que sobe de baixo. A lista vai para a camada de cima do navegador (Popover API), então nada em volta a corta nem a cobre.
     Navegador sem Popover API: abre e fecha na hora, preso ao botão, como antes. */
  var MENU = 'details.p-menu, details.p-popover:not(.p-data)', VAO = 12, MARGEM = 16;   // VAO = pontinha (8 px) + um respiro
  var TEM_CAMADA = typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';
  function telaDeFolha(){ return TEM_CAMADA && matchMedia('(max-width: 600px)').matches; }
  function duracao(el){ return (parseFloat(getComputedStyle(el).transitionDuration) || 0) * 1000; }
  function subir(el){ el.setAttribute('popover', 'manual'); el.showPopover(); }
  // Vai para o ponto de partida sem animar (o Safari já tem o estilo da lista fechada e começaria a mola ao contrário).
  function semAnimar(el, fazer){ el.style.transition = 'none'; fazer(); void el.offsetWidth; el.style.transition = ''; }
  function descer(el){ try { el.hidePopover(); } catch (e) {} el.removeAttribute('popover'); }

  // Folha que sobe de baixo: véu, puxador (arrastar para baixo fecha) e altura que respeita o teclado do celular.
  function folhaMontar(el, fechar){
    var veu = document.createElement('div'); veu.className = 'p-veu'; veu.setAttribute('aria-hidden', 'true');
    veu.addEventListener('click', function(e){ e.stopPropagation(); fechar(); });
    el.parentElement.insertBefore(veu, el);
    var pux = document.createElement('div'); pux.className = 'p-puxador'; pux.setAttribute('aria-hidden', 'true'); el.insertBefore(pux, el.firstChild);
    var y0 = null;
    pux.addEventListener('pointerdown', function(e){ y0 = e.clientY; el.classList.add('p-folha--puxando'); try { pux.setPointerCapture(e.pointerId); } catch (x) {} });
    pux.addEventListener('pointermove', function(e){ if (y0 !== null) el.style.transform = 'translateY(' + Math.max(0, e.clientY - y0) + 'px)'; });
    function soltar(e){ if (y0 === null) return; var d = e.type === 'pointerup' ? e.clientY - y0 : 0; y0 = null; el.classList.remove('p-folha--puxando'); el.style.transform = ''; if (d > 80) fechar(); }
    pux.addEventListener('pointerup', soltar); pux.addEventListener('pointercancel', soltar);
    var vv = window.visualViewport;
    function altura(){ if (!vv) return; var teclado = Math.max(0, window.innerHeight - vv.height - vv.offsetTop); el.style.bottom = teclado + 'px'; el.style.maxHeight = Math.round(vv.height * .85) + 'px'; }
    if (vv){ vv.addEventListener('resize', altura); vv.addEventListener('scroll', altura); }
    subir(veu); semAnimar(el, function(){ el.classList.add('p-folha'); altura(); subir(el); });
    return {
      mostrar: function(sim){ el.classList.toggle('p-folha--aberta', sim); veu.classList.toggle('p-veu--aberto', sim); },
      desmontar: function(){ if (vv){ vv.removeEventListener('resize', altura); vv.removeEventListener('scroll', altura); } descer(el); veu.remove(); pux.remove(); el.classList.remove('p-folha', 'p-folha--aberta', 'p-folha--puxando'); el.style.bottom = el.style.maxHeight = el.style.transform = ''; }
    };
  }

  function menuSoltarLista(m){ if (m.lista){ m.lista.el.style.maxHeight = m.lista.era; m.lista = null; } }
  function menuPosicionar(d, novoLado){
    var m = d._menu, el = m.el, b = m.bt.getBoundingClientRect(), tela = document.documentElement.clientWidth;
    if (d.getAttribute('data-largura') === 'botao') el.style.width = b.width + 'px';
    if (novoLado){
      el.style.maxHeight = ''; el.classList.remove('p-flut--rola'); menuSoltarLista(m);
      var alt = el.offsetHeight, baixo = m.faixa[1] - b.bottom - VAO - FOLGA, cima = b.top - m.faixa[0] - VAO - FOLGA, minimo = Math.min(alt, 320);
      m.cima = baixo < minimo && cima > baixo;
      if (Math.max(baixo, cima) < minimo){   // não cabe em lado nenhum: abre embaixo e a tela rola até ele
        m.cima = false; window.scrollBy({ top: Math.min(minimo - baixo, cima), behavior: 'instant' });
        b = m.bt.getBoundingClientRect(); baixo = m.faixa[1] - b.bottom - VAO - FOLGA;
      }
      var cabe = Math.max(120, m.cima ? cima : baixo);
      var nomes = el.querySelector('.p-rolagem'), resto = nomes ? nomes.offsetHeight - (alt - cabe) : 0;
      if (alt > cabe && resto >= 96){ m.lista = { el: nomes, era: nomes.style.maxHeight }; nomes.style.maxHeight = resto + 'px'; }   // encolhe só a lista de nomes: a caixa continua inteira, com a pontinha
      else if (alt > cabe){ el.style.maxHeight = cabe + 'px'; if (!el.querySelector(':scope > .p-rola')) el.classList.add('p-flut--rola'); }
      if (m.cima) d.setAttribute('data-abre', 'acima'); else d.removeAttribute('data-abre');
    }
    var l = el.offsetWidth, a = el.offsetHeight, meio = b.left + b.width / 2;
    var x = !d.matches('.p-menu') ? meio - l / 2 : d.getAttribute('data-alinhar') === 'fim' ? b.right - l : b.left;
    x = Math.max(MARGEM, Math.min(x, tela - MARGEM - l));
    el.style.left = x + 'px'; el.style.top = (m.cima ? b.top - VAO - a : b.bottom + VAO) + 'px';
    var ponta = Math.max(18, Math.min(meio - x, l - 18)); el.style.setProperty('--seta-x', ponta + 'px');
    el.style.transformOrigin = ponta + 'px ' + (m.cima ? a + VAO : -VAO) + 'px';
    m.lugar = [b.left, b.top, b.width, l, a].join();
  }
  // Enquanto está aberto, confere a cada quadro se o botão mudou de lugar (tela rolada, etiqueta nova por cima dele, busca que encolheu a lista).
  function menuAcompanhar(d){
    var m = d._menu; if (!m || m.folha) return;
    if (!d.isConnected){ d._menu = null; return; }
    var b = m.bt.getBoundingClientRect();
    var fora = b.bottom < m.faixa[0] || b.top > m.faixa[1]; if (!fora) m.visto = true;
    if (fora && m.visto && !m.saindo) menuFechar(d, false);   // o botão saiu da tela
    else if ([b.left, b.top, b.width, m.el.offsetWidth, m.el.offsetHeight].join() !== m.lugar) menuPosicionar(d, false);
    m.quadro = requestAnimationFrame(function(){ menuAcompanhar(d); });
  }
  function menuMostrar(m, sim){ m.el.inert = !sim; if (m.folha) m.folha.mostrar(sim); else m.el.classList.toggle('p-flut--aberto', sim); }
  function menuAbrir(d){
    var el = d.querySelector(':scope > .p-menu-lista, :scope > .p-popover-corpo'), bt = d.querySelector(':scope > summary'), m = d._menu;
    document.querySelectorAll(ABERTOS).forEach(function(o){ if (o !== d && !o.contains(d)) fecharAberto(o, false); });
    if (m){ if (m.saindo){ clearTimeout(m.timer); m.saindo = false; menuMostrar(m, true); m.pronto(); } return; }   // reaberto no meio da saída: volta de onde está
    var faixa = TEM_CAMADA ? faixaLivre() : null;
    d.open = true; if (!el) return;
    if (!TEM_CAMADA){ if (d.matches('.p-menu')) posicionarMenu(d); return; }
    m = d._menu = { el: el, bt: bt, faixa: faixa, cima: false, saindo: false };
    if (d.matches('.p-popover')){ if (!el.hasAttribute('role')) el.setAttribute('role', 'dialog'); if (!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) el.setAttribute('aria-label', tituloDe(d, bt)); }
    if (telaDeFolha()){
      if (d.matches('.p-popover')){
        m.topo = document.createElement('div'); m.topo.className = 'p-folha-topo';
        var h = document.createElement('strong'); h.textContent = tituloDe(d, bt); m.topo.appendChild(h);
        if (!el.querySelector('[data-fechar-menu]')){ var x = document.createElement('button'); x.type = 'button'; x.className = 'secondary p-pequeno'; x.setAttribute('data-fechar-menu', ''); x.textContent = typeof window.t === 'function' ? window.t('common.close') : 'Fechar'; m.topo.appendChild(x); }
        el.insertBefore(m.topo, el.firstChild);
      }
      m.folha = folhaMontar(el, function(){ menuFechar(d, true); });
    } else { semAnimar(el, function(){ el.classList.add('p-flut'); subir(el); menuPosicionar(d, true); }); menuAcompanhar(d); }
    void el.offsetWidth; menuMostrar(m, true);
    var foco = !m.folha && el.querySelector('[data-foco-inicial]'); if (foco) foco.focus({ preventScroll: true });   // na folha não: o teclado do celular subiria sozinho
  }
  function tituloDe(d, bt){ return d.getAttribute('data-titulo') || bt.textContent.trim(); }
  // Fecha animado e só depois tira o `open`. Devolve uma Promise que termina quando o menu acabou de sair (ou foi reaberto).
  function menuFechar(d, devolverFoco){
    if (!d || !d.open) return Promise.resolve();
    var m = d._menu; if (devolverFoco){ var s = d.querySelector('summary'); if (s) s.focus({ preventScroll: true }); }
    if (!m){ d.open = false; return Promise.resolve(); }
    if (m.saindo) return m.fim;
    m.saindo = true; menuMostrar(m, false);
    m.fim = new Promise(function(pronto){ m.pronto = pronto; m.timer = setTimeout(function(){ d.open = false; menuLimpar(d); pronto(); }, duracao(m.el)); });
    return m.fim;
  }
  function menuLimpar(d){
    var m = d._menu; if (!m) return; d._menu = null; clearTimeout(m.timer); cancelAnimationFrame(m.quadro);
    if (m.folha) m.folha.desmontar(); else descer(m.el);
    if (m.topo) m.topo.remove(); menuSoltarLista(m);
    m.el.inert = false; m.el.classList.remove('p-flut', 'p-flut--aberto', 'p-flut--rola'); d.removeAttribute('data-abre');
    ['left', 'top', 'width', 'maxHeight', 'transformOrigin'].forEach(function(k){ m.el.style[k] = ''; }); m.el.style.removeProperty('--seta-x');
  }
  function fecharAberto(d, foco){ if (d.matches(MENU)) menuFechar(d, foco); else d.open = false; }
  document.addEventListener('click', function(e){
    if (!e.target.closest) return;
    var sm = e.target.closest('summary'), d = sm && sm.parentElement;
    if (d && d.matches(MENU)){ e.preventDefault(); if (balaoVivo() && balao.bt === sm){ balaoFechar(true); return; }   // formulário aberto a partir deste menu: tocar de novo fecha
      if (d.open && !(d._menu && d._menu.saindo)) menuFechar(d, true); else menuAbrir(d); return; }
    var x = e.target.closest('[data-fechar-menu]'); if (x) menuFechar(x.closest(MENU), true);
  });
  // Aberto ou fechado por outro caminho (código que mexe no `open`): acerta a camada. O evento toggle não borbulha, por isso a captura.
  document.addEventListener('toggle', function(e){
    var d = e.target; if (!d.matches || !d.matches(MENU)) return;
    if (d.open){ if (!d._menu) menuAbrir(d); } else { menuLimpar(d); d.removeAttribute('data-abre'); }
  }, true);
  var menuLargura = window.innerWidth;
  window.addEventListener('resize', function(){
    if (window.innerWidth === menuLargura) return; menuLargura = window.innerWidth;   // só a altura mudou = teclado do celular
    document.querySelectorAll(ABERTOS).forEach(function(d){ if (!d._menu) return; if (!!d._menu.folha !== telaDeFolha()){ d.open = false; menuLimpar(d); } else if (!d._menu.folha) menuPosicionar(d, true); });
  });

  /* ---------- Menu de navegação e Barra de menus: um aberto por vez, teclado e troca ao passar o mouse ---------- */
  function barraDe(d){ return d.closest('.p-menunav, .p-barramenus'); }
  // O evento toggle não borbulha, por isso a captura.
  document.addEventListener('toggle', function(e){
    var d = e.target; if (!d.matches || !d.matches('details') || !d.open) return;
    var barra = barraDe(d); if (!barra) return;
    barra.querySelectorAll('details[open]').forEach(function(o){ if (o !== d) o.open = false; });
  }, true);
  document.addEventListener('mouseover', function(e){
    var sm = e.target.closest && e.target.closest('.p-barramenus summary'); if (!sm) return;
    var d = sm.parentElement, barra = barraDe(d);
    if (!d.open && barra.querySelector('details[open]')) d.open = true;      // como numa barra de menus de programa: com um aberto, passar nos outros abre
  });
  document.addEventListener('keydown', function(e){
    var sm = e.target.closest && e.target.closest('.p-barramenus summary, .p-menunav summary, details.p-menu > summary');
    if (sm){
      var d = sm.parentElement, barra = barraDe(d);
      if (!barra){ if (e.key === 'ArrowDown'){ e.preventDefault(); menuAbrir(d); var pri = d.querySelector('.p-menu-item:not([aria-disabled="true"])'); if (pri) pri.focus(); } return; }
      var todos = Array.prototype.slice.call(barra.querySelectorAll('details > summary')), i = todos.indexOf(sm);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){
        var alvo = todos[(i + (e.key === 'ArrowRight' ? 1 : todos.length - 1)) % todos.length], estavaAberto = d.open;
        e.preventDefault(); alvo.focus(); if (estavaAberto) alvo.parentElement.open = true;
      } else if (e.key === 'ArrowDown'){
        e.preventDefault(); d.open = true; var primeiro = d.querySelector('.p-menu-item:not([aria-disabled="true"]), .p-menunav-painel a'); if (primeiro) primeiro.focus();
      }
      return;
    }
    var item = e.target.closest && e.target.closest('.p-menu-lista .p-menu-item, .p-menunav-painel a');
    if (item && (e.key === 'ArrowDown' || e.key === 'ArrowUp')){
      var raiz = item.closest('details') || item.closest('.p-menu-lista'), itens = Array.prototype.slice.call(raiz.querySelectorAll('.p-menu-item:not([aria-disabled="true"]), .p-menunav-painel a')), j = itens.indexOf(item);
      e.preventDefault(); itens[(j + (e.key === 'ArrowDown' ? 1 : itens.length - 1)) % itens.length].focus();
    }
  });
  document.addEventListener('click', function(e){
    var item = e.target.closest && e.target.closest('.p-barramenus .p-menu-item, details.p-menu .p-menu-item, .p-contexto-menu .p-menu-item, .p-menunav-painel a'); if (!item) return;
    if (item.getAttribute('role') === 'menuitemcheckbox') item.setAttribute('aria-checked', item.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
    var d = item.closest('details'); if (d) fecharAberto(d, d.matches(MENU) && d.contains(document.activeElement)); else fecharContexto();
  });

  /* ---------- Rolagem de mensagens: começa embaixo, acompanha as novas e oferece "voltar ao fim" ---------- */
  var PERTO = 48; // px do fim que ainda contam como "estou lendo as últimas"
  function noFim(r){ return r.scrollHeight - r.scrollTop - r.clientHeight <= PERTO; }
  function irAoFim(r){
    var suave = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (r.scrollTo) r.scrollTo({ top: r.scrollHeight, behavior: suave ? 'smooth' : 'auto' }); else r.scrollTop = r.scrollHeight;
  }
  function iniciarConversa(c){
    if (c._iniciada) return; c._iniciada = true;
    var r = c.querySelector('.p-conversa-rolagem'), b = c.querySelector('.p-ir-ao-fim'); if (!r) return;
    r.scrollTop = r.scrollHeight;
    var estavaNoFim = true;
    r.addEventListener('scroll', function(){ estavaNoFim = noFim(r); if (b) b.hidden = estavaNoFim; });
    if (b){ b.hidden = true; b.addEventListener('click', function(){ irAoFim(r); }); }
    if (window.MutationObserver) new MutationObserver(function(){
      if (estavaNoFim) { r.scrollTop = r.scrollHeight; } else if (b) b.hidden = false;   // quem subiu para ler não é arrastado
    }).observe(r, { childList: true, subtree: true });
  }
  // PainelUI.mensagem(lista, { texto, tipo: 'enviada' | 'recebida', autor, hora })  (parágrafos separados por linha em branco)
  function mensagem(lista, op){
    op = op || {};
    var li = document.createElement('li'); li.className = 'p-mensagem p-mensagem--' + (op.tipo === 'enviada' ? 'enviada' : 'recebida');
    var av = document.createElement('span'); av.className = 'p-avatar'; av.setAttribute('aria-hidden', 'true');
    av.textContent = (op.iniciais || String(op.autor || '?').split(/\s+/).map(function(w){ return w.charAt(0); }).join('').slice(0, 2)).toUpperCase();
    var bloco = document.createElement('div'); bloco.className = 'p-mensagem-bloco';
    var corpo = document.createElement('div'); corpo.className = 'p-mensagem-corpo';
    String(op.texto || '').split(/\n{2,}/).forEach(function(par){ var p = document.createElement('p'); p.textContent = par; corpo.appendChild(p); });
    bloco.appendChild(corpo);
    if (op.autor || op.hora){ var m = document.createElement('span'); m.className = 'p-mensagem-meta'; m.textContent = [op.autor, op.hora].filter(Boolean).join(' · '); bloco.appendChild(m); }
    li.appendChild(av); li.appendChild(bloco);
    lista.appendChild(li); return li;
  }

  /* ---------- Código de dígitos (OTP) ---------- */
  function otpCampos(o){ return Array.prototype.slice.call(o.querySelectorAll('input')); }
  function otpAviso(o){
    var cs = otpCampos(o), codigo = cs.map(function(c){ return c.value; }).join('');
    if (codigo.length === cs.length) o.dispatchEvent(new CustomEvent('p-otp:completo', { bubbles: true, detail: { codigo: codigo } }));
  }
  function otpPermitido(o, txt){ return o.getAttribute('data-tipo') === 'texto' ? txt : txt.replace(/\D/g, ''); }
  document.addEventListener('input', function(e){
    var c = e.target, o = c.closest && c.closest('.p-otp'); if (!o) return;
    var cs = otpCampos(o), i = cs.indexOf(c);
    c.value = otpPermitido(o, c.value).slice(-1);
    if (c.value && i < cs.length - 1) cs[i + 1].focus();
    otpAviso(o);
  });
  document.addEventListener('keydown', function(e){
    var c = e.target, o = c.closest && c.closest('.p-otp'); if (!o) return;
    var cs = otpCampos(o), i = cs.indexOf(c);
    if (e.key === 'Backspace' && !c.value && i > 0){ e.preventDefault(); cs[i - 1].value = ''; cs[i - 1].focus(); }
    else if (e.key === 'ArrowLeft' && i > 0){ e.preventDefault(); cs[i - 1].focus(); }
    else if (e.key === 'ArrowRight' && i < cs.length - 1){ e.preventDefault(); cs[i + 1].focus(); }
  });
  document.addEventListener('paste', function(e){
    var c = e.target, o = c.closest && c.closest('.p-otp'); if (!o) return;
    e.preventDefault();
    var txt = otpPermitido(o, (e.clipboardData || window.clipboardData).getData('text')), cs = otpCampos(o), i = cs.indexOf(c);
    for (var k = 0; k < txt.length && i + k < cs.length; k++) cs[i + k].value = txt.charAt(k);
    cs[Math.min(i + txt.length, cs.length - 1)].focus();
    otpAviso(o);
  });

  /* ---------- Janela (dialog) ---------- */
  // Botão com data-abrir-dialogo="id" abre o <dialog id="id"> como modal; data-fechar-dialogo (ou o X com rel="prev") fecha.
  document.addEventListener('click', function(e){
    var ab = e.target.closest && e.target.closest('[data-abrir-dialogo]');
    if (ab){ var d = document.getElementById(ab.getAttribute('data-abrir-dialogo')); if (d && d.showModal && !d.open){ d.showModal(); var f = d.querySelector('[data-foco-inicial]') || d.querySelector('input, textarea, select, button:not([rel="prev"])'); if (f) f.focus(); } return; }
    var fe = e.target.closest && e.target.closest('[data-fechar-dialogo], dialog button[rel="prev"]');
    if (fe){ var dd = fe.closest('dialog'); if (dd && dd.close) dd.close(); return; }
    if (e.target.matches && e.target.matches('dialog.p-dialogo[open]:not(.p-dialogo--alerta):not([data-nao-fechar-no-fundo])') && e.target.close) e.target.close();   // clique no fundo (alerta e janela de edição longa não fecham assim)
  });

  /* ---------- Balão com formulário, preso ao botão ---------- */
  // Botão com data-abrir-balao="id" (aria-haspopup="dialog" aria-expanded="false") abre e fecha <div id="id" class="p-popover-corpo p-balao-form" role="dialog" hidden>.
  // Um aberto por vez. Fecha com Esc, data-fechar-balao, o próprio botão ou toque fora (rolar a tela não fecha). O que foi preenchido fica;
  // data-fechar-balao="limpar" (o Cancelar) apaga: form.reset() e o evento p-balao:limpou depois que o balão sai.
  // Balão montado por código: PainelUI.abrirBalao(el, botao, { achar }) com el já dentro do bloco da página; achar() devolve o botão de agora
  // quando a tela foi redesenhada por baixo. Ao terminar de sair, el recebe o evento p-balao:fechou.
  // Janela (<dialog>) aberta por cima, como PainelUI.confirmar ou a gaveta de compartilhar, não fecha o balão.
  var balao = null, balaoToqueDentro = false, balaoCliqueDentro = false;   // { el, bt, achar, cima, folha }
  function balaoVivo(){ if (balao && !balao.el.isConnected){ if (balao.lugar) balao.lugar.remove(); balao = null; } return balao; }   // a tela foi refeita com ele aberto
  function balaoBotao(){
    if (!balao.bt.isConnected && balao.achar){ var n = balao.achar(); if (n){ balao.bt = n; if (n.tagName !== 'SUMMARY') n.setAttribute('aria-haspopup', 'dialog'); n.setAttribute('aria-expanded', 'true'); } }
    return balao.bt;
  }
  function janelaPorCima(no){ var j = no && no.closest && no.closest('dialog'); return !!j && !j.contains(balao.el); }
  // Parte da tela sem barra parada na frente (topo do site, barra de baixo do celular): devolve [começo, fim] em px.
  function faixaLivre(){
    var alt = window.innerHeight, meio = document.documentElement.clientWidth / 2;
    function barra(y){ var n = document.elementFromPoint(meio, y); while (n && n.nodeType === 1){ if (/fixed|sticky/.test(getComputedStyle(n).position)){ var r = n.getBoundingClientRect(); return r.height < alt / 2 ? r : null; } n = n.parentElement; } return null; }
    var c = barra(1), f = barra(alt - 2); return [c ? c.bottom : 0, f ? f.top : alt];
  }
  // O miolo ainda tem mais para baixo: o fim dele esmaece (data-mais), para ninguém achar que os campos acabaram.
  function balaoMais(){ var c = balao && balao.el.querySelector('.p-balao-corpo'); if (c) c.toggleAttribute('data-mais', c.scrollHeight - c.scrollTop - c.clientHeight > 8); }
  document.addEventListener('scroll', function(e){ if (balao && e.target.matches && e.target.matches('.p-balao-corpo')) balaoMais(); }, true);
  function balaoPosicionar(novoLado){ balaoColocar(novoLado); balaoMais(); }
  function balaoColocar(novoLado){
    if (!balaoBotao().isConnected || balao.folha) return;
    // A referência é sempre o bloco em volta do balão: uma animação de entrada da tela muda a referência sozinha no meio do caminho.
    var el = balao.el, pai = el.parentElement; if (getComputedStyle(pai).position === 'static') pai.style.position = 'relative';
    var b = balao.bt.getBoundingClientRect(), p = pai.getBoundingClientRect(), l = el.offsetWidth, a = el.offsetHeight, vao = VAO, margem = MARGEM, tela = document.documentElement.clientWidth, sobra = 0, corpo = el.querySelector('.p-balao-corpo');
    if (novoLado){
      var livre = faixaLivre(); sobra = b.bottom + vao + a + vao - livre[1];
      balao.cima = sobra > 0 && b.top - vao - a - vao >= livre[0];
      // Balão com miolo que rola: antes de rolar a tela, fica do lado com mais espaço e só o miolo encolhe.
      var baixo = livre[1] - b.bottom - 2 * vao, cima = b.top - livre[0] - 2 * vao, cabeAlgum = corpo && Math.max(baixo, cima) >= Math.min(a, 360);
      if (sobra > 0 && !balao.cima && cabeAlgum){ balao.cima = cima > baixo; sobra = 0; }
      balao.cabe = corpo ? (cabeAlgum ? (balao.cima ? cima : baixo) : livre[1] - livre[0] - b.height - 3 * vao) : 0;
      if (balao.cima) sobra = 0; else sobra = Math.max(0, Math.min(sobra, b.top - livre[0] - vao));   // não cabe em lado nenhum: abre embaixo e a tela rola até ele
    }
    if (corpo && balao.cabe){ corpo.style.maxHeight = 'min(26rem, ' + Math.max(120, balao.cabe - (a - corpo.offsetHeight)) + 'px)'; a = el.offsetHeight; }
    var meio = b.left + b.width / 2, x = Math.max(margem, Math.min(meio - l / 2, tela - margem - l)), y = balao.cima ? b.top - vao - a : b.bottom + vao;
    el.style.left = (x - p.left - pai.clientLeft) + 'px'; el.style.top = (y - p.top - pai.clientTop) + 'px';
    el.style.transformOrigin = (meio - x) + 'px ' + (balao.cima ? a + vao : -vao) + 'px';   // cresce a partir do botão
    el.style.setProperty('--seta-x', Math.max(18, Math.min(meio - x, l - 18)) + 'px'); el.toggleAttribute('data-acima', !!balao.cima);
    if (sobra && !balao.lugar){ balao.lugar = el._lugar = document.createElement('div'); balao.lugar.setAttribute('aria-hidden', 'true'); pai.appendChild(balao.lugar); }
    // O balão nasce menor (mola): esta caixa invisível, já do tamanho final, garante página para rolar até ele inteiro.
    if (balao.lugar) balao.lugar.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;margin:0;width:1px;left:' + el.style.left + ';top:' + el.style.top + ';height:' + (a + vao) + 'px';
    if (sobra) window.scrollBy({ top: sobra, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function balaoAbrir(el, bt, op){
    if (balaoVivo()) balaoFechar(false);
    if (el._balaoFim) el._balaoFim(true);                                 // reaberto no meio da saída: volta de onde está
    balao = { el: el, bt: bt, achar: op && op.achar, cima: false };
    el.hidden = false; el.inert = false; bt.setAttribute('aria-expanded', 'true');
    if (telaDeFolha()) el._folha = balao.folha = folhaMontar(el, function(){ balaoFechar(true); });
    balaoPosicionar(true); void el.offsetWidth; el.classList.add('p-balao-form--aberto'); if (balao.folha) balao.folha.mostrar(true);
    var f = el.querySelector('[data-foco-inicial]') || el.querySelector('input, textarea, select, button'); if (f) f.focus({ preventScroll: true });
    if (window.ResizeObserver){ balao.obs = new ResizeObserver(function(){ requestAnimationFrame(function(){ if (balao && balao.el === el) balaoPosicionar(false); }); }); balao.obs.observe(el); }   // apareceu um aviso dentro: o balão acompanha
  }
  // Devolve uma Promise que termina quando o balão acaba de sair (quem vai redesenhar a tela espera por ela).
  function balaoFechar(devolverFoco){
    if (!balaoVivo()) return Promise.resolve();
    var el = balao.el, bt = balaoBotao(); if (balao.obs) balao.obs.disconnect(); balao = null;
    if (devolverFoco) bt.focus({ preventScroll: true });
    el.inert = true; if (bt.tagName === 'SUMMARY') bt.removeAttribute('aria-expanded'); else bt.setAttribute('aria-expanded', 'false');   // no "Ações", quem diz se está aberto é o próprio menu
    el.classList.remove('p-balao-form--aberto'); if (el._folha) el._folha.mostrar(false);
    return new Promise(function(pronto){
      var timer = null;
      el._balaoFim = function(reaberto){ clearTimeout(timer); el._balaoFim = null; if (el._lugar){ el._lugar.remove(); el._lugar = null; } if (el._folha){ el._folha.desmontar(); el._folha = null; } if (!reaberto){ el.hidden = true; el.dispatchEvent(new CustomEvent('p-balao:fechou')); } pronto(); };
      timer = setTimeout(function(){ el._balaoFim(false); }, duracao(el));
    });
  }
  function balaoLimpar(){
    var el = balao.el;
    balaoFechar(true).then(function(){ if (balao && balao.el === el) return; el.querySelectorAll('form').forEach(function(f){ f.reset(); }); el.dispatchEvent(new CustomEvent('p-balao:limpou', { bubbles: true })); });
  }
  document.addEventListener('pointerdown', function(e){ balaoToqueDentro = !!balao && balao.el.contains(e.target); }, true);
  document.addEventListener('click', function(e){ balaoCliqueDentro = !!balao && balao.el.contains(e.target); }, true);   // antes de a tela mexer: o item clicado pode sumir (× de um nome)
  document.addEventListener('click', function(e){
    if (!e.target.closest) return;
    var bt = e.target.closest('[data-abrir-balao]'), el = bt && document.getElementById(bt.getAttribute('data-abrir-balao'));
    if (el){ if (balao && balao.el === el) balaoFechar(true); else balaoAbrir(el, bt); return; }
    if (!balaoVivo() || janelaPorCima(e.target) || balao.bt.contains(e.target)) return;   // (botão que abre por código: quem alterna é a tela)
    if (balaoCliqueDentro){ var fe = e.target.closest('[data-fechar-balao]'); if (fe){ if (fe.getAttribute('data-fechar-balao') === 'limpar') balaoLimpar(); else balaoFechar(true); } return; }
    if (balaoToqueDentro && e.detail) return;                             // o toque começou dentro (arrastar para selecionar texto, item que sumiu da lista)
    balaoFechar(!e.target.closest('button, input, select, textarea, a, summary, label'));
  });
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Escape' || !balaoVivo() || [].some.call(document.querySelectorAll('dialog[open]'), janelaPorCima)) return;
    var lista = balao.el.querySelector('.p-combo-lista:not([hidden])'); if (lista) return;   // o 1º Esc fecha só a lista de busca
    balaoFechar(true);
  }, true);
  document.addEventListener('focusout', function(e){
    var para = e.relatedTarget; if (balao && para && balao.el.contains(e.target) && !balao.el.contains(para) && !balao.bt.contains(para) && !janelaPorCima(para)) balaoFechar(false);
  });
  var balaoLargura = window.innerWidth;
  window.addEventListener('resize', function(){ var mudou = window.innerWidth !== balaoLargura; balaoLargura = window.innerWidth; if (balaoVivo()){ if (!!balao.folha !== telaDeFolha()) balaoFechar(false); else balaoPosicionar(mudou); } });   // só a altura mudou = teclado do celular: não troca de lado

  /* ---------- Formulário montado por código: balão no botão (folha no celular), ou janela quando não há botão na tela ---------- */
  // PainelUI.abrirCaixa({ id, titulo, html, classe, largo }, onde) devolve o elemento da caixa, com _fechar(). `onde()` devolve o botão de agora
  // (a lista pode ser redesenhada com o balão aberto). O balão fica no bloco da página, fora da tabela, para ela não o cortar.
  // No mesmo botão, troca o conteúdo. [data-caixa-cancelar] apaga o rascunho e fecha.
  function esc(v){ var d = document.createElement('div'); d.textContent = v == null ? '' : v; return d.innerHTML; }
  function caixaAbrir(caixa, onde){
    var bt = onde ? onde() : null, pagina = bt && bt.closest('.p-pagina');
    var troca = pagina && balaoVivo() && balaoBotao() === bt && balao.el.matches('[data-caixa-balao]') ? balao.el : null;
    if (!troca) document.querySelectorAll('[data-caixa-balao], [data-caixa-janela]').forEach(function(el){ if (el._balaoFim) el._balaoFim(false); el.remove(); });
    var titulo = '<h3 id="' + caixa.id + '-t" tabindex="-1">' + esc(caixa.titulo) + '</h3>', d;
    if (!pagina){
      var host = document.createElement('div'); host.className = 'painel'; host.setAttribute('data-caixa-janela', '');
      host.innerHTML = '<dialog id="' + caixa.id + '" class="p-dialogo" aria-labelledby="' + caixa.id + '-t"><article><header><button type="button" rel="prev" data-fechar-dialogo></button>' + titulo + '</header>' + caixa.html + '</article></dialog>';
      host.querySelector('[rel="prev"]').setAttribute('aria-label', typeof window.t === 'function' ? window.t('common.close') : 'Fechar');
      document.body.appendChild(host);                                    // fora da aba: redesenhar a lista não apaga a janela aberta
      d = host.querySelector('dialog'); d._fechar = function(){ d.close(); return Promise.resolve(); };
      d.addEventListener('close', function(){ host.remove(); });
      caixaCancelar(d); d.showModal();
      (d.querySelector('[data-foco-inicial]') || d.querySelector('input,button')).focus();
      return d;
    }
    var el = troca || document.createElement('div');
    d = document.createElement('div'); d.id = caixa.id; d.className = 'p-balao-caixa ' + (caixa.classe || ''); d.innerHTML = titulo + caixa.html;
    d._fechar = function(){ return balaoVivo() && balao.el === el ? balaoFechar(true) : Promise.resolve(); };
    el.setAttribute('aria-labelledby', caixa.id + '-t'); caixaCancelar(d);
    if (troca){ el.querySelector('.p-balao-caixa').remove(); el.appendChild(d); d.querySelector('h3').focus({ preventScroll: true }); balaoPosicionar(false); return d; }
    el.className = 'p-popover-corpo p-balao-form' + (caixa.largo ? ' p-balao-form--largo' : ''); el.setAttribute('data-caixa-balao', ''); el.setAttribute('role', 'dialog'); el.hidden = true;
    el.appendChild(d); pagina.appendChild(el);
    el.addEventListener('p-balao:fechou', function(){ el.remove(); });
    balaoAbrir(el, bt, { achar: onde });
    return d;
  }
  function caixaCancelar(d){ d.addEventListener('click', function(e){ if (!e.target.closest('[data-caixa-cancelar]')) return; if (d._rascunho) d._rascunho.apagar(); d._fechar(); }); }

  // Rascunho (decisão da autora, 2026-12-28): tocar fora, Esc ou puxar a folha guarda o que foi escrito, por item (chave), até recarregar a
  // página; Cancelar e Salvar apagam. Guarda só o que difere do que foi mostrado ao abrir: o resto vem sempre do dado de agora.
  // PainelUI.rascunho(d, chave, { ler, aplicar }) logo depois de abrir; sem ler/aplicar, vale para todo campo com id. chave pode ser função.
  var RASCUNHOS = {};
  function camposLer(d){ var o = {}; d.querySelectorAll('input[id], select[id], textarea[id]').forEach(function(c){ o[c.id] = c.type === 'checkbox' ? c.checked : c.value; }); return o; }
  function camposAplicar(d, dif){
    Object.keys(dif).forEach(function(k){
      var c = d.querySelector('#' + k); if (!c) return;
      if (c.type === 'checkbox') c.checked = dif[k];
      else if (c.tagName !== 'SELECT' || [].some.call(c.options, function(o){ return o.value === dif[k]; })) c.value = dif[k];   // opção que não existe mais: fica a de agora
    });
  }
  function rascunho(d, chave, op){
    var ler = op && op.ler || camposLer, aplicar = op && op.aplicar || camposAplicar, base = ler(d), fim = false;
    function k(){ return typeof chave === 'function' ? chave() : chave; }
    d._rascunho = {
      guardar: function(){
        if (fim) return; var agora = ler(d), dif = {};
        Object.keys(agora).forEach(function(c){ if (agora[c] !== base[c]) dif[c] = agora[c]; });
        if (Object.keys(dif).length) RASCUNHOS[k()] = dif; else delete RASCUNHOS[k()];
      },
      apagar: function(continua){ if (!continua) fim = true; delete RASCUNHOS[k()]; }   // continua = a caixa segue aberta e pode ser editada de novo
    };
    if (RASCUNHOS[k()]) aplicar(d, RASCUNHOS[k()]);
    ['input', 'change'].forEach(function(ev){ d.addEventListener(ev, function(){ d._rascunho.guardar(); }); });
  }
  // Item de um menu "Ações" que abre um formulário: espera o menu sair e abre preso ao mesmo botão. seletor = o do item, para achar o
  // "Ações" de agora depois que a lista for redesenhada.
  function doMenu(item, seletor, abrir){
    var raiz = item.closest('.painel');
    var onde = function(){ var i = raiz.querySelector(seletor), d = i && i.closest('details'); return d ? d.querySelector(':scope > summary') : null; };
    menuFechar(item.closest('details'), true).then(function(){ setTimeout(function(){ abrir(onde); }, 0); });
  }

  // A lista foi redesenhada depois de salvar e o foco caiu no corpo da página: volta para o botão novo.
  function focoDeVolta(onde){ var b = document.activeElement === document.body && onde && onde(); if (b) b.focus({ preventScroll: true }); }

  /* ---------- Menu de contexto (botão direito) ---------- */
  function fecharContexto(){ document.querySelectorAll('.p-contexto-menu:not([hidden])').forEach(function(m){ m.hidden = true; }); }
  document.addEventListener('contextmenu', function(e){
    var area = e.target.closest && e.target.closest('[data-menu-contexto]'); if (!area) return;
    var m = document.getElementById(area.getAttribute('data-menu-contexto')); if (!m) return;
    e.preventDefault(); fecharContexto(); m.hidden = false;
    var x = Math.max(8, Math.min(e.clientX, window.innerWidth - m.offsetWidth - 8)), y = Math.max(8, Math.min(e.clientY, window.innerHeight - m.offsetHeight - 8));
    m.style.left = x + 'px'; m.style.top = y + 'px';
    m._abertoEm = Date.now();
    var f = m.querySelector('.p-menu-item:not([aria-disabled="true"])'); if (f) f.focus({ preventScroll: true });
  });
  document.addEventListener('click', function(e){ if (!(e.target.closest && e.target.closest('.p-contexto-menu'))) fecharContexto(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') fecharContexto(); });
  window.addEventListener('scroll', function(e){
    if (e.target.closest && e.target.closest('.p-contexto-menu')) return;                  // rolar dentro do próprio menu
    document.querySelectorAll('.p-contexto-menu:not([hidden])').forEach(function(m){ if (Date.now() - (m._abertoEm || 0) > 200) m.hidden = true; });
  }, true); window.addEventListener('resize', fecharContexto);

  /* ---------- Bloco que abre e fecha (collapsible) ---------- */
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.p-colapsavel [aria-controls]'); if (!b) return;
    var alvo = document.getElementById(b.getAttribute('aria-controls')); if (!alvo) return;
    var abrir = alvo.hidden; alvo.hidden = !abrir; b.setAttribute('aria-expanded', String(abrir));
  });

  /* ---------- Combobox: campo com busca e lista de sugestões ---------- */
  function semAcento(t){ return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function comboItens(c){ return Array.prototype.slice.call(c.querySelectorAll('.p-combo-lista li[role="option"]')); }
  function comboAbrir(c){ var l = c.querySelector('.p-combo-lista'); var abriu = l.hidden; l.hidden = false; c.querySelector('input').setAttribute('aria-expanded', 'true');
    if (abriu && c.closest('.p-balao-form') && !c.closest('.p-folha')){ var falta = l.getBoundingClientRect().bottom + 8 - faixaLivre()[1]; if (falta > 0) window.scrollBy({ top: falta, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }   // a lista não termina atrás da barra de baixo
  }
  function comboFechar(c){
    var l = c.querySelector('.p-combo-lista'), inp = c.querySelector('input'); l.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant');
    comboItens(c).forEach(function(i){ i.classList.remove('p-ativo'); });
    inp.value = c._rotulo || '';                                           // sem escolha nova, volta ao que estava escolhido
  }
  function comboFiltrar(c){
    var inp = c.querySelector('input'), q = (c._rotulo && inp.value === c._rotulo) ? '' : semAcento(inp.value), visiveis = 0;   // com o escolhido no campo, mostra todos
    comboItens(c).forEach(function(i){ var ok = !q || semAcento(i.textContent).indexOf(q) >= 0; i.hidden = !ok; if (ok) visiveis++; i.classList.remove('p-ativo'); });
    var vazio = c.querySelector('.p-combo-vazio'); if (vazio) vazio.hidden = visiveis > 0;
    // Título de grupo (<optgroup>): só aparece se sobrou alguma opção dele.
    Array.prototype.forEach.call(c.querySelectorAll('.p-combo-grupo'), function(g){
      var n = g.nextElementSibling, algum = false;
      while (n && !n.classList.contains('p-combo-grupo')){ if (n.getAttribute('role') === 'option' && !n.hidden){ algum = true; break; } n = n.nextElementSibling; }
      g.hidden = !algum;
    });
    var primeiro = comboItens(c).filter(function(i){ return !i.hidden; })[0]; if (primeiro) comboAtivar(c, primeiro);
  }
  function comboAtivar(c, item){
    comboItens(c).forEach(function(i){ i.classList.remove('p-ativo'); }); item.classList.add('p-ativo');
    if (!item.id) item.id = 'p-opt-' + Math.random().toString(36).slice(2, 8);
    c.querySelector('input').setAttribute('aria-activedescendant', item.id); item.scrollIntoView({ block: 'nearest' });
  }
  function comboEscolher(c, item){
    comboItens(c).forEach(function(i){ i.setAttribute('aria-selected', String(i === item)); });
    c._rotulo = item.textContent.trim(); c._valor = item.getAttribute('data-valor') || c._rotulo;
    c.querySelector('input').value = c._rotulo; c.setAttribute('data-valor', c._valor);
    comboFechar(c);
    c.dispatchEvent(new CustomEvent('p-combo:escolheu', { bubbles: true, detail: { valor: c._valor, rotulo: c._rotulo } }));
  }
  document.addEventListener('focusin', function(e){ var c = e.target.closest && e.target.closest('.p-combo'); if (c && e.target.matches('input')){ if (c._rotulo === undefined) c._rotulo = ''; comboFiltrar(c); comboAbrir(c); e.target.select(); } });
  document.addEventListener('input', function(e){ var c = e.target.closest && e.target.closest('.p-combo'); if (c && e.target.matches('input')){ comboFiltrar(c); comboAbrir(c); } });
  document.addEventListener('keydown', function(e){
    var c = e.target.closest && e.target.closest('.p-combo'); if (!c || !e.target.matches('input')) return;
    var vis = comboItens(c).filter(function(i){ return !i.hidden; }), at = vis.indexOf(c.querySelector('.p-ativo'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); comboAbrir(c); if (vis.length) comboAtivar(c, vis[(at + (e.key === 'ArrowDown' ? 1 : vis.length - 1)) % vis.length]); }
    // Enter nunca envia o formulário em volta (P-061): com a lista aberta escolhe o destacado; fechada, abre a lista.
    else if (e.key === 'Enter'){ e.preventDefault(); var a = c.querySelector('.p-ativo'); if (a && !c.querySelector('.p-combo-lista').hidden) comboEscolher(c, a); else { comboFiltrar(c); comboAbrir(c); } }
    else if (e.key === 'Escape'){ comboFechar(c); }
  });
  document.addEventListener('click', function(e){ var c = e.target.closest && e.target.closest('.p-combo'); if (c && e.target.matches('input') && c.querySelector('.p-combo-lista').hidden){ comboFiltrar(c); comboAbrir(c); } });
  document.addEventListener('mousedown', function(e){
    var li = e.target.closest && e.target.closest('.p-combo-lista li[role="option"]');
    if (li){ e.preventDefault(); comboEscolher(li.closest('.p-combo'), li); return; }
    document.querySelectorAll('.p-combo').forEach(function(c){ if (!c.contains(e.target) && !c.querySelector('.p-combo-lista').hidden) comboFechar(c); });
  });

  /* ---------- Busca em menu comum (regra 4 de .claude/rules/menus-suspensos.md) ----------
     <select data-p-busca> com mais de LIMITE_BUSCA opções ganha, ao lado, um campo com busca e lista (o Combobox acima). O select
     continua na página, escondido, como fonte do valor: o código da tela segue lendo .value e ouvindo 'change'. A opção de valor
     vazio ("Todos os alunos") vira a primeira linha e o texto de ajuda do campo; apagar o texto volta para ela.
     Fora de uma área .painel (Mural, Banco), a caixa leva a classe painel para receber o estilo. Telas que se redesenham: o
     MutationObserver aplica de novo. */
  var LIMITE_BUSCA = 10;
  function assinatura(sel){ return Array.prototype.map.call(sel.options, function(o){ return o.value + '\u0001' + o.textContent + (o.disabled ? '\u0002' : '') + (o.parentNode.nodeName === 'OPTGROUP' ? '\u0004' + o.parentNode.label : ''); }).join('\u0003'); }
  function buscaEmSelect(sel){
    var ass = assinatura(sel);
    if (sel._pBusca){
      if (sel._pBusca.ass === ass && sel._pBusca.caixa.isConnected) return;
      sel._pBusca.caixa.remove(); sel._pBusca = null; sel.hidden = false; sel.removeAttribute('tabindex'); sel.removeAttribute('aria-hidden');   // opções trocadas pela tela: refaz
    }
    var escolhiveis = Array.prototype.filter.call(sel.options, function(o){ return !o.disabled; });
    if (escolhiveis.length <= LIMITE_BUSCA) return;
    var id = 'p-busca-' + Math.random().toString(36).slice(2, 8);
    var caixa = document.createElement('div'); caixa.className = 'p-busca-select' + (sel.closest('.painel') ? '' : ' painel');
    var c = document.createElement('div'); c.className = 'p-combo';
    var ge = document.createElement('div'); ge.className = 'p-grupo-entrada';
    var inp = document.createElement('input');
    inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-expanded', 'false'); inp.setAttribute('aria-autocomplete', 'list');
    inp.setAttribute('aria-controls', id); inp.setAttribute('autocomplete', 'off'); inp.type = 'text';
    inp.setAttribute('aria-label', sel.getAttribute('aria-label') || (sel.options[0] && sel.options[0].textContent) || '');
    var ul = document.createElement('ul'); ul.className = 'p-combo-lista'; ul.id = id; ul.setAttribute('role', 'listbox'); ul.hidden = true;
    var vazioOpt = null, ajuda = '', grupoAtual = null;
    Array.prototype.forEach.call(sel.options, function(o){
      if (o.parentNode.nodeName === 'OPTGROUP' && o.parentNode !== grupoAtual && !o.disabled){   // <optgroup>: título da seção, não clicável
        grupoAtual = o.parentNode;
        var gh = document.createElement('li'); gh.className = 'p-combo-grupo'; gh.setAttribute('role', 'presentation'); gh.textContent = grupoAtual.label; ul.appendChild(gh);
      }
      if (o.disabled){ if (o.value === '' && !ajuda) ajuda = o.textContent.trim(); return; }   // "Selecione uma conta": só texto de ajuda
      var li = document.createElement('li'); li.setAttribute('role', 'option'); li.setAttribute('data-valor', o.value); li.textContent = o.textContent.trim();
      li.setAttribute('aria-selected', String(o.selected)); ul.appendChild(li);
      if (o.value === '' && !vazioOpt) vazioOpt = li;
    });
    var vazio = document.createElement('li'); vazio.className = 'p-combo-vazio'; vazio.setAttribute('role', 'presentation'); vazio.hidden = true;
    vazio.textContent = typeof window.t === 'function' ? window.t('painel.busca.vazio') : ''; ul.appendChild(vazio);
    inp.placeholder = vazioOpt ? vazioOpt.textContent : ajuda;
    var atual = sel.options[sel.selectedIndex];
    c._rotulo = atual && atual.value !== '' && !atual.disabled ? atual.textContent.trim() : '';
    inp.value = c._rotulo;
    ge.appendChild(inp); c.appendChild(ge); c.appendChild(ul); caixa.appendChild(c);
    var ancora = sel.closest('label') && sel.closest('label').contains(sel) ? sel.closest('label') : sel;
    ancora.insertAdjacentElement('afterend', caixa);
    sel.hidden = true; sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    sel._pBusca = { ass: ass, caixa: caixa };
    function mudar(v){ if (sel.value !== v){ sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); } }
    c.addEventListener('p-combo:escolheu', function(){
      var li = ul.querySelector('li[aria-selected="true"]'), v = li ? li.getAttribute('data-valor') : '';
      if (v === ''){ c._rotulo = ''; inp.value = ''; }
      mudar(v);
    });
    if (vazioOpt) inp.addEventListener('input', function(){
      if (inp.value !== '') return;
      Array.prototype.forEach.call(ul.querySelectorAll('li[role="option"]'), function(i){ i.setAttribute('aria-selected', String(i === vazioOpt)); });
      c._rotulo = ''; mudar('');
    });
  }
  function aplicarBuscas(raiz){ (raiz || document).querySelectorAll('select[data-p-busca]').forEach(buscaEmSelect); }
  var buscaPendente = false;
  if (window.MutationObserver) new MutationObserver(function(){
    if (buscaPendente) return; buscaPendente = true;
    Promise.resolve().then(function(){ buscaPendente = false; aplicarBuscas(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ aplicarBuscas(); }); else aplicarBuscas();

  document.addEventListener('reset', function(e){ var f = e.target; setTimeout(function(){ f.querySelectorAll('select[data-p-busca]').forEach(function(s){ if (s._pBusca){ s._pBusca.ass = null; buscaEmSelect(s); } }); }, 0); });   // formulário limpo: o campo de busca também

  /* ---------- Escolher data (calendário em português) ---------- */
  var SEMANA = ['Do', 'Se', 'Te', 'Qu', 'Qu', 'Se', 'Sá'];
  function iso(d){ return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function lerIso(t){ var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function mesmoDia(a, b){ return !!a && !!b && iso(a) === iso(b); }
  function calendario(d, ref, focarEm){
    var corpo = d.querySelector('.p-calendario'), sel = lerIso(d.getAttribute('data-valor')), hoje = new Date();
    d._ref = new Date(ref.getFullYear(), ref.getMonth(), 1); corpo.textContent = '';
    var topo = document.createElement('div'); topo.className = 'p-cal-topo';
    function nav(txt, rotulo, cls){ var b = document.createElement('button'); b.type = 'button'; b.className = 'outline p-cal-nav ' + cls; b.setAttribute('aria-label', rotulo); b.textContent = txt; return b; }
    var tit = document.createElement('strong'); tit.setAttribute('aria-live', 'polite');
    var nome = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(d._ref); tit.textContent = nome.charAt(0).toUpperCase() + nome.slice(1);
    topo.appendChild(nav('‹', 'Mês anterior', 'p-cal-ant')); topo.appendChild(tit); topo.appendChild(nav('›', 'Próximo mês', 'p-cal-prox')); corpo.appendChild(topo);
    var g = document.createElement('div'); g.className = 'p-cal-grade'; g.setAttribute('role', 'grid');
    SEMANA.forEach(function(n){ var s = document.createElement('span'); s.className = 'p-cal-sem'; s.textContent = n; g.appendChild(s); });
    var inicio = new Date(d._ref.getFullYear(), d._ref.getMonth(), 1 - d._ref.getDay()), alvoFoco = focarEm || sel || (mesmoDia(new Date(d._ref.getFullYear(), d._ref.getMonth(), hoje.getDate()), hoje) ? hoje : d._ref);
    for (var i = 0; i < 42; i++){
      var dia = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i), b = document.createElement('button');
      b.type = 'button'; b.className = 'p-dia' + (dia.getMonth() !== d._ref.getMonth() ? ' p-fora' : '') + (mesmoDia(dia, hoje) ? ' p-hoje' : '');
      b.setAttribute('data-data', iso(dia)); b.setAttribute('aria-pressed', String(mesmoDia(dia, sel))); b.tabIndex = mesmoDia(dia, alvoFoco) ? 0 : -1;
      b.setAttribute('aria-label', new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(dia)); b.textContent = String(dia.getDate()); g.appendChild(b);
    }
    corpo.appendChild(g);
    if (focarEm){ var f = g.querySelector('[data-data="' + iso(focarEm) + '"]'); if (f) f.focus(); }
  }
  document.addEventListener('toggle', function(e){ var d = e.target; if (d.matches && d.matches('details.p-data') && d.open) calendario(d, lerIso(d.getAttribute('data-valor')) || new Date()); }, true);
  document.addEventListener('click', function(e){
    var d = e.target.closest && e.target.closest('details.p-data'); if (!d) return;
    var nv = e.target.closest('.p-cal-ant, .p-cal-prox');
    if (nv){ calendario(d, new Date(d._ref.getFullYear(), d._ref.getMonth() + (nv.classList.contains('p-cal-prox') ? 1 : -1), 1)); return; }
    var dia = e.target.closest('.p-dia'); if (!dia) return;
    var v = dia.getAttribute('data-data'), s = d.querySelector('summary'); d.setAttribute('data-valor', v);
    s.textContent = lerIso(v).toLocaleDateString('pt-BR'); s.removeAttribute('data-vazio');
    var oculto = d.querySelector('input[type="hidden"]'); if (oculto) oculto.value = v;
    d.open = false; s.focus(); d.dispatchEvent(new CustomEvent('p-data:escolheu', { bubbles: true, detail: { data: v } }));
  });
  document.addEventListener('keydown', function(e){
    var dia = e.target.closest && e.target.closest('.p-dia'); if (!dia) return;
    var d = dia.closest('details.p-data'), at = lerIso(dia.getAttribute('data-data')), passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (passo) { e.preventDefault(); calendario(d, new Date(at.getFullYear(), at.getMonth() + 0, 1), new Date(at.getFullYear(), at.getMonth(), at.getDate() + passo)); }
    else if (e.key === 'PageUp' || e.key === 'PageDown'){ e.preventDefault(); var m = e.key === 'PageDown' ? 1 : -1; calendario(d, new Date(at.getFullYear(), at.getMonth() + m, 1), new Date(at.getFullYear(), at.getMonth() + m, Math.min(at.getDate(), 28))); }
  });

  // Raiz onde entram diálogos e avisos: o primeiro .painel que aparece na tela. No app há um .painel por aba do painel da professora
  // e os das abas fechadas ficam escondidos (um diálogo dentro deles não se vê); sem nenhum visível, cai no primeiro.
  function raizVisivel(){
    var todos = document.querySelectorAll('.painel');
    for (var i = 0; i < todos.length; i++) if (todos[i].getClientRects().length) return todos[i];
    return todos[0] || null;
  }

  // PainelUI.confirmar({ titulo, descricao, confirmar, cancelar, perigo, tresRespostas }) -> Promise<boolean> (ou null, ver tresRespostas). Substitui o confirm() do navegador.
  function confirmar(op){
    op = op || {};
    return new Promise(function(resolve){
      var raiz = raizVisivel(); if (!raiz){ resolve(false); return; }
      var d = document.createElement('dialog'); d.className = 'p-dialogo p-dialogo--alerta'; d.setAttribute('role', 'alertdialog');
      var a = document.createElement('article'), h = document.createElement('header'), t = document.createElement('h3'), p = document.createElement('p'), f = document.createElement('footer');
      t.textContent = op.titulo || 'Tem certeza?'; p.textContent = op.descricao || ''; h.appendChild(t); if (op.descricao) h.appendChild(p);
      var nao = document.createElement('button'); nao.type = 'button'; nao.className = 'secondary'; nao.textContent = op.cancelar || 'Cancelar'; nao.setAttribute('data-foco-inicial', '');
      var sim = document.createElement('button'); sim.type = 'button'; sim.textContent = op.confirmar || 'Continuar'; if (op.perigo) sim.className = 'p-perigo';
      // op.tresRespostas: true = Sim, false = botão Não, null = fechou sem escolher (Esc). Sem a opção, fechar vale como Não.
      var resposta = op.tresRespostas ? null : false;
      sim.addEventListener('click', function(){ resposta = true; d.close(); }); nao.addEventListener('click', function(){ resposta = false; d.close(); });
      d.addEventListener('close', function(){ if (d.parentNode) d.parentNode.removeChild(d); resolve(resposta); });
      f.appendChild(nao); f.appendChild(sim); a.appendChild(h); a.appendChild(f); d.appendChild(a); raiz.appendChild(d); d.showModal(); nao.focus();
    });
  }

  /* ---------- Anexos: arquivo, imagem e envio com progresso ---------- */
  var ICONE_ARQUIVO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
  // PainelUI.anexo(lista, { nome, detalhe, imagem (url), progresso (0 a 100, mostra o envio em andamento), aoRemover })
  // Devolve { elemento, progresso(pct), concluir(detalhe), falhar(msg), remover() }.
  function anexo(lista, op){
    op = op || {};
    var li = document.createElement('li'); li.className = 'p-anexo' + (op.imagem ? ' p-anexo--imagem' : '') + (op.progresso !== undefined ? ' p-anexo--enviando' : '');
    var media = document.createElement('span'); media.className = 'p-anexo-media';
    if (op.imagem){ var im = document.createElement('img'); im.src = op.imagem; im.alt = ''; media.appendChild(im); }
    else if (op.progresso !== undefined){ var sp = document.createElement('span'); sp.className = 'p-spinner'; sp.setAttribute('aria-hidden', 'true'); media.appendChild(sp); }
    else { media.insertAdjacentHTML('beforeend', ICONE_ARQUIVO); }
    var tx = document.createElement('span'); tx.className = 'p-anexo-texto';
    var nome = document.createElement('span'); nome.className = 'p-anexo-nome'; nome.textContent = op.nome || ''; nome.title = op.nome || '';
    var det = document.createElement('span'); det.className = 'p-anexo-detalhe'; tx.appendChild(nome); tx.appendChild(det);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'p-anexo-remover'; x.setAttribute('aria-label', 'Remover ' + (op.nome || 'anexo')); x.textContent = '×';
    var barra = document.createElement('span'); barra.className = 'p-anexo-barra'; var enc = document.createElement('i'); barra.appendChild(enc);
    li.appendChild(media); li.appendChild(tx); li.appendChild(x);
    function pct(v){ v = Math.max(0, Math.min(100, Math.round(v))); enc.style.setProperty('--v', v + '%'); det.textContent = 'Enviando · ' + v + '%'; li.setAttribute('aria-busy', 'true'); }
    function remover(){
      li.classList.add('p-anexo--saindo');
      var fim = function(){ if (li.parentNode) li.parentNode.removeChild(li); if (typeof op.aoRemover === 'function') op.aoRemover(); };
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) fim(); else setTimeout(fim, 200);
    }
    x.addEventListener('click', remover);
    if (op.progresso !== undefined){ li.appendChild(barra); pct(op.progresso); } else det.textContent = op.detalhe || '';
    lista.appendChild(li);
    return {
      elemento: li, remover: remover, progresso: pct,
      concluir: function(detalhe){
        li.classList.remove('p-anexo--enviando'); li.removeAttribute('aria-busy'); if (barra.parentNode) barra.parentNode.removeChild(barra); det.textContent = detalhe || '';
        var sp2 = media.querySelector('.p-spinner'); if (sp2){ media.textContent = ''; media.insertAdjacentHTML('beforeend', ICONE_ARQUIVO); }
      },
      falhar: function(msg){ li.classList.remove('p-anexo--enviando'); li.classList.add('p-anexo--erro'); li.removeAttribute('aria-busy'); if (barra.parentNode) barra.parentNode.removeChild(barra); det.textContent = msg || 'Não foi possível enviar'; }
    };
  }

  /* ---------- Aviso temporário (toast) ---------- */
  // PainelUI.toast({ titulo, detalhe, acaoRotulo, aoAcao, duracao })   duracao em ms (padrão 5000; 0 = só fecha no X)
  function toast(op){
    op = op || {};
    var raiz = raizVisivel(); if (!raiz) return null;
    var caixa = raiz.querySelector('.p-toasts');
    if (!caixa){ caixa = document.createElement('div'); caixa.className = 'p-toasts'; raiz.appendChild(caixa); }
    var el = document.createElement('div'); el.className = 'p-toast'; el.setAttribute('role', 'status');
    var tx = document.createElement('div'); tx.className = 'p-toast-texto';
    var t = document.createElement('strong'); t.textContent = op.titulo || ''; tx.appendChild(t);
    if (op.detalhe){ var d = document.createElement('small'); d.textContent = op.detalhe; tx.appendChild(d); }
    var ac = document.createElement('div'); ac.className = 'p-toast-acoes';
    var timer = null;
    function fechar(){ if (timer) clearTimeout(timer); if (el.parentNode) el.parentNode.removeChild(el); }
    if (op.acaoRotulo){
      var b = document.createElement('button'); b.type = 'button'; b.className = 'outline'; b.textContent = op.acaoRotulo;
      b.addEventListener('click', function(){ try { if (typeof op.aoAcao === 'function') op.aoAcao(); } finally { fechar(); } });
      ac.appendChild(b);
    }
    var x = document.createElement('button'); x.type = 'button'; x.className = 'p-toast-fechar'; x.setAttribute('aria-label', 'Fechar'); x.textContent = '×';
    x.addEventListener('click', fechar); ac.appendChild(x);
    el.appendChild(tx); el.appendChild(ac); caixa.appendChild(el);
    var dur = op.duracao === undefined ? 5000 : op.duracao;
    if (dur > 0) timer = setTimeout(fechar, dur);
    return { fechar: fechar, elemento: el };
  }

  function iniciar(raiz){ (raiz || document).querySelectorAll('form.p-questionario').forEach(iniciarQuestionario); (raiz || document).querySelectorAll('.p-conversa').forEach(iniciarConversa); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ iniciar(); }); else iniciar();

  window.PainelUI = { aplicarBuscas: aplicarBuscas, toast: toast, mensagem: mensagem, confirmar: confirmar, anexo: anexo, abrirBalao: balaoAbrir, fecharBalao: balaoFechar, balaoAberto: function(){ return balaoVivo() ? { el: balao.el, bt: balaoBotao() } : null; }, acertarBalao: function(){ if (balaoVivo()) balaoPosicionar(false); }, fecharMenu: menuFechar, abrirCaixa: caixaAbrir, rascunho: rascunho, doMenu: doMenu, focoDeVolta: focoDeVolta, iniciar: iniciar };
})();
