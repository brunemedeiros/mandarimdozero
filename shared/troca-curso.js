// Tela na cor do curso ao trocar de curso pela bandeira (autora, 2026-12-29; prévia 2, opção B, "frase curta").
// Aparece no toque em "Trocar"/"Ir para", ANTES de salvar o progresso e gravar o idioma (para quem está logada, esses segundos
// ficam cobertos), e continua na página nova, desenhada já no começo do carregamento, até o curso estar pronto e traduzido.
// Mesma tela, mesma medida nas duas páginas: a caixa da frase e o lugar da barrinha são fixos (a frase nunca pula de linha).
// A frase sai no idioma do site de DESTINO ("Indo para o chinês…" / "Switching to Chinese…"; chave courses.switching).
// Carregado logo depois de shared/anti-moldura.js no <head> de cada site; CSS em shared/troca-curso.css. Tudo grátis.
(function(){
  'use strict';
  var CHAVE = 'troca-curso';
  var VALIDADE = 20000;   // a página nova só usa o desenho guardado se chegou em até 20 s
  var TETO = 12000;       // nunca fica mais que isso por cima (rede travada): o site aparece como sempre
  var el = null, fraseEl = null, vigia = null;

  function calmo(){ try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function svgSeguro(s){ return typeof s === 'string' && /^<svg[\s>]/.test(s) && !/<script|\son\w+\s*=|javascript:/i.test(s) ? s : ''; }

  // Cor e posição também escritas no próprio elemento: na página nova a tela pode ser desenhada antes de o troca-curso.css
  // chegar, e ela nunca pode aparecer sem fundo. Os valores são os mesmos tokens de shared/troca-curso.css.
  var CORES = { frances: '#2879B3', mandarim: '#C0231F', portugues: '#008A34' };
  function montar(d){
    var tela = document.createElement('div');
    tela.className = 'troca-curso';
    var st = tela.style;
    st.position = 'fixed'; st.top = '0'; st.right = '0'; st.bottom = '0'; st.left = '0'; st.zIndex = '2147483000';
    st.display = 'flex'; st.alignItems = 'center'; st.justifyContent = 'center'; st.color = '#FFFFFF';
    st.backgroundColor = CORES[d.curso] || '#2879B3';
    tela.setAttribute('data-curso', String(d.curso || ''));
    tela.setAttribute('role', 'status');
    tela.setAttribute('aria-live', 'polite');
    if (calmo()) tela.classList.add('troca-curso--calmo');
    var miolo = document.createElement('div'); miolo.className = 'troca-curso-miolo';
    var bandeira = document.createElement('span'); bandeira.className = 'troca-curso-bandeira'; bandeira.setAttribute('aria-hidden', 'true');
    bandeira.innerHTML = svgSeguro(d.bandeira);
    var svg = bandeira.querySelector('svg');
    if (svg) svg.setAttribute('preserveAspectRatio', 'xMidYMid slice'); // a bandeira preenche o círculo
    var frase = document.createElement('p'); frase.className = 'troca-curso-frase';
    if (d.lang) frase.setAttribute('lang', d.lang);
    frase.textContent = d.frase || '';
    var barra = document.createElement('span'); barra.className = 'troca-curso-barra'; barra.setAttribute('aria-hidden', 'true');
    barra.appendChild(document.createElement('span'));
    miolo.appendChild(bandeira); miolo.appendChild(frase); miolo.appendChild(barra);
    tela.appendChild(miolo);
    return { tela: tela, frase: frase };
  }
  function colocar(d){
    tirar(true);
    var m = montar(d);
    el = m.tela; fraseEl = m.frase;
    (document.body || document.documentElement).appendChild(el);
    clearTimeout(vigia);
    vigia = setTimeout(function(){ esconder(); }, TETO);
  }
  function tirar(agora){
    if (!el) return;
    var velho = el; el = null; fraseEl = null;
    if (agora || calmo()){ velho.remove(); return; }
    velho.classList.add('troca-curso--saindo');
    setTimeout(function(){ velho.remove(); }, 400);
  }
  function esconder(){ clearTimeout(vigia); tirar(false); }

  // Página de origem: chamada no começo de switchCourse (shared/my-courses.js).
  function mostrar(appKey){
    var l = (typeof LanguageRegistry !== 'undefined' && LanguageRegistry.byAppKey) ? LanguageRegistry.byAppKey(appKey) : null;
    colocar({ curso: appKey, bandeira: l ? l.flagSvg : '', frase: '' });
  }
  // Depois de trocar o idioma do site para o do curso (t() já fala a língua de destino): põe a frase e guarda o desenho
  // para a página nova.
  function frase(appKey, siteLang){
    var nome = (typeof LanguageRegistry !== 'undefined' && LanguageRegistry.shortName) ? (LanguageRegistry.shortName(appKey, siteLang) || '') : '';
    // Nome do idioma no meio da frase: minúsculo em português ("o chinês"), maiúsculo em inglês ("Chinese").
    if (!/^(en|de)\b/i.test(siteLang || '')) nome = nome.toLocaleLowerCase(siteLang || 'pt-BR');
    var texto = (typeof t === 'function') ? t('courses.switching', { lang: nome }) : nome;
    if (fraseEl){ fraseEl.textContent = texto; fraseEl.setAttribute('lang', siteLang || ''); }
    var l = (typeof LanguageRegistry !== 'undefined' && LanguageRegistry.byAppKey) ? LanguageRegistry.byAppKey(appKey) : null;
    try {
      sessionStorage.setItem(CHAVE, JSON.stringify({ curso: appKey, lang: siteLang, frase: texto, bandeira: l ? l.flagSvg : '', quando: Date.now() }));
    } catch (e) {}
  }

  // Página de destino: desenha a mesma tela já no começo e tira quando o curso abriu (tela de abertura fora, uma tela do app
  // à vista e a página no idioma de destino) ou quando a tela de entrar aparece.
  function pronto(d){
    var abertura = document.getElementById('login-screen');
    if (abertura && getComputedStyle(abertura).display !== 'none') return false;
    if (d.lang && document.documentElement.lang && document.documentElement.lang !== d.lang) return false;
    return !!document.querySelector('.view.active') || !abertura;
  }
  function continuar(){
    var d = null;
    try { d = JSON.parse(sessionStorage.getItem(CHAVE) || 'null'); sessionStorage.removeItem(CHAVE); } catch (e) { d = null; }
    if (!d || !d.quando || Date.now() - d.quando > VALIDADE) return;
    var desenhar = function(){
      colocar(d);
      var olhar = function(){
        if (!el) return;
        if (document.readyState !== 'loading' && pronto(d)){ requestAnimationFrame(function(){ esconder(); }); return; }
        setTimeout(olhar, 60);
      };
      olhar();
    };
    if (document.body) desenhar();
    else {
      var obs = new MutationObserver(function(){ if (document.body){ obs.disconnect(); desenhar(); } });
      obs.observe(document.documentElement, { childList: true });
    }
  }
  // Voltar pela seta do navegador (página guardada na memória): a tela da troca não pode ficar por cima.
  window.addEventListener('pageshow', function(e){ if (e.persisted) tirar(true); });

  window.TrocaCurso = { mostrar: mostrar, frase: frase, esconder: esconder };
  continuar();
})();
