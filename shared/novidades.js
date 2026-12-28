// ---------- Janela de novidades (decisão da autora, 2026-11-30; regra em .claude/rules/novidades.md) ----------
// Toda mudança visível de tela ou de funcionamento ganha uma janela no estilo da do Google Sala de Aula: desenho que muda
// conforme o assunto, título, uma frase, "Saiba mais" (artigo da Central de Ajuda, na mesma língua do site) e "Entendi".
// Aparece UMA vez por pessoa, só para quem a mudança atinge ('professora' | 'aluna' | 'todos').
// API: window.Novidades.mostrar(id) -> Promise<boolean> (true = a janela abriu e foi fechada). Quem liga a chamada no lugar
// certo é cada tela (ex.: o Mural). Exceção (2026-12-15): Novidades.aoEntrar(), chamada na entrada do site, mostra à professora a
// novidade mais nova que ela não viu, com o botão "Ir para [menu]" (só aparece quando a janela abre fora da tela da novidade).
// "Uma vez por pessoa": a conta guarda a lista em progress.data._meta.novidadesVistas (vale em todos os aparelhos, via
// mergeProgressMeta de shared/language-pref.js) e o aparelho guarda uma cópia em localStorage por id de usuário (vale
// mesmo se o banco falhar). Basta uma das duas dizer "já viu" para não mostrar.
// Papel: 'professora' = quem tem o painel da professora (isTeacherUser, shared/permissions.js; a admin também); 'aluna' =
// os demais logados. Sem login não mostra nada. Tudo grátis. Código comum a todos os sites; textos em shared/i18n (novidades.*).
// Depende de: shared/i18n (t, getUiLang), shared/auth.js (CURRENT_USER), shared/permissions.js, shared/language-pref.js.
// Para criar uma novidade nova: acrescentar um item em NOVIDADES_LISTA, as chaves novidades.<chave>.* em pt-BR e en e o artigo
// da Central de Ajuda nas duas línguas (docs/ajuda-central-guia-de-escrita.md).

(function(){
  var META_KEY = 'novidadesVistas';
  var LS_PREFIX = 'novidades-vistas:';

  function esc(s){
    return typeof escapeHTML === 'function' ? escapeHTML(String(s))
      : String(s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function tr(k){ return typeof t === 'function' ? t(k) : k; }

  // Desenhos (miniatura da tela nova). Só HTML/CSS; as classes ficam em shared/novidades.css.
  function cenaMuralProfessora(){
    return '<div class="nvd-tela"><div class="nvd-pilulas"><i class="on"></i><i></i><i class="longa"></i></div>'
      + '<div class="nvd-cards"><b></b><b></b><b></b><b></b><b></b><b></b></div></div>';
  }
  function cenaMuralAluna(){
    return '<div class="nvd-tela nvd-tela-2col"><div class="nvd-lado">'
      + '<div><span>🗂️</span>' + esc(tr('novidades.cena.revisao')) + '</div>'
      + '<div><span>📓</span>' + esc(tr('novidades.cena.caderno')) + '</div>'
      + '<div><span>🎥</span>' + esc(tr('novidades.cena.aula')) + '</div></div>'
      + '<div class="nvd-lado"><div class="nvd-destaque"></div><div></div><div></div></div></div>';
  }

  // Ficha do aluno com o bloco "Aulas" (171, 2026-12-05): números com presença, próxima aula, homework, Meet/caderno e últimas aulas.
  function cenaFichaAulas(){
    return '<div class="nvd-tela nvd-ficha"><div class="nvd-ficha-topo"><i class="nvd-av"></i><i class="nvd-nome"></i></div>'
      + '<div class="nvd-ficha-att"><i class="ok"></i><i class="falta"></i></div>'
      + '<div class="nvd-ficha-2col"><div class="nvd-ficha-esq"><i class="forte"></i><i></i><i></i><div class="nvd-ficha-bts"><b></b><b></b></div></div>'
      + '<div class="nvd-ficha-dir"><i></i><i></i><i></i></div></div></div>';
  }

  // Engajamento "7 dias | 4 semanas" na Visão Geral (172, 2026-12-07): seletor com "4 semanas" escolhido e 4 barras.
  function cenaEngajamento4w(){
    return '<div class="nvd-tela nvd-eng"><div class="nvd-eng-seg"><span>' + esc(tr('admin.overview.eng.window.7d')) + '</span>'
      + '<span class="on">' + esc(tr('admin.overview.eng.window.4w')) + '</span></div>'
      + '<div class="nvd-eng-barras"><i style="--v:35%"></i><i style="--v:80%"></i><i style="--v:100%"></i><i style="--v:55%"></i></div></div>';
  }

  // Cadastro de alunos na aba Alunos (173, 2026-12-09): "+ Novo aluno", abas Com conta | Ainda sem conta | Ex-alunos e o Convidar da ficha.
  function cenaAlunosCadastro(){
    return '<div class="nvd-tela nvd-cad"><div class="nvd-cad-topo"><i class="nvd-cad-tit"></i><b>' + esc(tr('students.roster.new')) + '</b></div>'
      + '<div class="nvd-cad-abas"><span>' + esc(tr('students.roster.tab.account')) + '</span><span class="on">' + esc(tr('students.roster.tab.noAccount')) + '</span>'
      + '<span>' + esc(tr('students.roster.tab.former')) + '</span></div>'
      + '<div class="nvd-cad-linha"><i class="nvd-av"></i><i class="nvd-cad-nome"></i><u>' + esc(tr('students.roster.invite')) + '</u></div>'
      + '<div class="nvd-cad-linha"><i class="nvd-av nvd-av-2"></i><i class="nvd-cad-nome curto"></i><u>' + esc(tr('students.roster.invite')) + '</u></div></div>';
  }

  // Meta de hoje com lição + revisão (plano de estudo na entrada, 2026-12-09; docs/onboarding-plano-entrada.md): a caixa da meta com as duas
  // partes cheias e o ✓ verde. Os rótulos vêm das mesmas chaves da caixa de verdade (shared/wizard.js).
  function cenaMetaLicaoRevisao(){
    return '<div class="nvd-tela nvd-meta"><div class="nvd-meta-topo"><span>🎯</span>' + esc(tr('wizard.chip.title')) + '<b class="nvd-meta-ok">✓</b></div>'
      + '<div class="nvd-meta-parte"><span>📘 ' + esc(tr('wizard.chip.lesson')) + '</span><i></i></div>'
      + '<div class="nvd-meta-parte nvd-meta-rev"><span>🔁 ' + esc(tr('wizard.chip.review')) + '</span><i></i></div></div>';
  }

  // "Minha jornada de aprendizado" (aba Metas, 2026-12-23): semana de segunda a domingo com os 3 estados e a barra das etapas de hoje.
  function cenaMinhaJornada(){
    var dias = ['ok', 'ok', 'meio', 'ok', 'hoje', '', ''];
    return '<div class="nvd-tela nvd-jornada"><div class="nvd-meta-topo"><span>🎯</span>' + esc(tr('metas.title')) + '</div>'
      + '<div class="nvd-jor-semana">' + dias.map(function(d){ return '<i class="' + d + '"></i>'; }).join('') + '</div>'
      + '<div class="nvd-meta-parte"><span>' + esc(tr('metas.today.title')) + '</span><i class="nvd-jor-barra"><b></b></i></div></div>';
  }

  // "Apagar a aula" para evento cancelado no Google (182, 2026-12-10): item de "Para conferir" riscado e três botões.
  function cenaApagarAula(){
    return '<div class="nvd-tela nvd-cancel"><div class="nvd-cancel-item"><i class="nvd-cancel-tit"></i><i class="nvd-cancel-sub"></i></div>'
      + '<div class="nvd-cancel-bts"><b>' + esc(tr('panel.gcal.keep')) + '</b><u>' + esc(tr('panel.gcal.unlink')) + '</u>'
      + '<u class="on">' + esc(tr('panel.gcal.deleteLesson')) + '</u></div></div>';
  }

  // ---------- "Ir para [menu]" (opção B da autora, 2026-12-15) ----------
  // Cada destino diz o nome do menu (chave de texto que o próprio menu usa), se a pessoa já está lá e como chegar.
  // O botão só aparece quando a janela abre FORA da tela da novidade (ex.: na entrada do site).
  function abaAtual(){ var v = document.querySelector('.view.active'); return v ? v.id.replace(/^view-/, '') : ''; }
  // Código do painel só chega para professora/admin (shared/painel-carregador.js): espera chegar antes de navegar.
  function depoisDoPainel(fn){
    if (typeof window.quandoPainelPronto === 'function' && window.quandoPainelPronto(fn)) return;
    fn();
  }
  function painelProfessora(secao, antes){
    return {
      aqui: function(){ return abaAtual() === 'teacher-panel' && typeof TEACHER_PANEL_STATE !== 'undefined' && TEACHER_PANEL_STATE.section === secao; },
      ir: function(){ depoisDoPainel(function(){
        if (typeof TEACHER_PANEL_STATE === 'undefined' || typeof switchTab !== 'function') return;
        TEACHER_PANEL_STATE.section = secao; if (antes) antes();
        switchTab('teacher-panel');
      }); },
    };
  }
  var DESTINOS = {
    mural: Object.assign({ menu: 'panel.tab.mural' }, painelProfessora('mural')),
    alunos: Object.assign({ menu: 'panel.tab.students' }, painelProfessora('students')),
    aulasConferir: Object.assign({ menu: 'panel.tab.classlogs' }, painelProfessora('classlogs', function(){
      if (typeof ADMIN_CLASS_LOGS_STATE !== 'undefined') ADMIN_CLASS_LOGS_STATE.view = 'check';
    })),
    visaoGeral: { menu: 'panel.tab.overview',
      pode: function(){ return typeof isAdminUser === 'function' && !!isAdminUser(); },
      aqui: function(){ return abaAtual() === 'admin-badges' && typeof ADMIN_PANEL_STATE !== 'undefined' && ADMIN_PANEL_STATE.section === 'overview'; },
      ir: function(){ depoisDoPainel(function(){ if (typeof ADMIN_PANEL_STATE !== 'undefined') ADMIN_PANEL_STATE.section = 'overview'; if (typeof switchTab === 'function') switchTab('admin-badges'); }); } },
  };
  function destinoDe(n){ var d = n && n.ir ? DESTINOS[n.ir] : null; if (!d) return null; try { return d.pode && !d.pode() ? null : d; } catch (e) { return null; } }
  function foraDaTela(d){ try { return !d.aqui(); } catch (e) { return true; } }

  // para: 'professora' | 'aluna' | 'todos'. cena: função que devolve o HTML do desenho. artigo: slug na Central de Ajuda.
  var NOVIDADES_LISTA = [
    { id: 'mural-professora-2026-11', para: 'professora', ir: 'mural', cena: cenaMuralProfessora, artigo: 'novo-mural',
      titulo: 'novidades.muralProfessora.title', texto: 'novidades.muralProfessora.text' },
    { id: 'mural-aluna-2026-11', para: 'aluna', cena: cenaMuralAluna, artigo: 'mural-da-aluna',
      titulo: 'novidades.muralAluna.title', texto: 'novidades.muralAluna.text' },
    { id: 'ficha-aulas-2026-12', para: 'professora', ir: 'alunos', cena: cenaFichaAulas, artigo: 'ficha-do-aluno',
      titulo: 'novidades.fichaAulas.title', texto: 'novidades.fichaAulas.text' },
    // Só a admin vê a Visão Geral; a tela só chama mostrar() lá dentro.
    { id: 'engajamento-4-semanas-2026-12', para: 'professora', ir: 'visaoGeral', cena: cenaEngajamento4w, artigo: 'engajamento-4-semanas',
      titulo: 'novidades.engajamento4w.title', texto: 'novidades.engajamento4w.text' },
    { id: 'alunos-cadastro-2026-12', para: 'professora', ir: 'alunos', cena: cenaAlunosCadastro, artigo: 'cadastrar-alunos',
      titulo: 'novidades.alunosCadastro.title', texto: 'novidades.alunosCadastro.text' },
    // Quem estuda com meta (aluna ou professora). A chamada fica em shared/wizard.js (maybeShowGoalNovidade): só com a Meta de hoje
    // na tela e só para meta antiga (quem montou a meta pelo plano da entrada já nasceu com a versão nova).
    { id: 'meta-licao-revisao-2026-12', para: 'todos', cena: cenaMetaLicaoRevisao, artigo: 'meta-licao-revisao',
      titulo: 'novidades.metaRevisao.title', texto: 'novidades.metaRevisao.text' },
    // Aba Metas nova (2026-12-23, docs/metas-jornada-plano.md). Chamada em shared/wizard.js (maybeShowJornadaNovidade): só com a aba
    // Metas na tela e só para conta criada antes da mudança (quem chega depois já nasce com a tela nova).
    { id: 'minha-jornada-2026-12', para: 'todos', cena: cenaMinhaJornada, artigo: 'meta-licao-revisao',
      titulo: 'novidades.jornada.title', texto: 'novidades.jornada.text' },
    { id: 'apagar-aula-cancelada-2026-12', para: 'professora', ir: 'aulasConferir', cena: cenaApagarAula, artigo: 'aula-cancelada-no-google',
      titulo: 'novidades.apagarAula.title', texto: 'novidades.apagarAula.text' },
  ];

  // ---------- Quem já viu ----------
  function userId(){ return (typeof CURRENT_USER !== 'undefined' && CURRENT_USER && CURRENT_USER.id) || null; }
  function lsLer(uid){
    try { var v = JSON.parse(localStorage.getItem(LS_PREFIX + uid) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function lsGravar(uid, lista){ try { localStorage.setItem(LS_PREFIX + uid, JSON.stringify(lista)); } catch (e) { /* aba anônima */ } }
  async function contaLer(uid){
    try {
      if (typeof supabaseClient === 'undefined') return [];
      var r = await supabaseClient.from('progress').select('data').eq('user_id', uid).maybeSingle();
      var d = r && r.data && r.data.data;
      var v = d && d._meta && d._meta[META_KEY];
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  async function contaGravar(uid, id){
    try {
      if (typeof mergeProgressMeta !== 'function') return;
      var atual = await contaLer(uid);
      if (atual.indexOf(id) >= 0) return;
      var patch = {}; patch[META_KEY] = atual.concat([id]);
      await mergeProgressMeta(uid, patch);
    } catch (e) { /* o aparelho já guardou; vale neste aparelho */ }
  }
  async function jaViu(uid, id){
    if (lsLer(uid).indexOf(id) >= 0) return true;
    var conta = await contaLer(uid);
    if (conta.indexOf(id) >= 0){ lsGravar(uid, lsLer(uid).concat([id])); return true; }
    return false;
  }
  function marcarVista(uid, id){
    var l = lsLer(uid);
    if (l.indexOf(id) < 0) lsGravar(uid, l.concat([id]));
    return contaGravar(uid, id);
  }

  // ---------- Papel ----------
  async function ehProfessora(){
    try { if (typeof loadMyPermissions === 'function') await loadMyPermissions(); } catch (e) {}
    try { if (typeof isTeacherUser === 'function' && isTeacherUser()) return true; } catch (e) {}
    try {
      if (typeof ensureProfileLoaded === 'function') await ensureProfileLoaded();
      return typeof isTeacherOrAdmin === 'function' && !!isTeacherOrAdmin();
    } catch (e) { return false; }
  }

  // ---------- Janela ----------
  var FOCAVEIS = 'a[href], button:not([disabled])';
  var aberta = false;

  // Mesma língua do site; abre em outra aba para não tirar a pessoa do que ela estava fazendo (lição, revisão).
  function linkArtigo(slug){
    var lang = (typeof getUiLang === 'function' && getUiLang() === 'en') ? 'en' : 'pt';
    return '../ajuda/?lang=' + lang + '#/a/' + encodeURIComponent(slug);
  }

  function abrir(n, uid){
    var destino = destinoDe(n);
    if (destino && !foraDaTela(destino)) destino = null;
    return new Promise(function(resolve){
      aberta = true;
      var antes = document.activeElement;
      var ov = document.createElement('div');
      ov.className = 'nvd-overlay';
      ov.id = 'novidades-overlay';
      ov.innerHTML = '<div class="nvd-jan" role="dialog" aria-modal="true" aria-labelledby="nvd-titulo" aria-describedby="nvd-texto" tabindex="-1">'
        + '<div class="nvd-cena" aria-hidden="true">'
        + '<span class="nvd-brilho nvd-b1"></span><span class="nvd-brilho nvd-b2"></span><span class="nvd-brilho nvd-b3"></span>'
        + n.cena() + '</div>'
        + '<h2 id="nvd-titulo" class="nvd-titulo">' + esc(tr(n.titulo)) + '</h2>'
        + '<p id="nvd-texto" class="nvd-texto">' + esc(tr(n.texto)) + '</p>'
        + (destino ? '<button type="button" class="nvd-ir">' + esc(tr('novidades.btn.goTo').replace('{menu}', tr(destino.menu))) + '</button>' : '')
        + '<div class="nvd-bts">'
        + '<a class="nvd-mais" href="' + esc(linkArtigo(n.artigo)) + '" target="_blank" rel="noopener">' + esc(tr('novidades.btn.more')) + '</a>'
        + '<button type="button" class="nvd-ok">' + esc(tr('novidades.btn.ok')) + '</button></div></div>';
      document.body.appendChild(ov);
      var jan = ov.firstChild, ok = ov.querySelector('.nvd-ok'), mais = ov.querySelector('.nvd-mais');
      var fechando = false;

      function fechar(){
        if (fechando) return;
        fechando = true;
        document.removeEventListener('keydown', teclas, true);
        marcarVista(uid, n.id);
        ov.classList.add('nvd-saindo');
        var fim = function(){
          if (ov.parentNode) ov.parentNode.removeChild(ov);
          aberta = false;
          try { if (antes && antes.isConnected && antes.focus) antes.focus({ preventScroll: true }); } catch (e) {}
          resolve(true);
        };
        var reduzido = false;
        try { reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
        if (reduzido) fim(); else setTimeout(fim, 210); // a janela some em --mov-janela-fecha (200 ms, novidades.css)
      }
      function teclas(e){
        if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); fechar(); return; }
        if (e.key !== 'Tab') return;
        var lista = [].slice.call(jan.querySelectorAll(FOCAVEIS));
        if (!lista.length) return;
        var primeiro = lista[0], ultimo = lista[lista.length - 1];
        if (!jan.contains(document.activeElement)){ e.preventDefault(); primeiro.focus(); }
        else if (e.shiftKey && document.activeElement === primeiro){ e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo){ e.preventDefault(); primeiro.focus(); }
      }
      document.addEventListener('keydown', teclas, true);
      ok.addEventListener('click', fechar);
      var ir = ov.querySelector('.nvd-ir');
      if (ir) ir.addEventListener('click', function(){ fechar(); try { destino.ir(); } catch (e) {} });
      mais.addEventListener('click', function(){ setTimeout(fechar, 0); }); // o link abre em outra aba; aqui só fecha e marca
      try { (ir || ok).focus({ preventScroll: true }); } catch (e) {}
    });
  }

  async function mostrar(id){
    try {
      if (aberta || document.getElementById('novidades-overlay')) return false;
      var n = NOVIDADES_LISTA.filter(function(x){ return x.id === id; })[0];
      if (!n) return false;
      var uid = userId();
      if (!uid) return false;
      if (n.para !== 'todos'){
        var prof = await ehProfessora();
        if ((n.para === 'professora') !== prof) return false;
      }
      if (await jaViu(uid, id)) return false;
      if (aberta || document.getElementById('novidades-overlay')) return false;
      await abrir(n, uid);
      return true;
    } catch (e) { return false; }
  }

  // Na entrada do site (shared/core/estado-trilha-desafios.js, depois de carregar o progresso): a professora vê a novidade mais nova
  // que ainda não viu e que tem um menu para onde ir, com o botão "Ir para [menu]". Uma por entrada; nada se outra janela estiver aberta.
  var entrou = false;
  // Só conta janela VISÍVEL: vários modais do site ficam no HTML com aria-modal o tempo todo, escondidos.
  function outraJanelaAberta(){
    return [].slice.call(document.querySelectorAll('dialog[open], [aria-modal="true"], [role="dialog"]')).some(function(e){
      if (e.tagName === 'DIALOG') return true;
      var cs = getComputedStyle(e);
      return e.getClientRects().length > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
    });
  }
  async function aoEntrar(){
    if (entrou) return;
    try {
      await new Promise(function(r){ setTimeout(r, 1500); });
      var uid = userId(); if (!uid || entrou) return;   // sem login ainda: a próxima carga do progresso tenta de novo
      entrou = true;
      if (!(await ehProfessora())) return;
      var lista = NOVIDADES_LISTA.filter(function(n){ return n.para === 'professora' && destinoDe(n); }).reverse();
      for (var i = 0; i < lista.length; i++){
        if (await jaViu(uid, lista[i].id)) continue;
        if (!foraDaTela(destinoDe(lista[i]))) continue;
        if (outraJanelaAberta()) return;
        // pela API pública (quem troca window.Novidades.mostrar, como os testes de outras telas, desliga também esta janela)
        await (window.Novidades && window.Novidades.mostrar ? window.Novidades.mostrar : mostrar)(lista[i].id);
        return;
      }
    } catch (e) {}
  }

  window.Novidades = { mostrar: mostrar, aoEntrar: aoEntrar, lista: NOVIDADES_LISTA.map(function(n){ return { id: n.id, para: n.para, artigo: n.artigo }; }) };
})();
