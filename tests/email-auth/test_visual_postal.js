// Visual dos 8 modelos do Supabase Auth (docs/email/supabase/ e bilingue/): cabeçalho cartão-postal com o selo, botão azul
// com base de 3px, tintas neutras e NADA do roxo antigo (decisão da dona, 2026-12-17; prévia C2 com botão azul).
// Uso: node tests/email-auth/test_visual_postal.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let ok = 0, falhas = 0;
const check = (nome, cond) => { if (cond) ok++; else { falhas++; console.log('  FALHOU: ' + nome); } };
const pastas = ['docs/email/supabase', 'docs/email/supabase/bilingue'];
for (const pasta of pastas) for (const f of fs.readdirSync(path.join(ROOT, pasta)).filter(f => f.endsWith('.html'))) {
  const n = pasta.replace('docs/email/supabase', 'supabase') + '/' + f;
  const s = fs.readFileSync(path.join(ROOT, pasta, f), 'utf8');
  check(n + ': selo com a foto pelo endereço do site', s.includes('src="https://app.profbrune.com.br/icons/selo-email.png" width="150" height="158"'));
  check(n + ': texto alternativo do selo', /alt="[^"]*Selo com a foto da Prof\. Brune em Paris/.test(s) && (!pasta.endsWith('bilingue') || s.includes('Stamp with a photo of Prof. Brune in Paris')));
  check(n + ': botão azul com base de 3px', s.includes('bgcolor="#2879B3" style="border-radius:12px;background:#2879B3;border-bottom:3px solid #17496B"'));
  check(n + ': nada do roxo antigo nem da fonte Anton', !/3D167B|7E2269|22113f|5d4f72|ece4f2|f6c4ec|Anton/i.test(s));
  check(n + ': no celular o selo encolhe e a marca não quebra', s.includes('.selo-img{width:104px!important;height:110px!important}') && s.includes('.marca{font-size:11px!important'));
  check(n + ': etiqueta numa linha só no celular', s.includes('class="etiqueta"') && s.includes('.etiqueta{font-size:10px!important;letter-spacing:.06em!important;padding:3px 9px!important;white-space:nowrap}'));
}
check('icons/selo-email.png existe e é leve (até 60 KB)', fs.existsSync(path.join(ROOT, 'icons/selo-email.png')) && fs.statSync(path.join(ROOT, 'icons/selo-email.png')).size <= 60 * 1024);
console.log(`Visual dos e-mails do Auth (cartão-postal): ${ok}/${ok + falhas} verificações${falhas ? ' — ' + falhas + ' FALHAS' : ' — OK'}`);
process.exit(falhas ? 1 : 0);
