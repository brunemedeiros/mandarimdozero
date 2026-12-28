/* Lista dos arquivos do Painel da professora e do Painel de Admin que NÃO ficam no index.html (Etapa 3 da abertura mais
   leve, 2026-12-12; docs/historico/41-abertura-mais-leve.md). Na ordem em que precisam rodar.
   Lida por shared/painel-carregador.js (baixa só para professora/admin) e pelos service-worker.js (não buscar de novo
   estes arquivos para quem nunca abriu um painel). Arquivo novo de painel entra aqui, e nunca no index.html.
   Funciona na página (window) e no service worker (self). */
(typeof self !== 'undefined' ? self : this).ARQUIVOS_PAINEL = [
  'admin-badges-ui', 'admin-badges', 'student-metrics', 'teacher-students-ui', 'admin-students', 'teacher-roster',
  'admin-plans-ui', 'admin-premium', 'privacy-draft', 'teacher-cards-ui', 'admin-flashcards', 'admin-class-logs',
  'google-calendar', 'notion-sync', 'teacher-materials-ui', 'admin-support-materials', 'review-bank', 'review-bank-class',
  'review-bank-import', 'painel/painel-ui', 'admin-analytics-calc', 'admin-analytics-ui', 'admin-analytics',
  'admin-overview-ui', 'admin-overview', 'admin-reminder-ui', 'admin-reminder', 'admin-panel', 'admin-notifications-ui',
  'admin-notifications', 'admin-reports-ui', 'admin-reports'
];
// Arquivos avulsos baixados só quando a admin precisa (fora da lista acima, que vem inteira ao abrir o painel):
//   desafios-admin: barra "Importar JSON" e "Revisar pendentes" da tela de Desafios (só o fr tem Desafios).
//   Baixado por garantirDesafiosAdmin() (shared/desafios.js) quando a tela de Desafios abre para a admin.
(typeof self !== 'undefined' ? self : this).ARQUIVOS_SOB_DEMANDA = ['desafios-admin'];
