# Estudo: não perder o progresso dos alunos do artifact ao migrar para o site (2026-11-30)

Pedido da dona (2026-11-29): "seria uma perda enorme". Complementa `docs/i18n/prompt-sessao-pt-sem-trilha.md`. **Só estudo; nada implementado.**

## Onde mora cada progresso
| Nível | O que é | Onde está | Dá para migrar? |
|---|---|---|---|
| L1 Aula | por item: nível, próxima data, último resultado, última revisão, histórico de revisões da aula | banco do artifact (`alunos/<slug>/itens`, `/revisoes`), escrito pela professora | **Sim, no servidor**, sem o aluno fazer nada |
| L2 Casa | caixas do aluno (`{box,due,seen}`, intervalos 0,1,3,7,14,30 dias) | só no navegador do aluno (`localStorage['rev-prog-<chave>']`) | **Só com ação do aluno** (nada chega ao servidor) |

## L1 (aula): o que já existe e o que falta
- `rbItemFsrsCard(item)` (`shared/review-bank-model.js:171`) já converte `level` + `last_review_date` + `last_result` num estado FSRS quando o item ainda não tem `fsrs`. Ou seja: o item importado com nível e data já vira um cartão com histórico plausível quando o aluno é vinculado ("Gerar cartões").
- O importador (`shared/review-bank-import.js`) lê `due`, `last` e `lastResult` do arquivo; a conferir no código se `nivel` entra em `level` (a conversa anterior achou que `nivel` e `proxima` eram ignorados). Se forem ignorados, é uma correção pequena e testável (`tests/banco-revisao/test_import.js`).
- Itens de português já estão no Banco do site (rotina antiga do artifact grava via ArtifactData; migração = trazer o que falta, sem duplicar, o mais recente vence, como já foi feito com Raíssa, Sandra e Eduardo, Bea e outros).
- Risco baixo; sem dado novo em produção além do que já é feito na migração de cada aluno (autorização por aluno).

## L2 (casa): opções
**A. Código de exportação (recomendada).** Na área do aluno do artifact, botão "Levar meu progresso para o site": gera um código curto/texto (JSON compactado em base64) com, por item, um identificador estável (hash de pergunta|resposta normalizadas, ou o id do item) + caixa + data + vistas. No site (Aluno > Revisão, só para quem tem cartões da professora), "Trazer meu progresso": cola o código; o site casa com os cartões e semeia o FSRS (caixa ≥ 1 → estado `review` com estabilidade = intervalo da caixa; caixa 0 → novo), **nunca sobrescrevendo um cartão que já tenha histórico no site (mais recente vence)**.
- Prós: aluno controla; sem login no artifact; nada de dado pessoal em trânsito. Contras: depende do aluno agir antes de sair (dá para a professora pedir isso no aviso da migração); o botão exige republicar o artifact (outra conversa/ler a versão atual antes).
**B. Perder o L2 e confiar no L1.** Como o L1 (a revisão feita em aula) é o que realmente agenda o Récap, o L2 é "estudo extra". Risco: aluno vê cartões que já sabia. Mitigação: o cooldown e o FSRS ajustam em 1 a 2 rodadas.
**C. Sincronização contínua do artifact para o servidor.** Descartada: exigiria login/chave no artifact e escrita aberta, contra a regra de segurança do projeto (artifact só da dona escreve).

## Casamento de itens (L2)
Chave por `hash(normalize(pergunta)|normalize(resposta))` (mesma normalização do comparador do pt: minúsculas, sem acento, sem pontuação); empate de itens iguais: o mais antigo. Itens editados depois da exportação não casam (caem no caso "novo", sem perda de nada que já existe).

## Ordem recomendada
1. Fluxo combinado (conta + vínculo + "Atualizar automaticamente") traz L1 sozinho.
2. Antes de arquivar o aluno no artifact: a professora pede que ele use "Levar meu progresso" (A) e cole no site.
3. Implementar A só depois da aprovação da dona, Staging antes; teste: ida e volta (exportar → importar → FSRS coerente; cartão com histórico não é tocado).

## Perguntas para a dona
1. Aceita a opção A (código copiado pelo aluno) ou prefere a B (só o L1) para os alunos de português?
2. Quantos dos 13 alunos de português usam o estudo em casa do artifact com frequência? (define se vale o botão)
