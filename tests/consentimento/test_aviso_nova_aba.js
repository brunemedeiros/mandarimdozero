// P-177 (2026-12-24): todo link para a política de cookies que abre em nova aba
// avisa o leitor de tela ("abre em nova aba" / "opens in a new tab") pelo aria-label,
// e o aria-label começa com o texto visível do link (regra "rótulo contém o nome").
// Uso: node tests/consentimento/test_aviso_nova_aba.js
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let ok = 0, falhas = 0;
function check(cond, msg) { if (cond) ok++; else { falhas++; console.log('FALHOU: ' + msg); } }

const PAGINAS = ['index.html', 'fr/index.html', 'zh/index.html', 'pt/index.html', 'aulas/index.html', 'sobre.html',
  'privacidade-login.html', 'privacidade-notion.html', 'privacidade-google-agenda.html', 'ajuda/textos/politica.html'];
for (const p of PAGINAS) {
  const html = fs.readFileSync(path.join(ROOT, p), 'utf8');
  const links = html.match(/<a\b[^>]*privacidade-cookies\.html[^>]*>[^<]*<\/a>/g) || [];
  const novaAba = links.filter(a => /target="_blank"/.test(a));
  check(novaAba.length >= 1, p + ': tem link da política em nova aba');
  for (const a of novaAba) {
    const label = (a.match(/aria-label="([^"]*)"/) || [])[1] || '';
    const texto = a.replace(/<[^>]*>/g, '').trim();
    check(/abre em nova aba/.test(label), p + ': aria-label avisa "abre em nova aba" em ' + a.slice(0, 90));
    check(label.startsWith(texto), p + ': aria-label começa com o texto visível ("' + texto + '")');
    if (/data-i18n="consent\.footer\.policy"/.test(a))
      check(/data-i18n-attr="aria-label:consent\.footer\.policyNewTab"/.test(a), p + ': aria-label também traduzido no site em inglês');
  }
}

// catálogos do site e do aviso de cookies
const ptCat = fs.readFileSync(path.join(ROOT, 'shared/i18n/pt-BR.js'), 'utf8');
const enCat = fs.readFileSync(path.join(ROOT, 'shared/i18n/en.js'), 'utf8');
check(/'consent\.footer\.policyNewTab': 'Política de cookies \(abre em nova aba\)'/.test(ptCat), 'pt-BR.js tem consent.footer.policyNewTab');
check(/'consent\.footer\.policyNewTab': 'Cookie policy \(opens in a new tab\)'/.test(enCat), 'en.js tem consent.footer.policyNewTab');
const consent = fs.readFileSync(path.join(ROOT, 'shared/consent.js'), 'utf8');
check(/policyNewTab: 'Política de cookies \(abre em nova aba\)'/.test(consent), 'consent.js: chave pt-BR');
check(/policyNewTab: 'Cookie policy \(opens in a new tab\)'/.test(consent), 'consent.js: chave en');
const blanks = consent.match(/target="_blank"[^>]*>/g) || [];
check(blanks.length === 2, 'consent.js: 2 links em nova aba (achou ' + blanks.length + ')');
blanks.forEach((b, i) => check(/aria-label="' \+ esc\(tx\('policyNewTab'\)\) \+ '"/.test(b), 'consent.js: link ' + (i + 1) + ' com aria-label'));

console.log(ok + ' ok, ' + falhas + ' falhas');
process.exit(falhas ? 1 : 0);
