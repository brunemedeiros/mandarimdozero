#!/usr/bin/env node
// Separa os textos dos PAINÉIS (Professora e Admin) do catálogo da aluna (Etapa 5, parte B, da "abertura mais leve";
// pedido da dona em 2026-12-12; registro em docs/historico/41-abertura-mais-leve.md).
//
// Por quê: shared/i18n/pt-BR.js é baixado por TODA aluna antes do site abrir. Cerca de um terço dele são textos que só a
// professora e a admin veem. Esses textos moram em shared/i18n/pt-BR-painel.js (e en-painel.js), que só é baixado por
// quem é professora/admin (I18N.loadPanel(), shared/i18n/i18n.js).
//
// Regra (automática): uma chave vai para o arquivo do painel quando TODOS os arquivos do site que a usam estão em
// ARQUIVOS_PAINEL (abaixo). Chave usada por qualquer outro arquivo, ou que não foi achada em lugar nenhum, fica no catálogo
// da aluna (na dúvida, fica com a aluna: o pior caso é só não economizar).
//
// Uso:
//   node scripts/i18n-painel.js            -> só confere e lista o que está no lugar errado (sai com 1 se houver)
//   node scripts/i18n-painel.js --gravar   -> move as chaves para o arquivo certo (pt-BR e en), sem mudar nenhum texto
//
// O teste tests/i18n-painel/ roda a conferência; se falhar, rode com --gravar e faça commit.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const I18N = path.join(ROOT, 'shared', 'i18n');

// Arquivos que só rodam dentro do Painel da professora / Painel de Admin (conferido em 2026-12-12: nenhuma função deles é
// chamada por tela da aluna). FICARAM DE FORA de propósito, porque a aluna também vê textos deles:
//   admin-flashcards.js (editor de cartão de Meus cartões), admin-students.js (rótulos de idioma de Meus cartões),
//   teacher-class-logs.js (calendário e "Minhas aulas" da aluna), desafios-admin.js (janela montada ao abrir os Desafios),
//   teacher-panel.js e mural.js (têm partes da aluna), teacher-invites.js (a aluna aceita o convite).
// Arquivo novo de painel entra aqui no mesmo PR (e roda --gravar). Se um arquivo daqui passar a ser usado pela aluna,
// TIRE-O daqui e rode --gravar: as chaves dele voltam para o catálogo da aluna.
const ARQUIVOS_PAINEL = [
  'admin-analytics', 'admin-analytics-calc', 'admin-analytics-ui',
  'admin-badges', 'admin-badges-ui',
  'admin-class-logs',
  'admin-notifications', 'admin-notifications-ui',
  'admin-overview', 'admin-overview-ui',
  'admin-panel',
  'admin-plans-ui', 'admin-premium',
  'admin-reminder', 'admin-reminder-ui',
  'admin-reports', 'admin-reports-ui',
  'admin-support-materials',
  'google-calendar', 'notion-sync',
  'privacy-draft',
  'review-bank', 'review-bank-class', 'review-bank-import',
  'teacher-cards-ui', 'teacher-materials-ui', 'teacher-roster', 'teacher-students-ui',
].map(n => `shared/${n}.js`);

const IDIOMAS = ['pt-BR', 'en']; // es.js é congelado e pequeno: sem arquivo de painel (cai no pt-BR, como hoje)
const KEY_RE = /^\s*'([^']+)'\s*:/;

function arquivosDoSite(){
  const out = execFileSync('git', ['ls-files', '*.js', '*.html'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  return out.filter(f => !/^(tests|docs|scripts|\.claude|supabase|node_modules)\//.test(f)
    && !f.startsWith('shared/i18n/') && !f.includes('/vendor/') && !f.includes('supabase/functions'));
}

// Para cada chave, os arquivos do site que a citam: a chave entre aspas simples, duplas ou crases, dentro de data-i18n-attr
// (placeholder:chave) e chaves montadas por prefixo (começo da chave entre aspas seguido de + ou de ${...}, e labelKey + sufixo).
function mapaDeUso(chaves){
  const literal = new Map(), prefixo = new Map();
  const add = (m, k, f) => { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(f); };
  for (const f of arquivosDoSite()){
    let s; try { s = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { continue; }
    for (const m of s.matchAll(/['"`:;]([a-zA-Z][\w-]*(?:\.[\w-]+)+)(?=['"`;])/g)) add(literal, m[1], f);
    for (const m of s.matchAll(/['"`]([a-zA-Z][\w-]*(?:\.[\w-]+)*\.)(?:['"`]\s*\+|\$\{)/g)) add(prefixo, m[1], f);
    // labelKey: uma chave inteira usada como base de outra (chave + sufixo)
    for (const m of s.matchAll(/['"`]([a-zA-Z][\w-]*(?:\.[\w-]+)+)['"`]/g)) add(prefixo, m[1] + '.', f);
  }
  const uso = {};
  for (const k of chaves){
    const fs_ = new Set(literal.get(k) || []);
    for (const [p, ff] of prefixo) if (k.startsWith(p)) ff.forEach(x => fs_.add(x));
    uso[k] = [...fs_].sort();
  }
  return uso;
}

function lerLinhas(arq){ return fs.existsSync(arq) ? fs.readFileSync(arq, 'utf8').split('\n') : null; }
function chavesDe(linhas){ return (linhas || []).map(l => (l.match(KEY_RE) || [])[1]).filter(Boolean); }

function cabecalhoPainel(lang){
  return [
    `// Catálogo ${lang} dos PAINÉIS (Professora e Admin). Só é baixado por quem é professora/admin (I18N.loadPanel(),`,
    `// shared/i18n/i18n.js). Gerado e mantido por scripts/i18n-painel.js: chave usada SÓ pelos arquivos do painel mora`,
    `// aqui; o resto fica em ${lang}.js. Os textos seguem as mesmas regras do ${lang}.js (português não muda sem aprovação).`,
    `window.I18N_CATALOG_PAINEL = window.I18N_CATALOG_PAINEL || {};`,
    `window.I18N_CATALOG_PAINEL['${lang}'] = {`,
  ];
}

// Decide onde cada chave deve morar e devolve o plano (sem gravar).
function planejar(){
  const uso0 = {};
  const arquivos = {};
  for (const lang of IDIOMAS){
    const principal = path.join(I18N, `${lang}.js`), painel = path.join(I18N, `${lang}-painel.js`);
    arquivos[lang] = { principal, painel, lp: lerLinhas(principal), lpn: lerLinhas(painel) };
  }
  const todas = new Set();
  for (const lang of IDIOMAS){ chavesDe(arquivos[lang].lp).forEach(k => todas.add(k)); chavesDe(arquivos[lang].lpn).forEach(k => todas.add(k)); }
  const uso = mapaDeUso([...todas]);
  const painelSet = new Set(ARQUIVOS_PAINEL);
  const ehPainel = (k) => uso[k] && uso[k].length > 0 && uso[k].every(f => painelSet.has(f));
  const erros = []; // chave no arquivo errado
  for (const lang of IDIOMAS){
    const a = arquivos[lang];
    for (const k of chavesDe(a.lp)) if (ehPainel(k)) erros.push({ lang, k, para: 'painel', uso: uso[k] });
    for (const k of chavesDe(a.lpn)) if (!ehPainel(k)) erros.push({ lang, k, para: 'aluna', uso: uso[k] });
  }
  return { arquivos, uso, ehPainel, erros };
}

function gravar(plano){
  const { arquivos, ehPainel } = plano;
  for (const lang of IDIOMAS){
    const a = arquivos[lang];
    const lp = a.lp.slice();
    const fecha = lp.lastIndexOf('};');
    if (fecha < 0) throw new Error(`${lang}.js sem "};" no fim`);
    const ficam = [], vaoPainel = [];
    lp.forEach((l, i) => {
      const k = (l.match(KEY_RE) || [])[1];
      if (k && i < fecha && ehPainel(k)) vaoPainel.push(l); else ficam.push(l);
    });
    // chaves do painel que voltam para a aluna entram antes do "};" do catálogo principal
    const painelAntigo = (a.lpn || []).filter(l => KEY_RE.test(l));
    const voltam = painelAntigo.filter(l => !ehPainel(l.match(KEY_RE)[1]));
    const ficamPainel = painelAntigo.filter(l => ehPainel(l.match(KEY_RE)[1]));
    if (voltam.length){
      const f2 = ficam.lastIndexOf('};');
      ficam.splice(f2, 0, ...voltam);
    }
    fs.writeFileSync(a.principal, ficam.join('\n'));
    const linhasPainel = ficamPainel.concat(vaoPainel);
    const conteudo = cabecalhoPainel(lang).concat(linhasPainel, ['};', '']).join('\n');
    fs.writeFileSync(a.painel, conteudo);
    console.log(`${lang}: ${vaoPainel.length} chaves foram para ${lang}-painel.js, ${voltam.length} voltaram para ${lang}.js; painel com ${linhasPainel.length}.`);
  }
}

if (require.main === module){
  const plano = planejar();
  if (process.argv.includes('--gravar')){ gravar(plano); process.exit(0); }
  if (!plano.erros.length){ console.log('Catálogos do painel em ordem.'); process.exit(0); }
  for (const e of plano.erros.slice(0, 50)) console.log(`${e.lang}: '${e.k}' deve ir para o catálogo ${e.para === 'painel' ? 'do PAINEL' : 'da ALUNA'} (usada por: ${e.uso.join(', ') || 'nenhum arquivo'})`);
  console.log(`${plano.erros.length} chave(s) no lugar errado. Rode: node scripts/i18n-painel.js --gravar`);
  process.exit(1);
}

module.exports = { ARQUIVOS_PAINEL, IDIOMAS, planejar, mapaDeUso, arquivosDoSite };
