// Catálogo en dos PAINÉIS (Professora e Admin). Só é baixado por quem é professora/admin (I18N.loadPanel(),
// shared/i18n/i18n.js). Gerado e mantido por scripts/i18n-painel.js: chave usada SÓ pelos arquivos do painel mora
// aqui; o resto fica em en.js. Os textos seguem as mesmas regras do en.js (português não muda sem aprovação).
window.I18N_CATALOG_PAINEL = window.I18N_CATALOG_PAINEL || {};
window.I18N_CATALOG_PAINEL['en'] = {
  'admin.common.searchPlaceholder': 'Search by name or @username...', // ALTA
  'admin.common.langFilterAria': 'Filter by language', // ALTA
  'admin.common.all': 'All', // ALTA
  'admin.common.students': 'Students', // ALTA
  'admin.common.date': 'Date', // ALTA
  'admin.common.delete': 'Delete', // ALTA
  'admin.students.linkTitle': 'Link a student', // ALTA
  'admin.students.accountLabel': 'Student account', // ALTA
  'admin.students.link': 'Link', // ALTA
  'admin.students.metrics.noRecord': 'no record', // ALTA
  'admin.students.metrics.today': 'today', // ALTA
  'admin.students.metrics.yesterday': 'yesterday', // ALTA
  'admin.students.metrics.daysAgo': { one: '{n} day ago', other: '{n} days ago' }, // ALTA
  'admin.premium.adminOnly': 'Only the administration can access this section.', // ALTA
  'admin.premium.notFound': 'I couldn\'t find anyone with that @username. Check the spelling.', // ALTA
  'admin.classLogs.fieldTopic': '📌 Topic', // ALTA
  'admin.classLogs.fieldHomework': '📝 Homework', // ALTA
  'admin.classLogs.fieldObservations': '🔎 Observations', // ALTA
  'admin.classLogs.fieldNotes': '💬 Your private notes', // ALTA
  'admin.classLogs.topicOpt': 'Topic (optional)', // ALTA
  'admin.classLogs.homeworkOpt': 'Homework (optional)', // ALTA
  'admin.classLogs.observationsOpt': 'Observations (optional)', // ALTA
  'admin.classLogs.notesOpt': 'Your private notes, the student doesn\'t see them (optional)', // ALTA
  'admin.classLogs.noFields': '(no fields filled in)', // ALTA
  'admin.classLogs.searchPh': 'Search by topic, student, class or date', // ALTA
  'admin.classLogs.searchEmpty': 'No lessons match this search.', // ALTA
  'admin.classLogs.monthCount': { one: '{n} lesson', other: '{n} lessons' }, // ALTA
  'admin.classLogs.showMore': 'Show {n} more ({rest} left)', // ALTA
  'admin.classLogs.listTitle': 'Recorded classes ({n})', // ALTA
  'admin.classLogs.futureHidden': 'Showing up to today. {n} upcoming classes (created from your calendar) are in the Calendar.', // ALTA
  'admin.classLogs.showFuture': 'Show upcoming ({n})', // ALTA
  'admin.classLogs.hideFuture': 'Hide upcoming', // ALTA
  'admin.classLogs.emptyFor': 'No class recorded yet', // ALTA
  'admin.classLogs.deleteTitle': 'Delete this lesson?', // ALTA
  'admin.classLogs.deleteConfirm': 'Delete this class record? This action cannot be undone.', // ALTA
  'admin.classLogs.deleted': '✓ Record deleted.', // ALTA
  'admin.classLogs.updated': '✓ Class updated.', // ALTA
  'admin.classLogs.targetLabel': 'Whose lesson is it', // ALTA
  'admin.classLogs.moveTitle': 'Change whose lesson this is?', // ALTA
  'admin.classLogs.moveText': 'The lesson moves from "{from}" to "{to}". Its Board notice moves too, and nobody gets a notification.', // ALTA
  'admin.classLogs.moveConfirm': 'Change', // ALTA
  'admin.classLogs.moveFailed': 'Could not change whose lesson this is. Try again.', // ALTA
  'admin.classLogs.moveCommentsTitle': 'There are comments on the Board', // ALTA
  'admin.classLogs.moveCommentsText': { one: 'The lesson notice has {n} comment. It will be deleted so it doesn\'t show up on someone else\'s Board.', other: 'The lesson notices have {n} comments. They will be deleted so they don\'t show up on someone else\'s Board.' }, // ALTA
  'admin.classLogs.register': 'Record class', // ALTA
  'admin.classLogs.pickStudentsHint': 'Select this class\'s students.', // ALTA
  'admin.classLogs.newTitle': 'New class', // ALTA
  'admin.classLogs.needStudent': 'Select at least one student above to be able to record the class.', // ALTA
  'admin.classLogs.linkFirst': 'Link a student first, in the "🎓 Students" tab, to be able to record classes for them.', // ALTA
  'admin.classLogs.topicPlaceholder': 'e.g. passé composé', // ALTA
  'admin.classLogs.homeworkPlaceholder': 'e.g. exercises 1-3 on page 24', // ALTA
  'admin.classLogs.observationsPlaceholder': 'material used, book page...', // ALTA
  'admin.classLogs.notesPlaceholder': 'reminders for yourself about this class...', // ALTA
  'admin.classLogs.registeredN': '✓ Class recorded for {n} students.', // ALTA
  'admin.classLogs.registered': '✓ Class recorded.', // ALTA
  'admin.materials.descOpt': 'Description (optional)', // ALTA
  'admin.materials.deleted': '✓ Material deleted.', // ALTA
  'admin.materials.updated': '✓ Material updated.', // ALTA
  'admin.materials.titlePlaceholder': 'e.g. Passé composé summary', // ALTA
  'admin.materials.descPlaceholder': 'explanation, context of use...', // ALTA
  'admin.materials.sentN': '✓ Material sent to {n} students.', // ALTA
  'admin.materials.sent': '✓ Material sent.', // ALTA
  'admin.flashcards.badge.image': '🖼️ image', // ALTA
  'admin.flashcards.badge.audio': '🎧 audio', // ALTA
  'admin.flashcards.dest.deleteTitle': 'Delete this Deck (empty)', // ALTA
  'admin.flashcards.dest.deleteDisabledTitle': 'You can only delete a Deck with no subdecks and no cards', // ALTA
  'admin.flashcards.dest.countCards': { one: '({n} card', other: '({n} cards' }, // ALTA
  'admin.flashcards.dest.countSubdecks': { one: ', {n} subdeck', other: ', {n} subdecks' }, // ALTA
  'admin.flashcards.dest.destAria': 'Destination Deck of {username}', // ALTA
  'admin.flashcards.dest.subnamePlaceholder': 'New subdeck name (inside the chosen Deck)', // ALTA
  'admin.flashcards.dest.newSub': '+ Subdeck', // ALTA
  'admin.flashcards.dest.treeAria': 'Deck tree of {username}', // ALTA
  'admin.reports.status.novo': 'New', // ALTA
  'admin.reports.status.em_analise': 'In review', // ALTA
  'admin.reports.status.confirmado': 'Confirmed', // ALTA
  'admin.reports.status.em_desenvolvimento': 'In development', // ALTA
  'admin.reports.status.resolvido': 'Resolved', // ALTA
  'admin.reports.status.nao_reproduzido': 'Not reproduced', // ALTA
  'admin.reports.status.recusado': 'Declined', // ALTA
  'admin.reports.status.duplicado': 'Duplicate', // ALTA
  'admin.reports.priority.baixa': 'Low', // ALTA
  'admin.reports.priority.media': 'Medium', // ALTA
  'admin.reports.priority.alta': 'High', // ALTA
  'admin.reports.priority.critica': 'Critical', // ALTA
  'admin.reports.lang.frances': 'French', // ALTA
  'admin.reports.lang.mandarim': 'Chinese', // ALTA
  'admin.reports.screen.path': 'Study', // ALTA
  'admin.reports.screen.challenges': 'Challenges', // ALTA
  'admin.reports.screen.dictation': 'Dictation', // ALTA
  'admin.reports.screen.progress': 'Progress', // ALTA
  'admin.reports.screen.goals': 'Goals', // ALTA
  'admin.reports.screen.leaderboard': 'Leaderboard', // ALTA
  'admin.reports.screen.settings': 'Settings', // ALTA
  'admin.reports.reporter.loggedNoProfile': 'logged-in account (profile not found)', // ALTA
  'admin.reports.reporter.guest': 'guest', // MÉDIA
  'admin.reports.ctx.none': '(no additional context)', // ALTA
  'admin.reports.filter.allStatus': 'All statuses', // ALTA
  'admin.reports.filter.kindAll': 'Problems and suggestions', // ALTA
  'admin.reports.filter.kindProblems': 'Problems only', // ALTA
  'admin.reports.filter.kindSuggestions': 'Suggestions only', // ALTA
  'admin.reports.filter.allLanguages': 'All languages', // ALTA
  'admin.reports.row.details': 'View details', // ALTA
  'admin.reports.empty': 'No reports found with this filter.', // ALTA
  'admin.reports.none': 'No reports yet.', // ALTA
  'admin.reports.hint': 'Sent through the ⚑ flag (top bar, user menu or inside exercises). Guests can report too. Reports with no account and no email appear as "guest".', // ALTA
  'admin.reports.detail.suggestion': '💡 Suggestion', // ALTA
  'admin.reports.detail.problem': '⚑ Problem', // ALTA
  'admin.reports.detail.notInformed': '(not provided)', // ALTA
  'admin.reports.detail.screenshotView': '📎 View attached screenshot', // ALTA
  'admin.reports.detail.screenshotError': "Couldn't open the screenshot. Please try again in a moment.", // ALTA
  'admin.reports.detail.screenshotNone': '(no screenshot attached)', // ALTA
  'admin.reports.reply.lastSentTo': 'Last reply sent on {date} to {email}:', // ALTA
  'admin.reports.reply.lastSent': 'Last reply sent on {date}:', // ALTA
  'admin.reports.reply.err.forbidden': 'Session without admin permission. Sign in again.', // ALTA
  'admin.reports.reply.err.report_not_found': 'This report was not found.', // ALTA
  'admin.reports.reply.err.no_email': 'No email associated with this report.', // ALTA
  'admin.reports.reply.err.email_not_configured': 'Email sending is not yet configured on the server (RESEND_API_KEY/RESEND_FROM_EMAIL).', // ALTA
  'admin.reports.reply.err.resend_failed': 'We couldn\'t send the email right now. Try again in a moment.', // ALTA
  'admin.reports.reply.err.missing_fields': 'Fill in the subject and message.', // ALTA
  'admin.reports.reply.err.placeholder': 'Replace the text in brackets with your reply before sending.', // ALTA (needs_review)
  'admin.reports.reply.langPt': 'The email goes out in Portuguese, the language of the person\'s site. Write the message in Portuguese.', // ALTA (needs_review)
  'admin.reports.reply.langEn': 'The email goes out in English, the language of the person\'s site.', // ALTA (needs_review)
  'admin.reports.reply.langGuess': '(Older report: the language was picked from the course.)', // ALTA (needs_review)
  'admin.reports.reply.err.generic': 'We couldn\'t send the reply right now.', // ALTA
  'admin.reports.toast.updated': '✓ Report updated.', // ALTA
  'admin.reports.reply.send': 'Send reply', // ALTA
  'admin.reports.toast.replySent': '✓ Reply sent to {to}.', // ALTA
  'admin.notifications.event.xp_earned': '⭐ XP earned', // ALTA
  'admin.notifications.event.achievement_unlocked': '🏅 Badge unlocked', // ALTA
  'admin.notifications.event.mission_completed': '🎯 Mission completed', // ALTA
  'admin.notifications.event.streak_completed': '🔥 Streak kept', // ALTA
  'admin.notifications.event.featured_badge_reminder': '🏅 Featured badge reminder', // ALTA
  'admin.notifications.event.user_inactive_1': '👋 Re-engagement: 1 day inactive', // MÉDIA
  'admin.notifications.event.user_inactive_3': '👋 Re-engagement: 3 days inactive', // MÉDIA
  'admin.notifications.event.user_inactive_5': '👋 Re-engagement: 5 days inactive', // MÉDIA
  'admin.notifications.event.user_inactive_7': '👋 Re-engagement: 7 days inactive', // MÉDIA
  'admin.notifications.event.user_inactive_9': '👋 Re-engagement: 9 days inactive', // MÉDIA
  'admin.notifications.event.user_inactive_15': '👋 Re-engagement: 15 days inactive', // MÉDIA
  'admin.notifications.event.user_inactive_20': '👋 Re-engagement: 20 days inactive', // MÉDIA
  'admin.notifications.event.user_inactive_30': '👋 Re-engagement: 30 days inactive', // MÉDIA
  'admin.notifications.hint.xp_earned': 'amount of XP earned', // ALTA
  'admin.notifications.hint.achievement_unlocked': 'badge name and emoji', // ALTA
  'admin.notifications.hint.mission_completed': 'text and icon of the completed Daily Mission', // ALTA
  'admin.notifications.hint.streak_completed': 'streak days', // ALTA
  'admin.notifications.hint.none': '(no placeholders)', // ALTA
  'admin.notifications.err.duplicate': 'An identical variant already exists (same event/channel/language/text).', // ALTA
  'admin.notifications.err.eventId': 'Give a valid event identifier (e.g. xp_earned).', // ALTA
  'admin.notifications.err.bodyRequired': 'Write the notification text.', // ALTA
  'admin.notifications.err.createFailed': 'We couldn\'t create it right now.', // ALTA
  'admin.notifications.channel.emailLower': 'email', // ALTA
  'admin.notifications.channel.inAppLower': 'in the app', // ALTA
  'admin.notifications.status.active': 'active', // ALTA
  'admin.notifications.status.inactive': 'disabled', // ALTA
  'admin.notifications.btn.deactivate': 'Disable', // ALTA
  'admin.notifications.btn.activate': 'Enable', // ALTA
  'admin.notifications.btn.edit': 'Edit', // ALTA
  'admin.notifications.rule.title': '⭐ "XP earned" rule', // ALTA
  'admin.notifications.rule.hint': 'Controls when the XP notification fires, not its text (that is in the variants below). Reviews of well-known words give very low XP on purpose; below the minimum, the notification is not even created.', // ALTA
  'admin.notifications.rule.minXp': 'Minimum XP to notify', // ALTA
  'admin.notifications.rule.minXpPh': 'e.g. 5 (0 or empty = no minimum)', // ALTA
  'admin.notifications.rule.cooldown': 'Minimum interval between notifications (minutes)', // ALTA
  'admin.notifications.rule.dailyCap': 'Maximum per day', // ALTA
  'admin.notifications.rule.save': 'Save rule', // ALTA
  'admin.notifications.new.title': 'New variant', // ALTA
  'admin.notifications.new.event': 'Event', // ALTA
  'admin.notifications.new.eventPh': 'e.g. xp_earned', // ALTA
  'admin.notifications.new.lang': 'Site language', // ALTA -- Etapa 7 lote 1b (needs_review)
  'admin.notifications.new.channel': 'Channel', // ALTA
  'admin.notifications.new.channelInApp': '📱 In the app', // ALTA
  'admin.notifications.new.channelEmail': '📧 Email', // ALTA
  'admin.notifications.new.hint': 'Push does not appear here: it reuses the text of the "In the app" variant of the same event, with no pool of its own. In email, the title becomes the subject. Placeholders like {{amount}}/{{days}} are replaced with the real event data. See the hint for each event above.', // ALTA
  'admin.notifications.new.titleLabel': 'Title (optional)', // ALTA
  'admin.notifications.new.titlePh': 'e.g. New achievement!', // ALTA
  'admin.notifications.new.icon': 'Emoji (optional)', // ALTA
  'admin.notifications.new.body': 'Text', // ALTA
  'admin.notifications.new.bodyPh': 'How about 5 minutes of study today? 🙂', // ALTA -- Etapa 4: aprovado pela dona
  'admin.notifications.new.create': 'Create variant', // ALTA
  'admin.notifications.empty': 'No variants created yet.', // ALTA
  'admin.notifications.toast.ruleSaved': '✓ Rule saved.', // ALTA
  'admin.notifications.toast.created': '✓ Variant created.', // ALTA
  'admin.notifications.toast.updated': '✓ Variant updated.', // ALTA
  'admin.notifications.confirm.delete': 'Delete this notification variant?', // ALTA
  'admin.badges.err.idShort': 'Badge ID must have at least 2 characters (lowercase letters, numbers or _).', // ALTA
  'admin.badges.err.name': 'Give the badge a name.', // ALTA
  'admin.badges.err.icon': 'Choose an emoji for the badge.', // ALTA
  'admin.badges.err.idExists': 'A badge with the id "{id}" already exists.', // ALTA
  'admin.badges.err.createFailed': 'We couldn\'t create the badge right now.', // ALTA
  'admin.badges.err.idChangeFailed': 'We couldn\'t change the id right now.', // ALTA
  'admin.badges.err.migrateFailed': 'The new badge was created, but the old grants couldn\'t be migrated. Try again.', // ALTA
  'admin.badges.err.alreadyHas': '@{username} already has this badge.', // ALTA
  'admin.badges.err.grantFailed': 'We couldn\'t grant it right now.', // ALTA
  'admin.badges.grant.createFirst': 'Create a badge first', // ALTA
  'admin.badges.members': { one: '{n} person', other: '{n} people' }, // ALTA
  'admin.badges.catalog.empty': 'No badges created yet.', // ALTA
  'admin.badges.grants.revoke': 'Revoke', // ALTA
  'admin.badges.grants.empty': 'No badges granted yet.', // ALTA
  'admin.badges.create.title': 'Create new badge', // ALTA
  'admin.badges.create.idPh': 'e.g. contributor', // ALTA
  'admin.badges.create.name': 'Name', // ALTA
  'admin.badges.create.namePh': 'e.g. Contributor', // ALTA
  'admin.badges.create.icon': 'Emoji', // ALTA
  'admin.badges.create.descPh': 'e.g. Helped suggest improvements to the site', // ALTA -- Etapa 7 lote 1b (needs_review)
  'admin.badges.create.btn': 'Create badge', // ALTA
  'admin.badges.grant.title': 'Grant badge', // ALTA
  'admin.badges.grant.badge': 'Badge', // ALTA
  'admin.badges.grant.username': '@username of the recipient', // ALTA
  'admin.badges.grant.usernamePh': 'username', // ALTA
  'admin.badges.grant.note': 'Note (optional, only for you)', // ALTA
  'admin.badges.grant.notePh': 'e.g. reported the streak bug', // ALTA
  'admin.badges.grant.btn': 'Grant', // ALTA
  'admin.badges.builtin.title': 'Automatic badges', // ALTA
  'admin.badges.catalog.title': 'Catalog (created by you)', // ALTA
  'admin.badges.grants.title': 'Current grants', // ALTA
  'admin.badges.toast.created': '✓ Badge "{name}" created.', // ALTA
  'admin.badges.grant.createBefore': 'Create a badge before granting.', // ALTA
  'admin.badges.toast.granted': '✓ Badge granted to @{username}.', // ALTA
  'admin.badges.confirm.delete': 'Delete this badge and all its grants?', // ALTA
  'admin.badges.manage.empty': 'Nobody has created a profile yet.', // ALTA
  'admin.badges.manage.notePh': 'note', // ALTA
  'admin.badges.toast.members': '✓ Badge members updated.', // ALTA
  'admin.badges.toast.updated': '✓ Badge "{name}" updated.', // ALTA
  'admin.analytics.tab.path': '🗺️ Path', // ALTA -- "Path", escolha da dona (2026-10-19)
  'admin.analytics.tab.review': '🔁 Review', // ALTA
  'admin.analytics.tab.conjugaison': '📝 Conjugation', // ALTA
  'admin.analytics.tab.dictation': '🎧 Dictations', // ALTA
  'admin.analytics.tab.challenges': '🎯 Challenges', // ALTA
  'admin.analytics.tab.leaderboard': '🏆 Leaderboard', // ALTA
  'admin.analytics.tab.profile': '👤 My profile', // ALTA
  'admin.analytics.tab.progress': '📈 Progress', // ALTA
  'admin.analytics.tab.settings': '⚙️ Settings', // ALTA
  'admin.analytics.tab.admin_badges': '🛠️ Admin panel', // ALTA
  'admin.analytics.lesson.vocab_lesson': '📘 Vocabulary lesson', // ALTA
  'admin.analytics.lesson.unit_checkpoint': '✅ Unit completed', // ALTA -- Etapa 7 (needs_review)
  'admin.analytics.lesson.flashcard_review': '🔁 Card session', // ALTA -- Etapa 7 (needs_review)
  'admin.analytics.lesson.speed_review': '⚡ Quick review', // ALTA -- Etapa 7 (needs_review)
  'admin.analytics.lesson.match_game': '🧩 Memory game', // ALTA
  'admin.analytics.lesson.hanzi_lesson': '汉 Hanzi lesson', // ALTA
  'admin.analytics.lesson.hanzi_review': '汉 Hanzi review', // ALTA
  'admin.analytics.lesson.dictation': '🎧 Dictation', // ALTA
  'admin.analytics.lesson.conjugation_session': '📝 Conjugation session', // ALTA
  'admin.analytics.lesson.challenge': '🎯 Challenge completed', // ALTA
  'admin.analytics.device.mobile': '📱 Mobile', // ALTA
  'admin.analytics.techErr.js_error': '🐞 JavaScript error', // ALTA
  'admin.analytics.techErr.unhandled_rejection': '🐞 Unhandled promise rejection', // ALTA
  'admin.analytics.techErr.audio_load_failed': '🔇 Audio failed to load', // ALTA
  'admin.analytics.techErr.audio_play_failed': '🔇 Audio failed to play (manual click)', // ALTA
  'admin.analytics.techErr.save_failed': '💾 Failed to save progress', // ALTA
  'admin.analytics.period.today': 'Today', // ALTA
  'admin.analytics.period.yesterday': 'Yesterday', // ALTA
  'admin.analytics.period.last7': 'Last 7 days', // ALTA
  'admin.analytics.period.last30': 'Last 30 days', // ALTA
  'admin.analytics.period.thisMonth': 'This month', // ALTA
  'admin.analytics.period.lastMonth': 'Last month', // ALTA
  'admin.analytics.period.last90': 'Last 90 days', // ALTA
  'admin.analytics.period.custom': 'Custom', // ALTA
  'admin.analytics.levelUnknown': 'Unknown level', // ALTA
  'admin.analytics.unknown': 'unknown', // ALTA
  'admin.analytics.freq.1': '1 day', // ALTA
  'admin.analytics.freq.2_4': '2–4 days', // ALTA
  'admin.analytics.freq.5_9': '5–9 days', // ALTA
  'admin.analytics.freq.10': '10+ days', // ALTA
  'admin.analytics.delta.new': 'new', // ALTA
  'admin.analytics.students': { one: '{n} student', other: '{n} students' }, // ALTA
  'admin.analytics.noData': 'No data in the selected period.', // ALTA
  'admin.analytics.compareWith': 'comparing with {since} – {until}', // ALTA
  'admin.analytics.filter.period': 'Period', // ALTA
  'admin.analytics.filter.device': 'Device', // ALTA
  'admin.analytics.filter.allDevices': 'All devices', // ALTA
  'admin.analytics.filter.compare': 'Compare with previous period', // ALTA
  'admin.analytics.filter.periodLine': 'Period: {range}', // ALTA
  'admin.analytics.exclude.toastOn': '✓ Your activity will no longer be recorded in Analytics.', // ALTA
  'admin.analytics.exclude.toastOff': '✓ Your activity will now be recorded in Analytics (marked as admin).', // ALTA
  'admin.analytics.exclude.title': 'Exclude my activity from Analytics', // ALTA
  'admin.analytics.exclude.sub': 'Your browsing and lessons as admin are not counted in student metrics. Turn it off only if you want to generate test data on purpose, using your own account.', // ALTA
  'admin.analytics.noEvents': 'No student events recorded in the selected period.', // ALTA
  'admin.analytics.subtab.resumo': 'Summary', // ALTA
  'admin.analytics.subtab.atividade': 'Activity', // ALTA
  'admin.analytics.subtab.retencao': 'Retention', // ALTA
  'admin.analytics.subtab.navegacao': 'Navigation', // ALTA
  'admin.analytics.subtab.exercicios': 'Exercises', // ALTA
  'admin.analytics.subtab.progressao': 'Progression', // ALTA
  'admin.analytics.subtab.engajamento': 'Engagement', // ALTA
  'admin.analytics.subtab.idioma': 'Language', // ALTA
  'admin.analytics.subtab.dispositivos': 'Devices', // ALTA
  'admin.analytics.subtab.tecnologia': 'Technology', // ALTA
  'admin.analytics.subnav.aria': 'Analytics section', // ALTA
  'admin.analytics.resumo.rateNA': 'Completion rate unavailable: nobody started an exercise of the types counted here (cards, quick review, memory game, hanzi, dictation, conjugation) in this period.', // ALTA -- Etapa 7 (needs_review)
  'admin.analytics.resumo.rateNote': 'The completion rate only uses exercises that have a recorded "start" (cards, quick review, memory game, hanzi, dictation, conjugation). Vocabulary lessons and completed units are not part of this calculation because we only know when they end, not when they start. That is why "Exercises completed" (above) is larger than "Exercises started": it adds up ALL types, those with a start and those without. To see each type separately, check the Exercises tab.', // ALTA -- Etapa 7 (needs_review)
  'admin.analytics.kpi.activeStudents': 'Active students', // ALTA
  'admin.analytics.kpi.activeStudentsNote': 'different students who used the site in the period', // ALTA -- Etapa 7 lote 1b (needs_review)
  'admin.analytics.kpi.newStudents': 'New students', // ALTA
  'admin.analytics.kpi.newStudentsNote': 'accounts created within the period', // ALTA
  'admin.analytics.kpi.sessions': 'Sessions', // ALTA
  'admin.analytics.kpi.sessionsNote': 'each visit to the site counts as 1 session (the same student opening it 3 times a day = 3 sessions)', // ALTA -- Etapa 7 lote 1b (needs_review)
  'admin.analytics.kpi.started': 'Exercises started', // ALTA
  'admin.analytics.kpi.startedNote': 'only the types that record when the student starts (see note below)', // ALTA
  'admin.analytics.kpi.completed': 'Exercises completed', // ALTA
  'admin.analytics.kpi.completedNote': 'any type of exercise or lesson finished', // ALTA
  'admin.analytics.kpi.rate': 'Completion rate', // ALTA
  'admin.analytics.kpi.rateNote': 'of those who started an exercise, what % finished', // ALTA
  'admin.analytics.kpi.time': 'Study time (estimated)', // ALTA
  'admin.analytics.kpi.timeNote': 'rough estimate, not the actual time spent; see note below', // ALTA
  'admin.analytics.resumo.timeNote': '"Study time" is an approximation: for each session, we measure from the first to the last recorded event and add everything up. If a student stays idle in the middle (e.g. leaves to do something else and comes back), that idle time is also counted. It is not an active-use stopwatch.', // ALTA
  'admin.analytics.resumo.xpNote': 'Want to see total XP and streak? That is in the Engagement tab, not here in the Summary.', // ALTA
  'admin.analytics.ativ.newActive': 'New (active in the period)', // ALTA
  'admin.analytics.ativ.returning': 'Returning', // ALTA
  'admin.analytics.ativ.note': '"New" = account created within the selected period (via profiles.created_at); "returning" = already existed before that. See limitations about accounts created before automatic profile creation.', // ALTA
  'admin.analytics.ativ.activeByDay': 'Active students per day', // ALTA
  'admin.analytics.ativ.sessionsByDay': 'Sessions per day', // ALTA
  'admin.analytics.ativ.frequency': 'Study frequency (active days in the period)', // ALTA
  'admin.analytics.nav.areas': 'Areas (tabs)', // ALTA
  'admin.analytics.nav.features': 'Features (exercise types)', // ALTA
  'admin.analytics.nav.featuresNote': 'Counts start + completion together (total use), not just completions.', // ALTA
  'admin.analytics.ex.col.exercise': 'Exercise', // ALTA
  'admin.analytics.ex.col.started': 'Start.', // ALTA
  'admin.analytics.ex.col.done': 'Done', // ALTA
  'admin.analytics.ex.col.rate': 'Rate', // ALTA
  'admin.analytics.ex.col.score': 'Score', // ALTA
  'admin.analytics.ex.byType': 'Exercises by type', // ALTA
  'admin.analytics.ex.note': '"—" = no start event (vocab_lesson/unit_checkpoint/challenge) or no score concept for that type. Popularity (completed) and performance (average score) are separate columns on purpose: a heavily done exercise is not necessarily an exercise with a high score.', // ALTA
  'admin.analytics.funnel.started': 'Started', // ALTA
  'admin.analytics.funnel.completed': 'Completed', // ALTA
  'admin.analytics.funnel.goodScore': 'Scored well ✓', // ALTA
  'admin.analytics.funnel.avgScore': 'Average score', // ALTA
  'admin.analytics.funnel.title': 'Funnel: started → completed → scored well', // ALTA
  'admin.analytics.funnel.note': 'Only types with a start event enter the funnel (same limitation as the overall completion rate). "Answered" (per individual question) does not exist as an event: the funnel goes straight from "started" to "completed". "Scored well" = average score ≥ 80%, same cutoff as the "Score over 80%" challenge.', // ALTA
  'admin.analytics.funnel.empty': 'No type with a start event had activity in the period.', // ALTA
  'admin.analytics.lang.events': 'Events by language', // ALTA
  'admin.analytics.lang.filterActive': 'Language filter active ({lang}). To compare languages side by side, select "All languages" in the filter above.', // ALTA
  'admin.analytics.lang.note': 'Segmentation by level/feature/exercise/cohort/user type already exists in the Progression, Exercises and Retention tabs and in the "Exclude my activity" toggle, so it is not repeated here as global filters to avoid meaningless combinations (e.g. level does not apply to a "tab_switch").', // ALTA
  'admin.analytics.prog.byLevel': 'Students by level', // ALTA
  'admin.analytics.prog.levelNote': 'Only covers units of the site language in which this Panel is open now. Events from the other language fall under "Unknown level" (each site only loads its own language content).', // ALTA -- Etapa 7 lote 1b (needs_review)
  'admin.analytics.prog.units': 'Units completed per student', // ALTA -- Etapa 7 (needs_review)
  'admin.analytics.prog.unitsNote': 'Not every unit has internal lessons (e.g. grammar units in French): those count as a single block of exercises, and completing them counts as a completed unit with no matching "lesson completed". Units with lessons only count as completed after going through all of them. That is why a student can appear here with more completed units than completed lessons.', // ALTA -- Etapa 7 (needs_review)
  'admin.analytics.prog.lessons': 'Lessons completed per student', // ALTA
  'admin.analytics.prog.lessonsNote': '"Level advancement" (speed of progression between levels over time) is left for a future stage: it would require tracking the same account across several periods, not just one slice.', // ALTA
  'admin.analytics.dev.noData': 'All events in the period are from before device collection existed (migration 009), which is why they fall under "unknown". New data is already classified.', // ALTA
  'admin.analytics.dev.type': 'Device type', // ALTA
  'admin.analytics.dev.browser': 'Browser', // ALTA
  'admin.analytics.dev.os': 'Operating system', // ALTA
  'admin.analytics.dev.osNote': 'Classification by navigator.userAgent (simple heuristic, no library). It is not 100% accurate, but it is enough for the site\'s own measurement (Google Analytics, with consent, is separate).', // ALTA
  'admin.analytics.eng.perSession': 'Exercises/session', // ALTA
  'admin.analytics.eng.reviewsDone': 'Reviews completed', // ALTA
  'admin.analytics.eng.challengesDone': 'Challenges completed', // ALTA
  'admin.analytics.eng.freqNote': 'Study frequency (active days per student) is already in the Activity tab, so it is not repeated here.', // ALTA
  'admin.analytics.eng.gamification': 'Gamification', // ALTA
  'admin.analytics.eng.xpTotal': 'Total XP (current week)', // ALTA
  'admin.analytics.eng.xpAvg': 'Average XP/student (current week)', // ALTA
  'admin.analytics.eng.streakAvg': 'Average streak (days)', // ALTA
  'admin.analytics.eng.streakNote': 'proxy calculated from events', // ALTA
  'admin.analytics.eng.streakMax': 'Longest streak (days)', // ALTA
  'admin.analytics.eng.badges': 'Achievements granted', // ALTA
  'admin.analytics.eng.leaderboardViews': 'Leaderboard views', // ALTA
  'admin.analytics.eng.badgedStudents': { one: '{n} student received', other: '{n} students received' }, // ALTA
  'admin.analytics.eng.xpNote2': 'Streak is an approximation calculated from the days with recorded activity, not the site\'s "official" streak (which has its own rules such as rest days and lives outside the reach of this panel).', // ALTA -- Etapa 7 lote 1b (needs_review)
  'admin.analytics.eng.badgedSuffix': 'at least one achievement in the period.', // ALTA
  'admin.analytics.eng.xpNote1': 'XP uses the same week (Monday to Sunday) already shown in the Leaderboard. It is not "XP earned in the period selected above", it is always the current week. "Average XP/student" divides by the total of active students in the period (not just those who already earned XP this specific week). An active student with no XP this week still counts, with 0.', // ALTA
  'admin.analytics.tech.errors': 'Errors and failures', // ALTA
  'admin.analytics.tech.total': 'Recorded errors', // ALTA
  'admin.analytics.tech.affected': 'Affected students', // ALTA
  'admin.analytics.tech.noErrors': 'No technical errors recorded in the period.', // ALTA
  'admin.analytics.tech.note': 'Covers JavaScript errors, rejected promises, audio load/play failures and progress save failures, all deduplicated per session (a repeating error does not inflate the count). There is no video category: the site has no video content.', // ALTA -- Etapa 7 lote 1b (needs_review)
  'admin.analytics.tech.perf': 'Performance', // ALTA
  'admin.analytics.tech.loadAvg': 'Average load time', // ALTA
  'admin.analytics.tech.loadMedian': 'Median load time', // ALTA
  'admin.analytics.tech.samples': { one: '{n} session measured (Navigation Timing API, one record per page load).', other: '{n} sessions measured (Navigation Timing API, one record per page load).' }, // ALTA
  'admin.analytics.tech.noPerf': 'No performance measurements in the period.', // ALTA
  'admin.analytics.tech.separateNote': 'This tab is conceptually separate from Learning/Product: it never adds technical errors together with completion rate, average score, etc. A low TECHNICAL score here does not mean the content is hard, and the opposite also holds.', // ALTA
  'admin.analytics.ret.empty': 'No accounts found to build cohorts.', // ALTA
  'admin.analytics.ret.title': 'Retention by cohort (signup week)', // ALTA
  'admin.analytics.ret.col.cohort': 'Cohort', // ALTA
  'admin.analytics.ret.col.d1': 'Day 1', // ALTA
  'admin.analytics.ret.col.d7': 'Day 7', // ALTA
  'admin.analytics.ret.col.d14': 'Day 14', // ALTA
  'admin.analytics.ret.col.d30': 'Day 30', // ALTA
  'admin.analytics.ret.note': 'Cohort = students whose account was created in the same week (Monday to Sunday). "Day N" = had at least one recorded activity on the calendar day that falls exactly N days after account creation; "—" when the cohort has not yet completed that number of days (never shown as 0%). Uses the full available history (up to the 5000 most recent events), not the period filter in the controls above: retention is a question about all time, not a window.', // ALTA
  'admin.modal.manageBadge.hint': 'Check who should have this badge. Unchecking removes it.', // ALTA
  'admin.modal.saveChanges': 'Save changes', // ALTA
  'admin.modal.editTemplate.title': 'Edit variant', // ALTA
  'admin.modal.report.description': 'Description', // ALTA
  'admin.modal.report.expected': 'What the person expected', // ALTA
  'admin.modal.report.severity': 'Perceived severity', // ALTA
  'admin.modal.report.context': 'Context captured automatically', // ALTA
  'admin.modal.report.status': 'Status', // ALTA
  'admin.modal.report.priority': 'Technical priority', // ALTA
  'admin.modal.report.note': 'Internal note', // ALTA
  'admin.modal.report.subject': 'Subject', // ALTA
  'admin.modal.report.message': 'Message', // ALTA
  'admin.modal.report.priorityNone': '(not set)', // ALTA
  'admin.modal.report.notePh': 'Only the team sees this', // ALTA
  'admin.modal.report.replyByEmail': 'Reply by email', // ALTA
  'admin.modal.report.replyPh': 'Thank you for letting us know! ...', // ALTA
  'admin.modal.report.noEmail': 'No email associated with this report (guest who did not provide an email). It is not possible to reply.', // ALTA
  'lang.name.pt-BR': 'Portuguese', // ALTA
  'lang.name.en': 'English', // ALTA
  'admin.overview.title': 'Overview', // ALTA
  'admin.overview.sub': 'How accounts and your students are doing, all in one place.', // ALTA
  'admin.overview.filter.period': 'Period', // ALTA
  'admin.overview.period.7': '7 days', // ALTA
  'admin.overview.period.30': '30 days', // ALTA
  'admin.overview.period.90': '90 days', // ALTA
  'admin.overview.filter.scope': 'Who', // ALTA
  'admin.overview.scope.mine': 'My students', // ALTA
  'admin.overview.scope.others': 'Other accounts', // ALTA
  'admin.overview.scope.all': 'All accounts', // ALTA
  'admin.overview.filter.language': 'Language', // ALTA
  'admin.overview.lang.all': 'All', // ALTA
  'admin.overview.kpi.students': 'Students', // ALTA
  'admin.overview.kpi.accounts': 'Accounts', // ALTA
  'admin.overview.kpi.active': 'Studied in the period', // ALTA
  'admin.overview.kpi.activeDetail': 'At least 1 day with study', // ALTA
  'admin.overview.kpi.engagement': 'Average engagement', // ALTA
  'admin.overview.kpi.engagementDetail': 'Days with study in the last 7 days', // ALTA
  'admin.overview.kpi.new': 'New sign-ups', // ALTA
  'admin.overview.kpi.premium': 'Premium', // ALTA
  'admin.overview.chart.activity.title': 'Visits and study per day', // ALTA
  'admin.overview.chart.sessions': 'Visits', // ALTA
  'admin.overview.chart.active': 'Studied', // ALTA
  'admin.overview.chart.signups.title': 'Sign-ups per day', // ALTA
  'admin.overview.chart.signups': 'Sign-ups', // ALTA
  'admin.overview.chart.aria': '{title}: from {from} to {to}, at most {max} in one day.', // ALTA
  'admin.overview.chart.tableCaption': '{title}: values per day', // ALTA
  'admin.overview.chart.col.day': 'Day', // ALTA
  'admin.overview.chart.empty': 'Nothing in this period.', // ALTA
  'admin.overview.eng.title': 'Engagement in the last 7 days', // ALTA
  'admin.overview.eng.note': 'Counts days with real study (lesson, review, challenge, dictation, conjugation) today and in the 6 days before, whatever period is chosen. Just opening the site doesn\'t count. Click a band to see who is in it.', // ALTA
  'admin.overview.eng.title4w': 'Engagement in the last 4 weeks', // ALTA
  'admin.overview.eng.note4w': 'Counts days with real study (lesson, review, challenge, dictation, conjugation) today and in the 27 days before, whatever period is chosen. Just opening the site doesn\'t count. Click a band to see who is in it.', // ALTA
  'admin.overview.eng.windowLabel': 'Engagement window', // ALTA
  'admin.overview.eng.error4w': 'Couldn\'t load the 4-week engagement.', // ALTA
  'admin.overview.bandRange4w.nenhum': '0 days', // ALTA
  'admin.overview.bandRange4w.baixo': '1 to 5 days', // ALTA
  'admin.overview.bandRange4w.medio': '6 to 13 days', // ALTA
  'admin.overview.bandRange4w.alto': '14 days or more', // ALTA
  'admin.overview.list.newAccount4w': 'new account (less than 4 weeks)', // ALTA
  'admin.overview.band.nenhum': 'None', // ALTA
  'admin.overview.band.baixo': 'Low', // ALTA
  'admin.overview.band.medio': 'Medium', // ALTA
  'admin.overview.band.alto': 'High', // ALTA
  'admin.overview.band.altissimo': 'Very high', // ALTA
  'admin.overview.bandRange.nenhum': '0 days', // ALTA
  'admin.overview.bandRange.baixo': '1 day', // ALTA
  'admin.overview.bandRange.medio': '2 to 3 days', // ALTA
  'admin.overview.bandRange.alto': '4 to 5 days', // ALTA
  'admin.overview.bandRange.altissimo': '6 to 7 days', // ALTA
  'admin.overview.list.people': { one: '{n} person', other: '{n} people' }, // ALTA
  'admin.overview.list.days': { one: '{n} day with study', other: '{n} days with study' }, // ALTA
  'admin.overview.list.newAccount': 'new account (less than 7 days)', // ALTA
  'admin.overview.list.openFicha': 'Open details', // ALTA
  'admin.overview.list.empty': 'No one here.', // ALTA
  'admin.overview.sit.title': 'Students\' status', // ALTA
  'admin.overview.sit.note': 'Challenges and Dictations don\'t count here yet (only in engagement), so someone can be "High" in engagement and "Stopped" in status.', // ALTA
  'admin.overview.sit.failed': { one: 'Couldn\'t read {n} student right now; they are left out of the count.', other: 'Couldn\'t read {n} students right now; they are left out of the count.' }, // ALTA
  'admin.overview.rev.title': 'Reviews done in the period', // ALTA
  'admin.overview.rev.home': 'At home', // ALTA
  'admin.overview.rev.class': 'In class', // ALTA
  'admin.overview.rev.col.student': 'Student', // ALTA
  'admin.overview.rev.note': 'At home = cards the student answered on the site. In class = cards from Class mode. A review is never counted in both.', // ALTA
  'admin.overview.rev.error': 'Couldn\'t load the reviews.', // ALTA
  'admin.overview.plans.title': 'Plan', // ALTA
  'admin.overview.plans.free': 'Free', // ALTA
  'admin.overview.plans.premium': 'Premium', // ALTA
  'admin.overview.plans.note': 'You (admin and teacher) are left out of the counts. Cancelled, expired and pending payment will show up here once there are sales on the site.', // ALTA
  'admin.overview.foot.tz': 'Days are counted in Brasília time. Analytics still counts in UTC, so the daily numbers there may differ a little.', // ALTA
  'admin.overview.note.noSite': '{lang}: the site for this language is not open yet, so Engagement and "At home" stay at zero. "In class" comes from reviews done in Review Bank class mode, and Students\' status uses the last study day saved on the account.', // ALTA
  'admin.overview.xp.title': 'Unusual XP', // ALTA
  'admin.overview.xp.note': 'Accounts with {limit} XP or more in a week, over the last 2 weeks (the real record is about 2,000). The site caps XP at {cap} per week for each language. It may just be a lot of studying; worth a look.', // ALTA
  'admin.overview.xp.amount': '{n} XP in the week of {week}', // ALTA
  'admin.overview.xp.capped': 'hit the cap', // ALTA
  'admin.overview.exit.title': 'New-cards email: why people leave', // ALTA
  'admin.overview.exit.kpi.total': 'Answers', // ALTA
  'admin.overview.exit.kpi.weekly': 'On the weekly summary now', // ALTA
  'admin.overview.exit.reason.muitos_emails': 'I get too many emails', // ALTA
  'admin.overview.exit.reason.sem_tempo': 'I have no time right now', // ALTA
  'admin.overview.exit.reason.cartoes_nao_servem': 'The cards are not useful to me', // ALTA
  'admin.overview.exit.reason.sem_interesse': 'I am no longer interested', // ALTA
  'admin.overview.exit.reason.prefiro_site': 'I prefer to see everything on the site', // ALTA
  'admin.overview.exit.reason.outro': 'Another reason', // ALTA
  'admin.overview.exit.weeklyOf': '({n} chose the weekly summary)', // ALTA
  'admin.overview.exit.others': 'What they wrote under "Another reason"', // ALTA
  'admin.overview.exit.more': 'Show {n} more', // ALTA
  'admin.overview.exit.weekOf': 'week of {day}', // ALTA
  'admin.overview.exit.empty': 'No answers yet. When someone leaves through the email link and picks a reason, it shows up here.', // ALTA
  'admin.overview.exit.note': 'Anonymous answers from the "Stop receiving" page: we only save the week and the reason, never the account or the time.', // ALTA
  'admin.overview.empty.scope': 'No accounts for this choice.', // ALTA
  'admin.overview.error': 'Couldn\'t load the Overview.', // ALTA
  'admin.overview.retry': 'Try again', // ALTA
  'admin.overview.week.title': 'Which day of the week people study most', // ALTA
  'admin.overview.week.avg': '{n} per day on average', // ALTA
  'admin.overview.week.top': 'most study', // ALTA
  'admin.overview.week.note': 'Average number of people who studied on each weekday in the chosen period (Brasília time). Helps decide when to send notices.', // ALTA
  'admin.overview.week.noteShort': 'With 7 days, each weekday appears only once. Choose 30 or 90 days to see a more reliable pattern.', // ALTA
  'admin.overview.att.title': 'Needs your attention', // ALTA
  'admin.overview.att.allClear': 'All caught up ✓', // ALTA
  'admin.overview.att.reports': 'Unanswered reports', // ALTA
  'admin.overview.att.requests': 'Student requests in the Review Bank', // ALTA
  'admin.overview.att.bankItems': 'Review Bank items to check (last 7 days)', // ALTA
  'admin.overview.att.bankTotal': '{n} in total', // ALTA
  'admin.overview.att.classes': 'Classes to check', // ALTA
  'admin.overview.att.classesDetail': '{notion} from Notion · {gcal} from Google Calendar', // ALTA
  'admin.overview.att.invites': 'Expired student invites', // ALTA
  'admin.overview.att.routinesTitle': 'Automatic routines', // ALTA
  'admin.overview.att.last': 'last run {when}', // ALTA
  'admin.overview.att.tzNote': 'Times in Brasília time.', // ALTA
  'admin.overview.att.sentOnly': '(only the send order)', // ALTA
  'admin.overview.att.sentOnlyNote': 'For the daily notices we can only see that the order was sent, not whether it finished well.', // ALTA
  'admin.overview.att.state.ok': 'Working', // ALTA
  'admin.overview.att.state.late': 'Late', // ALTA
  'admin.overview.att.state.error': 'Error', // ALTA
  'admin.overview.att.state.off': 'Off', // ALTA
  'admin.overview.att.state.unknown': 'No information', // ALTA
  'admin.overview.att.detail.reconnect': 'the account needs to be reconnected', // ALTA
  'admin.overview.att.detail.sync_failed': 'the last sync failed', // ALTA
  'admin.overview.att.detail.stuck': 'a run got stuck', // ALTA
  'admin.overview.att.detail.send_failed': 'there was a sending error', // ALTA
  'admin.overview.att.detail.disabled': 'turned off in the scheduler', // ALTA
  'admin.overview.att.detail.not_connected': 'not connected', // ALTA
  'admin.overview.att.detail.cron_failed': 'the last run failed', // ALTA
  'admin.overview.att.detail.some_failed': 'the run finished with some errors', // ALTA
  'admin.overview.att.rot.bank_notebooks': 'Review Bank: reading the notebooks', // ALTA
  'admin.overview.att.rot.bank_cards': 'Review Bank: overnight cards', // ALTA
  'admin.overview.att.rot.bank_sweep': 'Review Bank: routine queue', // ALTA
  'admin.overview.att.rot.gcal': 'Google Calendar', // ALTA
  'admin.overview.att.rot.notion': 'Notion', // ALTA
  'admin.overview.att.rot.cards_digest': 'New cards email', // ALTA
  'admin.overview.att.rot.notifications': 'Daily notices and push', // ALTA
  'admin.overview.att.rot.duo_weekly': 'Weekly pair (Friends)', // ALTA
  'admin.overview.att.rot.purge_restart': 'Cleanup of course restart copies', // ALTA
  'admin.overview.att.rot.purge_typed': 'Cleanup of text typed in the Review Bank', // ALTA
  'admin.overview.att.rot.oauth_purge': 'Cleanup of pending connections (Google and Notion)', // ALTA
  'admin.overview.rem.list.button': 'Write a reminder', // ALTA
  'admin.overview.rem.list.sent': 'Reminder sent on {date}', // ALTA
  'admin.overview.rem.list.unconfirmed': 'Unconfirmed send on {date}', // ALTA
  'admin.overview.rem.title': 'Reminder for {name}', // ALTA
  'admin.overview.rem.title.loading': 'Reminder', // ALTA
  'admin.overview.rem.loadError': 'Could not open the reminder right now. Please try again in a moment.', // ALTA
  'admin.overview.rem.info.days': { one: '{n} day without studying', other: '{n} days without studying' }, // ALTA
  'admin.overview.rem.info.never': 'Has never studied on the site', // ALTA
  'admin.overview.rem.info.emailPt': 'Email in Portuguese', // ALTA
  'admin.overview.rem.info.emailEn': 'Email in English', // ALTA
  'admin.overview.rem.info.lastClass': 'Last class on record: {date}.', // ALTA
  'admin.overview.rem.warn.english': '{name} uses the site in English, so the email goes out in English. If you edit the text, write it in English.', // ALTA
  'admin.overview.rem.warn.auto': '{name} got the automatic "we miss you" notice on {date}.', // ALTA
  'admin.overview.rem.field.subject': 'Subject', // ALTA
  'admin.overview.rem.field.body': 'Message', // ALTA
  'admin.overview.rem.field.note': 'The email button, your signature with photo and the unsubscribe link are added automatically. Replies go to the contato@ inbox.', // ALTA
  'admin.overview.rem.restore': 'Restore draft', // ALTA
  'admin.overview.rem.cancel': 'Cancel', // ALTA
  'admin.overview.rem.send': 'Send', // ALTA
  'admin.overview.rem.sending': 'Sending…', // ALTA
  'admin.overview.rem.confirm.title': 'Send the reminder to {name}?', // ALTA
  'admin.overview.rem.confirm.desc': 'The email goes to the account address. Once sent, it cannot be undone.', // ALTA
  'admin.overview.rem.done.sent': 'Reminder sent to {name} on {date} ✓', // ALTA
  'admin.overview.rem.done.unknown': 'Could not confirm whether the email went out. So it does not arrive twice, this reminder counts as sent.', // ALTA
  'admin.overview.rem.why.email_off': '{name} turned off reminder emails in Settings, so it cannot be sent.', // ALTA
  'admin.overview.rem.why.weekly_limit': 'You already sent {name} a reminder on {date}. The next one is available on {next}.', // ALTA
  'admin.overview.rem.why.daily_cap': 'You already sent 15 reminders today. You can send more tomorrow.', // ALTA
  'admin.overview.rem.why.no_email': 'This account has no email.', // ALTA
  'admin.overview.rem.why.language_unavailable': 'The Portuguese site is not open yet.', // ALTA
  'admin.overview.rem.why.no_cards': '{name} has no teacher cards in Portuguese yet. The Portuguese site only has Review, so the reminder waits until there are cards.', // ALTA
  'admin.overview.rem.why.not_linked': 'This account is no longer linked to you in this language.', // ALTA
  'admin.overview.rem.why.other': 'It cannot be sent right now.', // ALTA
  'admin.overview.rem.err.weekly_limit': 'A reminder already went to this person in the last 7 days.', // ALTA
  'admin.overview.rem.err.email_off': 'Reminder emails are turned off for this account.', // ALTA
  'admin.overview.rem.err.daily_cap': 'You already sent 15 reminders today. You can send more tomorrow.', // ALTA
  'admin.overview.rem.err.no_email': 'This account has no email.', // ALTA
  'admin.overview.rem.err.language_unavailable': 'The Portuguese site is not open yet.', // ALTA
  'admin.overview.rem.err.no_cards': 'This account has no teacher cards in Portuguese yet.', // ALTA
  'admin.overview.rem.err.not_linked': 'This account is no longer linked to you in this language.', // ALTA
  'admin.overview.rem.err.invalid_subject': 'Write a subject (up to 120 characters).', // ALTA
  'admin.overview.rem.err.invalid_body': 'Write the message (up to 2,000 characters).', // ALTA
  'admin.overview.rem.err.forbidden': 'Only the admin can send reminders.', // ALTA
  'admin.overview.rem.err.resend_failed': 'The email did not go out. Please try again in a moment.', // ALTA
  'admin.overview.rem.err.email_not_configured': 'Email sending is not set up on the server.', // ALTA
  'admin.overview.rem.err.generic': 'Could not send. Please try again in a moment.', // ALTA
  'reports.filter.openUnanswered': 'Open, unanswered', // ALTA
  'plans.title': 'Plans', // ALTA
  'plans.sub': 'Who has which plan and what each plan unlocks. Changes apply right away for Free, Student and Premium.', // ALTA
  'plans.loading': 'Loading plans...', // ALTA
  'plans.confirm.cancel': 'Cancel', // ALTA
  'plans.confirm.revoke.title': 'Remove {role} from @{username}?', // ALTA
  'plans.confirm.revoke.text': 'The account loses what this plan unlocks right away. You can give the plan back anytime.', // ALTA
  'plans.confirm.revoke.confirm': 'Remove plan', // ALTA
  'plans.confirm.perm.title': 'Turn off "{perm}" for {role}?', // ALTA
  'plans.confirm.perm.text': 'All accounts of this type lose this right away, unless they have another plan that unlocks it.', // ALTA
  'plans.confirm.perm.confirm': 'Turn off', // ALTA
  'notifications.title': 'Notifications', // ALTA
  'notifications.sub': 'The texts people get for each event. Each time, the site picks one active variant; the more variants, the less repetitive it feels.', // ALTA -- Etapa 7 lote 1b (needs_review)
  'notifications.menu': 'Actions', // ALTA
  'notifications.delete': 'Delete', // ALTA
  'notifications.filter.event.aria': 'Event', // ALTA
  'notifications.filter.event.all': 'All events', // ALTA
  'notifications.filter.lang.aria': 'Site language', // ALTA -- Etapa 7 lote 1b (needs_review)
  'notifications.filter.lang.all': 'All languages', // ALTA
  'notifications.filter.channel.aria': 'Channel', // ALTA
  'notifications.filter.channel.all': 'All channels', // ALTA
  'notifications.search.placeholder': 'Search the text', // ALTA
  'notifications.search.aria': 'Search variant', // ALTA
  'notifications.empty.text': 'Create the first variant using the form next to the list.', // ALTA
  'notifications.empty.filtered': 'No variant matches these filters.', // ALTA
  'notifications.form.clear': 'Clear', // ALTA
  'notifications.edit.fixed': 'Event, channel and language cannot change after creation. To change them, create a new variant and delete this one.', // ALTA
  'notifications.edit.cancel': 'Cancel', // ALTA
  'notifications.delete.title': 'Delete this variant?', // ALTA
  'notifications.delete.text': '"{text}" will no longer be picked and this cannot be undone.', // ALTA
  'notifications.delete.confirm': 'Delete variant', // ALTA
  'badges.title': 'Badges', // ALTA
  'badges.sub': 'Create special badges and choose who gets them. They show up on the winner\'s profile.', // ALTA
  'badges.loading': 'Loading badges...', // ALTA
  'badges.menu': 'Actions', // ALTA
  'badges.edit': 'Edit', // ALTA
  'badges.delete': 'Delete', // ALTA
  'badges.card.manage': 'Manage people', // ALTA
  'badges.card.idTitle': 'Badge identifier', // ALTA
  'badges.catalog.emptyText': 'Create the first badge using the form next to the list.', // ALTA
  'badges.builtin.hint': 'These are given automatically by the site and cannot be edited here.', // ALTA -- Etapa 7 lote 1b (needs_review)
  'badges.filter.aria': 'Filter by badge', // ALTA
  'badges.filter.all': 'All badges', // ALTA
  'badges.search.placeholder': 'Search person or note', // ALTA
  'badges.search.aria': 'Search grants', // ALTA
  'badges.grants.emptyFiltered': 'No grant matches these filters.', // ALTA
  'badges.grants.colPerson': 'Person', // ALTA
  'badges.grants.colBadge': 'Badge', // ALTA
  'badges.grants.colNote': 'Note', // ALTA
  'badges.grants.colDate': 'Granted on', // ALTA
  'badges.grants.revokeAria': 'Revoke {badge} from @{username}', // ALTA
  'badges.form.id': 'Identifier', // ALTA
  'badges.form.idHint': 'Use only lowercase letters, numbers and _ (e.g. collaborator).', // ALTA
  'badges.edit.title': 'Edit badge', // ALTA
  'badges.edit.idHint': 'If you change the identifier, the grants follow the badge.', // ALTA
  'badges.edit.cancel': 'Cancel', // ALTA
  'badges.members.noteAria': 'Note for @{username}', // ALTA
  'badges.members.partial': 'Some changes were not saved ({n}). Check the list and try again.', // ALTA
  'badges.delete.title': 'Delete the badge "{name}"?', // ALTA
  'badges.delete.textWith': { one: 'The badge disappears from the profile of {n} person who got it. This cannot be undone.', other: 'The badge disappears from the profile of {n} people who got it. This cannot be undone.' }, // ALTA
  'badges.delete.textNone': 'Nobody has this badge yet. This cannot be undone.', // ALTA
  'badges.delete.confirm': 'Delete badge', // ALTA
  'badges.toast.revoked': '✓ Badge revoked.', // ALTA
  'reports.title': 'Reports', // ALTA
  'reports.loading': 'Loading reports...', // ALTA
  'reports.menu': 'Actions', // ALTA
  'reports.row.replied': 'replied', // ALTA
  'reports.row.repliedTitle': 'You already replied by email', // ALTA
  'reports.row.openAria': 'Open report: {category}', // ALTA
  'reports.empty.search': 'No report matches this search.', // ALTA
  'reports.col.report': 'Report', // ALTA
  'reports.col.who': 'Sent by', // ALTA
  'reports.col.where': 'Where', // ALTA
  'reports.col.date': 'Date', // ALTA
  'reports.col.status': 'Status', // ALTA
  'reports.count': '{n} reports in the list.', // ALTA
  'reports.count.truncated': 'Showing the {n} most recent. Use the filters to find older ones.', // ALTA
  'reports.filter.status.aria': 'Status', // ALTA
  'reports.filter.kind.aria': 'Type', // ALTA
  'reports.filter.lang.aria': 'Language', // ALTA
  'reports.search.placeholder': 'Search text, person or screen', // ALTA
  'reports.search.aria': 'Search reports', // ALTA
  'reports.reply.confirm.title': 'Send the reply to {who}?', // ALTA
  'reports.reply.confirm.text': 'The email "{subject}" is sent right now and cannot be undone.', // ALTA
  'reports.reply.confirm.ok': 'Send email', // ALTA
  'reports.reply.confirm.cancel': 'Back', // ALTA
  'analytics.title': 'Analytics', // ALTA
  'analytics.sub': 'How people use the site: who studies, what they do and where they get stuck. Only student accounts are counted; yours is left out.', // ALTA -- Etapa 7 lote 1b (needs_review)
  'analytics.loading': 'Loading numbers...', // ALTA
  'analytics.custom.from': 'From', // ALTA
  'analytics.custom.to': 'To', // ALTA
  'analytics.delta.flatAria': 'No change from the previous period', // ALTA
  'analytics.delta.upAria': 'Up {pct}% from the previous period', // ALTA
  'analytics.delta.downAria': 'Down {pct}% from the previous period', // ALTA
  'analytics.truncated.main': 'Heads up: the query hit the limit of {n} events, so these numbers may be lower than the real ones. Pick a shorter period, or a single language or device, to see everything.', // ALTA
  'analytics.truncated.retention': 'Heads up: the retention query hit the limit of {n} events. The farthest days (7, 14 and 30) may be lower than the real ones.', // ALTA
  'analytics.truncated.tech': 'Heads up: the technical query hit the limit of {n} events, so errors may be lower than the real ones. Pick a shorter period.', // ALTA
  'plans.grant.title': 'Give or remove a plan', // ALTA
  'plans.grant.hint': 'Search the account by name or @username. No billing yet: the plan stays on until you remove it.', // ALTA
  'plans.role.user': 'Free', // ALTA
  'plans.role.student': 'Student', // ALTA
  'plans.role.premium_basic': 'Premium Basic', // ALTA
  'plans.role.premium_pro': 'Premium Pro', // ALTA
  'plans.role.teacher': 'Teacher', // ALTA
  'plans.role.admin': 'Admin', // ALTA
  'plans.role.studentNote': 'Comes from the link with a teacher; it isn\'t granted here.', // ALTA
  'plans.role.adminNote': 'Admin has access to everything.', // ALTA
  'plans.granted': '{role} turned on for @{username}.', // ALTA
  'plans.revoked': '{role} removed from @{username}.', // ALTA
  'plans.failed': 'Couldn\'t save. Try again.', // ALTA
  'plans.loadFailed': 'Couldn\'t load this account\'s plans.', // ALTA
  'plans.matrix.title': 'What each plan unlocks', // ALTA
  'plans.matrix.hint': 'Accounts with more than one plan get all of them combined. For numbers the highest wins, and an empty field means no limit.', // ALTA
  'plans.matrix.roleOnly': 'Comes from the Teacher role', // ALTA -- Etapa 5
  'plans.matrix.roleOnlyHint': 'The Teacher rows (panel, analytics, board and Review Bank) come from the Teacher role and can\'t be changed here.', // ALTA -- Etapa 5
  'plans.matrix.permission': 'Permission', // ALTA
  'plans.matrix.unlimited': 'no limit', // ALTA
  'plans.matrix.saved': 'Saved', // ALTA
  'plans.matrix.loadFailed': 'Couldn\'t load the permissions table.', // ALTA
  'perm.own_cards_limit': 'Own cards (how many, counting all courses)', // ALTA
  'perm.rich_card_formats': 'All card types (with reverse, multiple choice, type the answer, fill in the blank)', // ALTA
  'perm.tts_monthly_quota': 'Text-to-speech audio and microphone recording (text-to-speech audios per month)', // ALTA
  'perm.public_deck_import': 'Import public Decks', // ALTA
  'perm.public_deck_copy_count': 'See how many people copied my Deck', // ALTA
  'perm.challenges_premium': 'Premium challenges', // ALTA
  'perm.conj_games': 'Conjugation Games', // ALTA -- Etapa 5
  'perm.trail_skip_locked': 'Skip units (Checkpoint)', // ALTA -- "Study Path", escolha da dona (2026-10-19)
  'perm.class_logs_view': 'See My classes', // ALTA
  'perm.support_materials_view': 'See study materials', // ALTA
  'perm.teacher_panel': 'Teacher panel', // ALTA
  'perm.teacher_student_analytics': 'Student analytics', // ALTA
  'perm.teacher_board': 'Class board', // ALTA
  'perm.review_bank': 'Review Bank (automatic cards for the student)', // ALTA -- Etapa 5 (antes aparecia em português)
  'plans.chip.premium': 'Premium', // ALTA
  'students.roster.tabs.aria': 'Student groups', // ALTA
  'students.roster.subtitle': '{conta} with an account · {sem} without an account yet', // ALTA
  'students.roster.edit': 'Edit', // ALTA
  'students.roster.editCard': 'Edit record', // ALTA
  'students.roster.col.agenda': 'Calendar names', // ALTA
  'students.roster.col.waiting': 'Lessons waiting for the account', // ALTA
  'students.roster.col.actions': 'Actions', // ALTA
  'students.roster.waiting.google': '{n} from Google Calendar', // ALTA
  'students.roster.waiting.notion': '{n} from Notion', // ALTA
  'students.roster.sub.noAccount': 'no account on the site', // ALTA
  'students.roster.sub.agent': 'notebook read every night', // ALTA
  'students.roster.sub.formerAccount': 'former student with an account', // ALTA
  'students.roster.sub.formerNoAccount': 'former student without an account', // ALTA
  'students.roster.sub.lessons': '{n} lessons in the history', // ALTA
  'students.roster.empty.noAccount': 'No students without an account.', // ALTA
  'students.roster.empty.noAccountHint': 'Use "+ New student" for anyone who does not have an account yet: Google Calendar and Notion will recognize their name right away.', // ALTA
  'students.roster.empty.former': 'No former students.', // ALTA
  'students.roster.loadFailed': 'The student records could not be loaded right now. Try "Refresh data".', // ALTA
  'students.roster.match.title': 'Link to {name}\'s record?', // ALTA
  'students.roster.match.text': '{conta} already has a record without an account: "{name}", with the saved classes from Google Calendar and Notion. Link the account to that record instead of creating another one?', // ALTA
  'students.roster.match.yes': 'Link to record', // ALTA
  'students.roster.match.no': 'Create a new record', // ALTA
  'students.roster.conflict': 'This record\'s invite was accepted by {name}, who is already in the record “{other}”. If it is the same person, merge the two.', // ALTA
  'students.roster.conflict.merge': 'Merge with “{other}”', // ALTA
  'students.roster.conflict.notSame': 'Not the same person', // ALTA
  'students.roster.conflict.mergeTitle': 'Merge “{from}” into “{other}”?', // ALTA
  'students.roster.conflict.mergeText': 'The cards, classes and history of “{from}” move to “{other}”, which already has {name}\'s account. Nothing is lost.', // ALTA
  'students.roster.conflict.mergeYes': 'Merge', // ALTA
  'students.roster.conflict.merged': 'Records merged.', // ALTA
  'students.roster.conflict.dismissed': 'Notice removed.', // ALTA
  'students.roster.conflict.mergeFailed': 'Could not merge the records: {why}', // ALTA
  'students.roster.conflict.mergeFailedGeneric': 'Could not merge the records right now. Try again; if it keeps failing, merge them in the Review Bank (Possible duplicates).', // ALTA
  'students.roster.conflict.whyLessons': 'the record without an account has saved classes and the site could not move them yet. Reload the page and try again.', // ALTA
  'students.roster.conflict.mergedNoRefresh': 'Records merged. The saved classes could not be reread right now: click Save on the record to try again.', // ALTA
  'panel.gcal.otherCopyActive': 'This event is still on another calendar the site reads, so the lesson stays. To delete it, cancel the event there too (or turn that calendar off).', // ALTA
  'panel.gcal.deleteLessonOnlyComments': 'This lesson has nothing recorded, but its notice on the Board has {n} student comments, which will also be deleted with the lesson. This cannot be undone.', // ALTA
  'panel.gcal.deleteLessonOnlyCommentsOne': 'This lesson has nothing recorded, but its notice on the Board has 1 student comment, which will also be deleted with the lesson. This cannot be undone.', // ALTA
  'panel.gcal.deleteLessonComments': 'The lesson notice on the Board has {n} student comments, which will also be deleted.', // ALTA
  'panel.gcal.deleteLessonCommentsOne': 'The lesson notice on the Board has 1 student comment, which will also be deleted.', // ALTA
  'students.roster.err.link': 'The record was saved, but the account could not be linked (the link must be active in this language). Try again.', // ALTA
  'students.roster.f.newTitle': 'New student', // ALTA
  'students.roster.f.editTitle': "{name}'s record", // ALTA
  'students.roster.f.name': 'Name', // ALTA
  'students.roster.f.lang': 'Language they study', // ALTA
  'students.roster.f.ref': 'Language of the explanations', // ALTA
  'students.roster.f.agenda': 'Calendar names (Google Calendar and Notion)', // ALTA
  'students.roster.f.agendaPh': 'Add a name and press Enter', // ALTA
  'students.roster.f.agendaHint': 'Write the name as it appears in the event title or in the student column in Notion.', // ALTA
  'students.roster.f.agendaNone': 'No names yet.', // ALTA
  'students.roster.f.agendaDel': 'Remove the name {name}', // ALTA
  'students.roster.f.status': 'Status', // ALTA
  'students.roster.f.active': 'Active', // ALTA
  'students.roster.f.archived': 'Former student (archived)', // ALTA
  'students.roster.f.linkedTo': 'Account on the site: {who}', // ALTA
  'students.roster.f.hasAccount': 'Already has an account and accepted your invite? Link the record to:', // ALTA
  'students.roster.f.hasAccountNo': 'Not yet', // ALTA
  'students.roster.f.more': 'More options (notebook and automatic updates)', // ALTA
  'students.roster.f.notebook': 'Student notebook (Google Doc, optional)', // ALTA
  'students.roster.f.agent': 'Update automatically (the nightly routine reads the notebook)', // ALTA
  'students.roster.f.lastRead': 'Last notebook reading', // ALTA
  'students.roster.f.lastReadHint': 'The routine reads the notebook from the day after this date. Clear it to read everything again.', // ALTA
  'students.roster.f.newNote': 'When you save, Google Calendar events and Notion rows with these names leave "To check" and are kept until the student has an account.', // ALTA
  'students.roster.f.delete': 'Delete record', // ALTA
  'students.roster.f.save': 'Save', // ALTA
  'students.roster.f.saveInvite': 'Save and invite', // ALTA
  'students.roster.f.saveOnly': 'Save only', // ALTA
  'students.roster.err.name': "Write the student's name.", // ALTA
  'students.roster.err.notebook': 'This address does not look like a Google Doc. Paste the full document link.', // ALTA
  'students.roster.err.save': 'Could not save right now. Please try again.', // ALTA
  'students.roster.err.refreshSave': "{name}'s record was saved, but the waiting lessons from Google Calendar and Notion could not be read again right now. Click Save again to retry.", // ALTA
  'students.roster.err.refresh': 'The account is now linked to the record, but the saved classes could not be reread right now. Click Save on the record to try again.', // ALTA
  'students.roster.err.invite': 'Could not create the invite link right now.', // ALTA
  'students.roster.nb.title': 'Change the notebook?', // ALTA
  'students.roster.nb.text': "The nightly routine will start reading {name}'s new notebook.", // ALTA
  'students.roster.nb.confirm': 'Change the notebook', // ALTA
  'students.roster.saved': "{name}'s record saved.", // ALTA
  'students.roster.deleted': "{name}'s record deleted.", // ALTA
  'students.roster.del.title': "Delete {name}'s record?", // ALTA
  'students.roster.del.text': '{items} Review Bank items and {recaps} recaps will be deleted. This cannot be undone. To keep everything, choose "Former student (archived)" as the status.', // ALTA
  'students.roster.del.blockedTitle': "{name}'s record cannot be deleted", // ALTA
  'students.roster.del.blockedText': 'It already has delivered cards or reviews. To take it off the list, choose "Former student (archived)" as the status.', // ALTA
  'students.roster.inv.title': 'Invite {name}', // ALTA
  'students.roster.inv.text': 'Send this link to them. They create an account (or sign in) and accept the invite.', // ALTA
  'students.roster.inv.after': 'When {name} accepts, the account is linked to this record automatically and the saved Google Calendar and Notion lessons appear in "Logged lessons". The link works only once.', // ALTA
  'students.roster.ref.en': 'English', // ALTA
  'students.roster.ref.pt': 'Portuguese', // ALTA
  'students.roster.ref.fr': 'French', // ALTA
  'students.title': 'Students', // ALTA
  'students.count': { one: '{n} active student', other: '{n} active students' }, // ALTA
  'students.link.btn': 'Link a student', // ALTA
  'students.refresh': 'Refresh data', // ALTA
  'students.alert.stopped': { one: '{n} student has not studied for 7 days or more.', other: '{n} students have not studied for 7 days or more.' }, // ALTA
  'students.alert.see': 'Show who', // ALTA
  'students.ind.active': 'Active students', // ALTA
  'students.ind.byLang': '{n} in {lang}', // ALTA
  'students.ind.today': 'Studied today', // ALTA
  'students.ind.todayPct': '{pct}% of the class', // ALTA
  'students.ind.due': 'Due today', // ALTA -- Etapa 7 (needs_review)
  'students.ind.dueSum': 'total across all students', // ALTA
  'students.ind.attention': 'Need attention', // ALTA
  'students.ind.attentionDetail': '{stopped} stopped, {warn} to watch', // ALTA
  'students.search.placeholder': 'Search by name or @username', // ALTA
  'students.search.aria': 'Search students', // ALTA
  'students.filter.course.all': 'All courses', // ALTA
  'students.filter.course.aria': 'Course', // ALTA
  'students.filter.attention': 'Only those who need attention', // ALTA
  'students.col.student': 'Student', // ALTA
  'students.col.course': 'Course', // ALTA
  'students.col.last': 'Last study', // ALTA
  'students.col.streak': 'Streak', // ALTA
  'students.col.due': 'Due today', // ALTA -- Etapa 7 (needs_review)
  'students.col.status': 'Status', // ALTA
  'students.open': 'Open', // ALTA
  'students.situation.ok': 'On track', // ALTA
  'students.situation.warn': 'Watch', // ALTA
  'students.situation.stopped': 'Stopped', // ALTA
  'students.situation.none': 'No study yet', // ALTA
  'students.situation.rule': 'Status: On track studied in the last 3 days, Watch 4 to 6 days ago, Stopped 7 days or more.', // ALTA
  'students.streak.days': { one: '{n} day', other: '{n} days' }, // ALTA
  'students.empty.title': 'No students linked yet', // ALTA
  'students.empty.text': 'Once you link someone, their progress shows up here.', // ALTA
  'students.empty.filtered': 'No students match these filters.', // ALTA
  'students.loading': 'Loading students...', // ALTA
  'students.error.partial': { one: 'Could not load the data of {n} student. They appear without a status.', other: 'Could not load the data of {n} students. They appear without a status.' }, // ALTA
  'students.dialog.hint': 'A link applies to one course. The same person can be linked to another course later.', // ALTA
  'students.crumb.aria': 'You are here', // ALTA
  'students.ficha.kicker': 'Student · {lang} · linked on {date}', // ALTA
  'students.restarted': 'Restarted the course from zero on {date}.', // ALTA
  'students.restartedUndone': 'Restarted the course on {date} and undid it on {undo}.', // ALTA
  'students.ficha.level': 'Level {level} · {pct}%', // ALTA
  'students.act.class': 'Log a class', // ALTA
  'students.act.card': 'Create a card', // ALTA
  'students.act.more': 'More', // ALTA
  'students.act.remove': 'Remove link', // ALTA
  'students.ind.last': 'Last study', // ALTA
  'students.ind.lastAccess': 'last access: {when}', // ALTA
  'students.ind.noRecord': 'no record', // ALTA
  'students.ind.streak': 'Streak', // ALTA
  'students.ind.activeDays': { one: '{n} active day in the last 30', other: '{n} active days in the last 30' }, // ALTA
  'students.ind.dueCount': 'Due today', // ALTA -- Etapa 7 (needs_review)
  'students.ind.dueOf': 'of {total} in the queue', // ALTA
  'students.ind.accuracy': 'Accuracy (7 days)', // ALTA
  'students.ind.accuracyOf': { one: 'over {n} reviewed card', other: 'over {n} reviewed cards' }, // ALTA
  'students.ind.accuracyNone': 'no reviews yet', // ALTA
  'students.block.progress': 'Course progress', // ALTA
  'students.progress.units': 'Units completed', // ALTA
  'students.progress.unitsValue': '{done} ({started} started)', // ALTA
  'students.progress.checkpoints': 'Checkpoints', // ALTA
  'students.progress.checkpointsNone': 'none yet', // ALTA
  'students.progress.checkpointsValue': 'best score {pct}%', // ALTA
  'students.progress.challenges': 'Challenges completed', // ALTA
  'students.progress.lessons': 'Lesson average (30 days)', // ALTA
  'students.progress.lessonsAvg': '{pct}% avg.', // ALTA
  'students.progress.level': 'Level {level} ({pct}%)', // ALTA
  'students.block.activity': 'Activity in the last 30 days', // ALTA
  'students.block.queue': 'Review queue', // ALTA
  'students.queue.new': 'new', // ALTA
  'students.queue.learning': 'learning', // ALTA
  'students.queue.review': 'to review', // ALTA
  'students.queue.toReview': 'to review (already due)', // ALTA
  'students.queue.upToDate': 'up to date (not due yet)', // ALTA
  'students.queue.weakNote': '{n} weak (wrong 2+ times), also counted in the groups above', // ALTA
  'students.n.answers': { one: '{n} answer', other: '{n} answers' }, // ALTA
  'students.queue.weak': 'weak (wrong 2+ times)', // ALTA
  'students.queue.empty': 'No cards in the queue yet.', // ALTA
  'students.created.empty.title': 'No cards created for {name} yet', // ALTA
  'students.created.empty.titleBare': 'No cards created yet', // ALTA
  'students.created.empty.text': 'The cards you create appear here, with the strength of each one.', // ALTA
  'students.created.empty.btn': 'Create the first card', // ALTA
  'students.created.total': 'Items created for this student', // ALTA
  'students.created.studied': 'Items studied', // ALTA
  'students.created.studiedValue': '{studied} of {total} ({notStarted} not started)', // ALTA
  'students.created.strength': 'Item strength', // ALTA
  'students.created.strengthValue': '{notStarted} not started · {weak} weak · {medium} medium · {strong} strong', // ALTA
  'students.created.archived': 'Archived (not counted)', // ALTA
  'students.created.failed': 'Could not load this student\'s cards right now.', // ALTA
  'students.recent.more': 'Show {n} more events', // ALTA
  'students.block.recent': 'Recent activity', // ALTA
  'students.recent.empty': 'No activity recorded yet.', // ALTA
  'students.block.classes': 'Classes', // ALTA
  'students.classes.all': 'See all classes', // ALTA
  'students.classes.empty': 'No classes logged for this student.', // ALTA
  'students.classes.error': 'Could not load this student\'s classes right now.', // ALTA
  'students.classes.done': { one: '{n} class taken', other: '{n} classes taken' }, // ALTA
  'students.classes.rate': '{pct}% attendance', // ALTA
  'students.classes.next': 'Next class', // ALTA
  'students.classes.nextAt': '{day} at {time}', // ALTA
  'students.classes.noNext': 'No class scheduled.', // ALTA
  'students.classes.homework': 'Homework', // ALTA
  'students.classes.homeworkOf': 'From the class on {date}', // ALTA
  'students.classes.noHomework': 'The last class had no homework.', // ALTA
  'students.classes.noClassYet': 'No classes yet.', // ALTA
  'students.classes.meet': 'Join Meet', // ALTA
  'students.classes.notebook': 'Open notebook', // ALTA
  'students.classes.recent': 'Latest classes', // ALTA
  'students.classes.noTopic': 'No topic', // ALTA
  'students.block.answers': 'Review accuracy', // ALTA
  'students.answers.7': 'Last 7 days', // ALTA
  'students.answers.30': 'Last 30 days', // ALTA
  'students.answers.value': { one: '{pct}% over {n} card', other: '{pct}% over {n} cards' }, // ALTA
  'students.answers.none': 'Review accuracy history starts being recorded from {date}.', // ALTA
  'students.noProgress': 'There is no saved progress on this account yet.', // ALTA
  'students.otherSite': 'No progress in {lang}: studying on the {others} site.', // ALTA
  'students.lang.switch.aria': 'Progress language', // ALTA
  'students.overviewFailed': 'Could not load this student\'s data right now.', // ALTA
  'students.n.activeDays': { one: '{n} active day', other: '{n} active days' }, // ALTA
  'students.n.lessonsDone': { one: '{n} lesson completed', other: '{n} lessons completed' }, // ALTA
  'students.n.items': { one: '{n} item', other: '{n} items' }, // ALTA
  'students.n.cards': { one: '{n} card', other: '{n} cards' }, // ALTA
  'classlogs.loading': 'Loading classes...', // ALTA
  'materials.title': 'Support materials', // ALTA
  'materials.sub': 'Summaries, links and files you share with your students. Each student only sees what was sent to them.', // ALTA
  'materials.filter.student.aria': 'Student', // ALTA
  'materials.filter.student.all': 'All students', // ALTA
  'materials.search.placeholder': 'Search materials', // ALTA
  'materials.search.aria': 'Search material', // ALTA
  'materials.card.single': '{name}, {lang}', // ALTA
  'materials.card.group': 'Sent to {names}', // ALTA
  'materials.card.groupAria': 'Material sent to {n} people', // ALTA
  'materials.card.link': 'Link: {host}', // ALTA
  'materials.card.file': 'File: {name}', // ALTA
  'materials.card.fileNoName': 'attached file', // ALTA
  'materials.card.sentOn': 'Sent on {date}', // ALTA
  'materials.menu': 'Actions', // ALTA
  'materials.edit': 'Edit', // ALTA
  'materials.delete': 'Delete', // ALTA
  'materials.empty.title': 'No material sent yet', // ALTA
  'materials.empty.text': 'Send the first material using the form next to this list. It shows up here and on each student\'s screen.', // ALTA
  'materials.empty.filtered': 'No material matches these filters.', // ALTA
  'materials.noStudents.title': 'No students linked yet', // ALTA
  'materials.noStudents.text': 'Link a student in the Students tab to send them material.', // ALTA
  'materials.fail': 'Could not load the materials right now.', // ALTA
  'materials.form.title': 'Send material', // ALTA
  'materials.form.who': 'Who will get it', // ALTA
  'materials.form.pick': 'Choose people', // ALTA
  'materials.form.pickHint': 'Choose one person, or several to send the same material.', // ALTA
  'materials.form.none': 'Nobody chosen yet', // ALTA
  'materials.form.removePerson': 'Remove {name}', // ALTA
  'materials.form.titleLabel': 'Title', // ALTA
  'materials.form.desc': 'Description (optional)', // ALTA
  'materials.form.link': 'Link (optional)', // ALTA
  'materials.form.file': 'File (optional)', // ALTA
  'materials.form.fileTooBig': 'The file is over 50 MB. Choose a smaller one or send it as a link.', // ALTA
  'materials.form.atLeastOne': 'Fill in the description, a link or a file.', // ALTA
  'materials.form.clear': 'Clear', // ALTA
  'materials.form.submitOne': 'Send material', // ALTA
  'materials.form.needStudent': 'Choose who will get the material.', // ALTA
  'materials.form.partial': 'The material was sent to {ok} of {total} people. Try again for the others.', // ALTA
  'materials.edit.title': 'Edit material', // ALTA
  'materials.edit.fileKept': 'The attached file ({name}) cannot be changed here. To replace it, delete and send again.', // ALTA
  'materials.edit.save': 'Save', // ALTA
  'materials.edit.cancel': 'Cancel', // ALTA
  'materials.delete.title': 'Delete this material?', // ALTA
  'materials.delete.text': 'The material disappears from the student\'s screen and this cannot be undone.', // ALTA
  'materials.delete.textGroup': 'This material was sent to {n} people and disappears for all of them. This cannot be undone.', // ALTA
  'materials.delete.confirm': 'Delete material', // ALTA
  'materials.form.submit': { one: 'Send material', other: 'Send material to {n} students' }, // ALTA
  'materials.edit.group': { one: 'This material was sent to {n} person.', other: 'This material was sent to {n} people. The change applies to all of them.' }, // ALTA
  'cards.title': 'Cards', // ALTA
  'cards.sub': 'Create cards for one or more people and keep track of the ones you created.', // ALTA
  'cards.tab.aria': 'Cards sections', // ALTA
  'cards.tab.create': 'Create card', // ALTA
  'cards.tab.list': 'Created cards', // ALTA
  'cards.step.who': '1. Who is it for', // ALTA
  'cards.step.type': '2. Card type', // ALTA
  'cards.step.content': '3. Content', // ALTA
  'cards.who.none': 'Nobody chosen yet', // ALTA
  'cards.who.pick': 'Choose people', // ALTA
  'cards.who.hint': 'Choose one person, or several for the same card. Each person gets their own copy.', // ALTA
  'cards.who.langHint': 'A card belongs to one language. To mix languages, create one card for each.', // ALTA
  'cards.who.removePerson': 'Remove {name}', // ALTA
  'cards.who.langAria': 'Students language', // ALTA
  'cards.type.normal.desc': 'Front and back. The person sees one side and recalls the other.', // ALTA
  'cards.type.normalReversed.desc': 'Also asks in the opposite direction: each card becomes two.', // ALTA
  'cards.type.multipleChoice.desc': 'One right answer and some wrong options.', // ALTA
  'cards.type.typeAnswer.desc': 'The person types the answer.', // ALTA
  'cards.type.cloze.desc': 'A sentence with gaps. Each gap becomes a card.', // ALTA
  'cards.summary.title': 'Ready to create', // ALTA
  'cards.summary.warn': 'If you edit the content later, the person loses their progress on that card. We warn you before saving.', // ALTA
  'cards.list.studentAll': 'All students', // ALTA
  'cards.list.studentAria': 'Student', // ALTA
  'cards.list.statusAria': 'Card status', // ALTA
  'cards.list.statusActive': 'Active', // ALTA
  'cards.list.statusArchived': 'Archived', // ALTA
  'cards.list.search': 'Search card content', // ALTA
  'cards.list.searchAria': 'Search cards', // ALTA
  'cards.col.card': 'Card', // ALTA
  'cards.col.for': 'For', // ALTA
  'cards.col.deck': 'Deck', // ALTA
  'cards.col.tags': 'Tags', // ALTA
  'cards.col.format': 'Format', // ALTA
  'cards.col.created': 'Created on', // ALTA
  'cards.menu': 'Actions', // ALTA
  'cards.act.preview': 'Preview', // ALTA
  'cards.act.edit': 'Edit', // ALTA
  'cards.act.move': 'Move to another Deck', // ALTA
  'cards.act.reactivate': 'Reactivate', // ALTA
  'cards.act.delete': 'Delete', // ALTA
  'cards.empty.title': 'No cards created yet', // ALTA
  'cards.empty.text': 'Create the first one in the Create card tab.', // ALTA
  'cards.empty.btn': 'Create card', // ALTA
  'cards.empty.filtered': 'No cards match these filters.', // ALTA
  'cards.noStudents.title': 'No students linked yet', // ALTA
  'cards.noStudents.text': 'Link a student in the Students tab to create cards for them.', // ALTA
  'cards.page.aria': 'Pages', // ALTA
  'cards.page.prev': 'Previous', // ALTA
  'cards.page.next': 'Next', // ALTA
  'cards.page.range': '{from} to {to} of {total}', // ALTA
  'cards.loading': 'Loading cards...', // ALTA
  'cards.fail': 'Could not load the cards right now.', // ALTA
  'cards.edit.title': 'Edit card', // ALTA
  'cards.edit.for': 'Card for {name}', // ALTA
  'cards.edit.legacyNote': 'This is an old card, from before the field editor. The old editor is still available just for it.', // ALTA
  'cards.move.title': 'Move card', // ALTA
  'cards.move.to': 'To the Deck', // ALTA
  'cards.move.confirm': 'Move', // ALTA
  'cards.deck.folders': 'See Decks and cards of {name}', // ALTA
  'cards.deck.newSub': 'New subdeck', // ALTA
  'rb.openForNoStudent': 'This student has no Review Bank record in this language yet. Pick a student from the list.', // ALTA
  'rb.openForNoClass': 'This class is not linked to a Review Bank record in this language yet. Pick one from the list.', // ALTA
  'rb.intro': 'Everything that comes out of your class notebooks. Pick a student, then approve or cut items. Items for students with an account become cards in Teacher cards. Items with a doubt stay in Pending for you to check.', // ALTA
  'rb.autoLabel': 'Create cards automatically', // ALTA
  'rb.autoHint': 'On: an item without "To check", from a student with an account or a class, becomes a card without your approval (except Mandarin, which needs pinyin). Off: you approve one by one. Applies to all students.', // ALTA
  'rb.cutHint': 'Removes the item from the review of everyone who has this card. You can undo it.', // ALTA
  'rb.cutDoneClass': 'Item cut for the whole class.', // ALTA
  'rb.recapCount': { one: '{n} item', other: '{n} items' }, // ALTA
  'rb.autoOn': 'Automatic creation is on.', // ALTA
  'rb.autoOff': 'Automatic creation is off.', // ALTA
  'rb.type.vocabulario': 'Vocabulary', // ALTA
  'rb.type.estrutura': 'Structure', // ALTA
  'rb.type.verbo': 'Verb', // ALTA
  'rb.type.erro': 'Corrected mistake', // ALTA
  'rb.type.pronuncia': 'Pronunciation', // ALTA
  'rb.f.pendente': 'Pending', // ALTA
  'rb.f.aprovado': 'Approved', // ALTA
  'rb.f.cortado': 'Cut', // ALTA
  'rb.f.todos': 'All', // ALTA
  'rb.st.pendente': 'pending', // ALTA
  'rb.st.cortado': 'cut', // ALTA
  'rb.field.question': 'meaning / prompt', // ALTA
  'rb.field.answer': 'correct form', // ALTA
  'rb.field.wrong_form': 'wrong form', // ALTA
  'rb.ref.pt': 'Portuguese', // ALTA
  'rb.ref.en': 'English', // ALTA
  'rb.ref.fr': 'French', // ALTA
  'rb.mode.recap': 'Recap', // ALTA
  'rb.mode.ultima': 'Last class', // ALTA
  'rb.mode.erros': 'Mistakes', // ALTA
  'rb.classEmpty.recap': 'There is no Recap for this student yet. Approve some items and create the Recap in the panel.', // ALTA
  'rb.classEmpty.ultima': 'There are no approved items with a class date for this student yet.', // ALTA
  'rb.classEmpty.erros': 'No recent mistakes to go over. Good sign!', // ALTA
  'rb.oAttOpt0': 'All', // ALTA
  'rb.oAttOpt1': 'With pending items', // ALTA
  'rb.oAttOpt2': 'Notebook idle (3 weeks or more)', // ALTA
  'rb.oAttOpt3': 'Accuracy under 60%', // ALTA
  'rb.oAttOpt4': 'Recap created and unused', // ALTA
  'rb.oLessonOpt0': 'Any date', // ALTA
  'rb.oLessonOpt1': 'Today', // ALTA
  'rb.oLessonOpt2': 'In the next 7 days', // ALTA
  'rb.cItems': 'items', // ALTA
  'rb.cApproved': 'approved', // ALTA
  'rb.cToCheck': 'to check', // ALTA
  'rb.cCut': 'cut', // ALTA
  'rb.oStudents': 'active students', // ALTA
  'rb.oPending': 'pending items', // ALTA
  'rb.oStale': 'notebook idle', // ALTA
  'rb.oAccuracy': 'accuracy, 30 days', // ALTA
  'rb.colName': 'Student', // ALTA
  'rb.colNext': 'Next class', // ALTA
  'rb.colPending': 'Pending', // ALTA
  'rb.colApproved': 'Approved', // ALTA
  'rb.colEntry': 'Last notebook read', // ALTA
  'rb.colRecap': 'Recap used', // ALTA
  'rb.colAccuracy': 'Accuracy (30 days)', // ALTA
  'rb.colErrors': 'Mistakes (30 days)', // ALTA
  'rb.colReason': 'Most common reason', // ALTA
  'rb.active': 'Active', // ALTA
  'rb.addStudentInStudents': '+ Add student (in the Students tab)', // ALTA
  'rb.editStudentInStudents': 'Edit record (in the Students tab)', // ALTA
  'rb.all': 'All', // ALTA
  'rb.allTypes': 'All types', // ALTA
  'rb.answerHidden': 'Answer hidden', // ALTA
  'rb.approve': 'Approve', // ALTA
  'rb.approved': 'Item approved.', // ALTA
  'rb.archived': 'Archived', // ALTA
  'rb.backToPanel': 'Back to the panel', // ALTA
  'rb.backToPending': 'Back to pending', // ALTA
  'rb.cancel': 'Cancel', // ALTA
  'rb.cardDelivered': 'This item already became a card for the student', // ALTA
  'rb.cardTag': 'Card delivered', // ALTA
  'rb.chooseStudent': 'Choose a student', // ALTA
  'rb.classNoAccount': 'This student has no linked account yet: answers are only kept in the class record.', // ALTA
  'rb.classOf': 'class of {d}', // ALTA
  'rb.reqTitle': 'Student request', // ALTA
  'rb.reqKind.cortar': '{n} asked to cut this', // ALTA
  'rb.reqKind.corrigir': '{n} suggested a fix', // ALTA
  'rb.reqKind.errado': '{n} thinks this is wrong', // ALTA
  'rb.reqReason': 'Reason:', // ALTA
  'rb.reqSuggestion': 'Suggestion:', // ALTA
  'rb.reqApproveCut': 'Approve the cut', // ALTA
  'rb.reqDecline': 'Decline', // ALTA
  'rb.reqKeep': 'It\'s right, keep it', // ALTA
  'rb.reqApplySug': 'Approve the suggestion', // ALTA
  'rb.reqEditApprove': 'Edit and approve', // ALTA
  'rb.reqDeclined': 'Request declined. The card is back for them.', // ALTA
  'rb.reqApplied': 'Suggestion applied.', // ALTA
  'rb.editTitle': 'Edit this item', // ALTA
  'rb.cutThis': '✂ Cut this item', // ALTA
  'rb.cutWarnAll': 'Cutting applies to every student who has this item.', // ALTA
  'rb.cut': 'Cut', // ALTA
  'rb.cutDone': 'Item cut.', // ALTA
  'rb.daysAgo': '{n} days ago', // ALTA
  'rb.edit': 'Edit', // ALTA
  'rb.emptyFilter': 'No items in this filter.', // ALTA
  'rb.emptyStudent': 'No items for this student yet. Add the first one with "+ New item".', // ALTA
  'rb.endAll': 'All correct this round.', // ALTA
  'rb.endHelped': 'Got it with help', // ALTA
  'rb.endMissed': 'To go over again', // ALTA
  'rb.endRedo': 'Review the missed ones', // ALTA
  'rb.endMore': '{n} more that are due', // ALTA
  'rb.endMoreHint': 'From any tab and earlier classes. Each card shows which class it is from.', // ALTA
  'rb.endSome': '{n} to go over again.', // ALTA
  'rb.endTitle': 'End of the round', // ALTA
  'rb.pendOne': '1 grade waiting for the internet', // ALTA
  'rb.pendMany': '{n} grades waiting for the internet', // ALTA
  'rb.pendSaved': '✓ All saved', // ALTA
  'rb.pendEndOne': '1 grade waiting for the internet. It will go through on its own when the connection is back.', // ALTA
  'rb.pendEndMany': '{n} grades waiting for the internet. They will go through on their own when the connection is back.', // ALTA
  'rb.pendRetry': 'Try now', // ALTA
  'rb.pendCloseTitleOne': '1 grade has not been saved yet', // ALTA
  'rb.pendCloseTitleMany': '{n} grades have not been saved yet', // ALTA
  'rb.pendCloseTextOne': 'The internet went down. The grade is kept on this device and will go through on its own when the connection is back, even if you close class mode. Just do not switch devices or clear your browser data before that.', // ALTA
  'rb.pendCloseTextMany': 'The internet went down. The grades are kept on this device and will go through on their own when the connection is back, even if you close class mode. Just do not switch devices or clear your browser data before that.', // ALTA
  'rb.pendCloseRetry': 'Try saving now', // ALTA
  'rb.pendCloseAnyway': 'Close anyway', // ALTA
  'rb.pendDropped': 'A class mode grade could not be saved. Grade that card again.', // ALTA
  'rb.error': 'Could not finish.', // ALTA
  'rb.fAnswer': 'Correct form', // ALTA
  'rb.fCheck': 'To check (only for you)', // ALTA
  'rb.fDate': 'Class date', // ALTA
  'rb.fGap': 'Gap word (alternatives: separate with /)', // ALTA
  'rb.fObservation': 'Notes (the student sees them after answering)', // ALTA
  'rb.fQuestion': 'Meaning / prompt', // ALTA
  'rb.fReset': 'The meaning changed: restart the student\'s progress on this card', // ALTA
  'rb.fResetHint': 'Leave it unchecked to fix typos, accents or the explanation: the student keeps their progress.', // ALTA
  'rb.fType': 'Type', // ALTA
  'rb.fWrong': 'Wrong form (mistakes only)', // ALTA
  'rb.filterAria': 'Filter by status', // ALTA
  'rb.fix': 'Fix it:', // ALTA
  'rb.fullscreen': 'Full screen', // ALTA
  'rb.generateReady': 'Create cards', // ALTA
  'rb.generated': '{n} cards created.', // ALTA
  'rb.generatedPartial': '{ok} created, {fail} failed.', // ALTA
  'rb.keys': 'Space shows · 1 Again · 2 Hard · 3 Good · 4 Easy', // ALTA
  'rb.classEmpty': 'No students in the class yet', // ALTA
  'rb.classMembers': '{n} in the class: {names}', // ALTA
  'rb.classPick': 'Class', // ALTA
  'rb.linkClass': 'Link to class', // ALTA
  'rb.linkedClass': 'Class', // ALTA
  'rb.linkedClassDone': "Class linked. {n} cards delivered to whoever didn't have them yet.", // ALTA
  'rb.noClassrooms': 'No class in this language (create one in Mural).', // ALTA
  'rb.noRecipients': 'The class has no students yet: there is no one to deliver to.', // ALTA
  'rb.orClass': 'or', // ALTA
  'rb.link': 'Link to student', // ALTA
  'rb.linkPick': 'Student account', // ALTA
  'rb.linked': 'Linked', // ALTA
  'rb.linkedAccount': 'Linked account', // ALTA
  'rb.linkedDone': 'Student linked.', // ALTA
  'rb.loadError': 'Could not load the Review Bank. Reload the page.', // ALTA
  'rb.loading': 'Loading...', // ALTA
  'rb.manualEdit': 'Edit manual', // ALTA
  'rb.manualEmpty': 'There is no manual yet. Click "Edit manual" to write your note-taking rules.', // ALTA
  'rb.manualHint': 'Write in simple markdown: headings with #, lists with -, **bold** and tables with |.', // ALTA
  'rb.missing': 'Missing: {f}.', // ALTA
  'rb.modesAria': 'What to review', // ALTA
  'rb.more': 'Show more', // ALTA
  'rb.newItem': '+ New item', // ALTA
  'rb.noAccount': 'No account on the site yet', // ALTA
  'rb.noLinkable': 'No account with an active link in this language to connect.', // ALTA
  'rb.noPermission': 'The Review Bank is part of the Teacher plan.', // ALTA
  'rb.noReason': 'No reason', // ALTA
  'rb.noStudents': 'There are no students in the Review Bank yet.', // ALTA
  'rb.none': '–', // ALTA
  'rb.oAtt': 'Attention', // ALTA
  'rb.oEmpty': 'No students in this filter.', // ALTA
  'rb.oNoStudents': 'No students in the Bank yet. Add them in Students.', // ALTA
  'rb.oLesson': 'Class', // ALTA
  'rb.openClass': 'Open class mode', // ALTA
  'rb.popupBlocked': 'The browser blocked the print window. Allow pop-ups for this site.', // ALTA
  'rb.preview': 'Preview', // ALTA
  'rb.printAnswers': 'Print with answers', // ALTA
  'rb.printStudent': 'Print for the student', // ALTA
  'rb.proposal': 'Review suggestion', // ALTA
  'rb.proposalApplied': 'Suggestion applied.', // ALTA
  'rb.proposalApply': 'Apply', // ALTA
  'rb.proposalDismiss': 'Dismiss', // ALTA
  'rb.readyBanner': '{n} items are ready to become cards.', // ALTA
  'rb.recapDone': 'Recap created with {n} items.', // ALTA
  'rb.recapEmpty': 'The Recap shows up here. Approve some items and create the Recap for the next class.', // ALTA
  'rb.recapHint': 'Ask, then wait for the answer in the target language.', // ALTA
  'rb.recapMake': 'Create Recap for the class of {d}', // ALTA
  'rb.recapNext': 'Next Recap', // ALTA
  'rb.recapNone': 'No approved item is ready for the Recap.', // ALTA
  'rb.recapRemake': 'Create again for {d}', // ALTA
  'rb.recapTitle': 'Recap of the class of {d}', // ALTA
  'rb.recapUnused': 'created on {d}, not used', // ALTA
  'rb.refresh': 'Refresh', // ALTA
  'rb.restore': 'Restore', // ALTA
  'rb.restored': 'Item went back to pending.', // ALTA
  'rb.sByClass': 'Accuracy per class', // ALTA
  'rb.sByType': 'Mistakes by item type', // ALTA
  'rb.tabsAria': 'Student sections', // ALTA
  'rb.tab.desempenho': 'Performance', // ALTA
  'rb.tab.aulas': 'Items by lesson', // ALTA
  'rb.tab.itens': 'All items', // ALTA
  'rb.lessonOf': 'Lesson of {d}', // ALTA
  'rb.lessonNoDate': 'No lesson date', // ALTA
  'rb.sInClass': 'In class', // ALTA
  'rb.sAtHome': 'At home', // ALTA
  'rb.sBrought': 'Before moving over', // ALTA
  'rb.broughtNote': 'Before moving over: how many times they saw these items in the old study tool, before bringing their progress to the site. For a class, it adds up every member. It is a count only: it does not show the day or whether they got it right. It is not part of In class or At home.', // ALTA
  'rb.broughtTag': 'Before moving over: {n} times', // ALTA
  'rb.broughtTag1': 'Before moving over: 1 time', // ALTA
  'rb.broughtHint': 'How many times they saw this item in the old study tool, before bringing their progress to the site.', // ALTA
  'rb.sDays': 'classes reviewed', // ALTA
  'rb.sHelp': 'with help', // ALTA
  'rb.sHint': 'since tracking started', // ALTA
  'rb.sNoMiss': 'No mistakes recorded.', // ALTA
  'rb.sNoReason': 'No reasons noted.', // ALTA
  'rb.sOk': 'got it', // ALTA
  'rb.sReasons': 'Reasons for mistakes', // ALTA
  'rb.sTip': '{d}: {a} correct, {h} with help, {e} mistakes', // ALTA
  'rb.sNote': 'In class: answers given in Class mode. At home: answers from when the student reviews the cards on the site (recorded since 10/19/2026; anything earlier is not shown here).', // ALTA
  'rb.sTitle': 'Performance (class and home)', // ALTA
  'rb.typed.title': 'What was typed when wrong ({n})', // ALTA
  'rb.typed.expected': 'Card answer:', // ALTA
  'rb.typed.note': 'Only home study keeps the text, and only when the answer is wrong. It is deleted after 180 days.', // ALTA
  'rb.streakTag': 'Missed the last {n}', // ALTA
  'rb.struggle.title': 'Items missed in a row ({n})', // ALTA
  'rb.struggle.hint': 'Missed the last 3 times or more. It may just be hard, or the card may be asking for something else: check what was typed.', // ALTA
  'rb.struggle.lastTyped': 'Last typed answers:', // ALTA
  'rb.struggle.see': 'See item', // ALTA
  'rb.sTop': 'Most missed', // ALTA
  'rb.sTotal': 'answers', // ALTA
  'rb.sWrong': 'missed', // ALTA
  'rb.save': 'Save', // ALTA
  'rb.saveApprove': 'Save and approve', // ALTA
  'rb.saved': 'Saved.', // ALTA
  'rb.savedDelivered': 'Saved and delivered to the student.', // ALTA
  'rb.savedReset': 'Saved. The student\'s progress on this card was restarted.', // ALTA
  'rb.say': 'How do you say:', // ALTA
  'rb.search': 'Search items', // ALTA
  'rb.searchStudent': 'Search student', // ALTA
  'rb.sfDateAdd': 'Add date', // ALTA
  'rb.sfDateDel': 'Remove date', // ALTA
  'rb.sfDates': 'Dates of the next classes', // ALTA
  'rb.sfNotebook': 'Class notebook', // ALTA
  'rb.sfNotebookNone': 'No notebook', // ALTA
  'rb.nbOpen': 'Open notebook', // ALTA
  'rb.nbChange': 'Change notebook', // ALTA
  'rb.nbChangeHint': 'Paste the link of the notebook you already have (or just its id). The site never creates a new notebook.', // ALTA
  'rb.nbUse': 'Use this notebook', // ALTA
  'rb.nbInvalid': 'I could not find a notebook in that link. Paste the Google Docs link.', // ALTA
  'rb.nbConfirm': 'Change the notebook of {name}? The nightly routine will start reading the new notebook. Confirm only if it is the right one.', // ALTA
  'rb.nbPending': 'New notebook chosen. Click Save to apply it.', // ALTA
  'rb.sfAgenda': 'Calendar names (as they appear in the event title)', // ALTA
  'rb.sfAgendaAdd': 'Add name', // ALTA
  'rb.sfAgendaNew': 'New name', // ALTA
  'rb.sfAgendaDel': 'Remove this name', // ALTA
  'rb.sfNoAgenda': 'No names yet.', // ALTA
  'rb.sfLastRead': 'Last notebook reading', // ALTA
  'rb.sfLastReadHint': 'The nightly routine only reads entries after this date. If you move the date back, it reads again (repeated items are ignored).', // ALTA
  'rb.sfLastReadClear': 'Clear (read everything)', // ALTA
  'rb.dangerTitle': 'Danger zone', // ALTA
  'rb.deleteStudent': 'Delete student…', // ALTA
  'rb.delTitle': 'Delete for good: {name}', // ALTA
  'rb.delIntro': 'Archiving hides the student and keeps everything. Deleting removes it forever.', // ALTA
  'rb.delWill': 'What will be deleted', // ALTA
  'rb.delItems': 'Bank items: {n}', // ALTA
  'rb.delRecaps': 'Recaps: {n}', // ALTA
  'rb.delBlocked': 'This student has {cards} delivered cards, {mem} items with memory and {rev} saved answers. To avoid losing progress, archive instead of deleting.', // ALTA
  'rb.delTypeName': 'To confirm, type the student name: {name}', // ALTA
  'rb.delJustArchive': 'I would rather just archive', // ALTA
  'rb.delForever': 'Delete forever', // ALTA
  'rb.delDone': 'Student deleted.', // ALTA
  'rb.archivedDone': 'Student archived.', // ALTA
  'rb.itemMove': 'Move', // ALTA
  'rb.moveTitle': 'Move this item to another student', // ALTA
  'rb.movePick': 'Choose the student', // ALTA
  'rb.moveConfirm': 'Move', // ALTA
  'rb.moveNone': 'There is no other active student for this language.', // ALTA
  'rb.moveDone': 'Item moved.', // ALTA
  'rb.moveNote': 'An item that already became a card can only go to someone whose cards are delivered to the same place.', // ALTA
  'rb.itemDelete': 'Delete', // ALTA
  'rb.itemDeleteConfirm': 'Delete this item forever?', // ALTA
  'rb.itemDeleted': 'Item deleted.', // ALTA
  'rb.itemHasCardHint': 'Already a card: use Cut.', // ALTA
  'rb.moreActions': 'More actions', // ALTA
  'rb.selSafe': 'Select all non-sensitive', // ALTA
  'rb.selNone': 'Clear selection', // ALTA
  'rb.selCount': 'Selected: {n}', // ALTA
  'rb.batchApprove': 'Approve selected', // ALTA
  'rb.batchCut': 'Cut selected', // ALTA
  'rb.batchConfirmApprove': 'Approve {n} items? Each one becomes a card for the people who receive them.', // ALTA
  'rb.batchConfirmCut': 'Cut {n} items?', // ALTA
  'rb.batchDone': '{ok} done, {fail} failed.', // ALTA
  'rb.batchPick': 'Select for batch', // ALTA
  'rb.dupTitle': 'Possible duplicates', // ALTA
  'rb.dupHint': 'These records look like the same person (same notebook or similar name).', // ALTA
  'rb.dupMerge': 'Merge into one…', // ALTA
  'rb.dupNot': 'Not a duplicate', // ALTA
  'rb.dupKeep': 'Kept: {name}', // ALTA
  'rb.dupDrop': 'Removed: {name}', // ALTA
  'rb.dupSwap': 'Swap which one stays', // ALTA
  'rb.dupPreview': 'What happens when merging', // ALTA
  'rb.dupLine': 'Items moving to the record that stays: {moved}. Already there (ignored): {dup}. Recaps moving: {rm}. Already there: {rd}.', // ALTA
  'rb.dupNoLoss': 'Cards already delivered do not change and item memory is kept. Answers and requests of the repeated items move to the item that stays: nothing is lost.', // ALTA
  'rb.dupLink': 'The linked account of the record that leaves moves to the record that stays.', // ALTA
  'rb.dupHistory': 'Moving to the item that stays: {rv} class-mode answers and {rq} student requests.', // ALTA
  'rb.err.different_targets': 'the two records have different accounts or classes. Unlink one of them before merging.', // ALTA
  'rb.dupConfirm': 'Merge now', // ALTA
  'rb.dupCancel': 'Cancel', // ALTA
  'rb.dupDone': 'Records merged.', // ALTA
  'rb.dupBlocked': 'Cannot merge: {why}', // ALTA
  'rb.err.has_card_other_recipient': 'the item already became a card for another person or class.', // ALTA
  'rb.err.duplicate_has_card': 'a repeated item already became a card. Cut one of them first.', // ALTA
  'rb.err.duplicate_in_target': 'this item already exists for the other student.', // ALTA
  'rb.err.language_mismatch': 'both students must have the same language.', // ALTA
  'rb.err.has_progress': 'this student already has cards or saved memory. Archive instead of deleting.', // ALTA
  'rb.err.has_card': 'this item already became a card. Use Cut.', // ALTA
  'rb.err.same_student': 'pick another student.', // ALTA
  'rb.err.not_authorized': 'not allowed.', // ALTA
  'rb.sfLang': 'Language studied', // ALTA
  'rb.sfName': 'Name', // ALTA
  'rb.sfNeedName': 'Write the student\'s name.', // ALTA
  'rb.sfNoDates': 'No dates yet.', // ALTA
  'rb.sfAgent': 'Update automatically every night', // ALTA
  'rb.sfAgentHint': "Turn this on only when this student already uses the site (linked account). The nightly routine then brings new items from the notebook and creates the cards. While it is off, the old Bank (artifact) owns this student's data.", // ALTA
  'rb.sfRef': 'Student\'s reference language', // ALTA
  'rb.sfStatus': 'Status', // ALTA
  'rb.showAnswer': 'Show answer', // ALTA
  'rb.skip': 'Skip', // ALTA
  'rb.statsEmpty': 'No answers recorded yet. Numbers show up after the next class mode.', // ALTA
  'rb.studentsAria': 'Students', // ALTA
  'rb.pickAria': 'Choose a student', // ALTA
  'rb.pickPend': '{n} to check', // ALTA
  'rb.archivedTag': 'archived', // ALTA
  'rb.nothingToCheck': 'Nothing to check', // ALTA
  'rb.toCheck': 'To check', // ALTA
  'rb.toCheckColon': 'To check:', // ALTA
  'rb.today': 'Today', // ALTA
  'rb.typeAria': 'Type', // ALTA
  'rb.unlink': 'Unlink', // ALTA
  'rb.unlinkedDone': 'Student unlinked. Cards already delivered stay with them.', // ALTA
  'rb.undo': 'Undo', // ALTA
  'rb.cutUndone': 'Cut undone. The item is back as it was.', // ALTA
  'rb.updatedAt': 'Updated {d}', // ALTA
  'rb.whyMissed': 'Why was it missed?', // ALTA
  'rb.imp.title': 'Import data from the old Review Bank', // ALTA
  'rb.imp.hint': 'Choose the .json file exported from the old Review Bank. Nothing is delivered to anyone: items come in as they were, and cards are only created after you link the student and click Create cards.', // ALTA
  'rb.imp.note': 'Importing again is safe: what already exists here is not overwritten or duplicated.', // ALTA
  'rb.imp.cStudents': 'students', // ALTA
  'rb.imp.cItems': 'items', // ALTA
  'rb.imp.cPending': 'pending', // ALTA
  'rb.imp.cRecaps': 'recaps', // ALTA
  'rb.imp.cReviews': 'answers', // ALTA
  'rb.imp.warn': '{n} records in the file were skipped because data was missing.', // ALTA
  'rb.imp.manual': 'Replace the current Manual with the one in the file', // ALTA
  'rb.imp.run': 'Import', // ALTA
  'rb.imp.progress': 'Importing {name}…', // ALTA
  'rb.imp.done': 'Imported: {s} students and {i} items. Now link the students who have an account.', // ALTA
  'rb.imp.errRun': 'The import stopped.', // ALTA
  'rb.imp.err.json': 'This file is not valid JSON.', // ALTA
  'rb.imp.err.format': 'This file is not in the Review Bank format.', // ALTA
  'rb.imp.err.empty': 'The file has no students to import.', // ALTA
  'rb.reason.nao_lembrou': 'Didn\'t remember', // ALTA
  'rb.reason.em_parte': 'Partly remembered', // ALTA
  'rb.reason.confundiu': 'Mixed up with another word', // ALTA
  'rb.reason.genero': 'Gender or article', // ALTA
  'rb.reason.conjugacao': 'Wrong conjugation', // ALTA
  'rb.reason.tempo': 'Wrong tense', // ALTA
  'rb.reason.auxiliar': 'Wrong auxiliary', // ALTA
  'rb.reason.ordem': 'Word order', // ALTA
  'rb.reason.preposicao': 'Preposition', // ALTA
  'rb.reason.concordancia': 'Agreement', // ALTA
  'rb.reason.repetiu': 'Made the same mistake', // ALTA
  'rb.reason.corrigiu_parte': 'Partly corrected', // ALTA
  'rb.reason.som': 'Wrong sound', // ALTA
  'rb.reason.tonico': 'Stress', // ALTA
  'rb.sensitiveTag': 'Sensitive', // ALTA
  'rb.sensitiveHint': 'Personal content or strong language: it does not become a card on its own.', // ALTA
  'rb.fSensitive': 'Sensitive content: it does not become a card on its own, you decide', // ALTA
  'publicDeckCopies.adminHint': 'How many people added each public deck (each account counts once; re-copies only add to "Copies"). Counted since Oct 12, 2026.', // ALTA
  'publicDeckCopies.error': 'Couldn\'t load public decks right now.', // ALTA
  'publicDeckCopies.people': 'People', // ALTA
  'publicDeckCopies.copies': 'Copies', // ALTA
  'publicDeckCopies.last': 'Last copy', // ALTA
  'publicDeckCopies.unpublished': 'unpublished', // ALTA
  'studentDecks.deck': 'Deck', // ALTA
  'studentDecks.hint': 'You see each deck\'s name and numbers (subdecks included), without opening the cards. Only what the student has already synced counts.', // ALTA
  'studentDecks.empty': 'The student has no cards in decks yet.', // ALTA
  'studentDecks.error': 'Couldn\'t load the student\'s decks right now.', // ALTA
  'panel.classLog.attendance': 'Attendance', // ALTA
  'panel.classLog.attendanceNone': 'Not recorded', // ALTA
  'panel.classLog.skills': 'Skills practiced', // ALTA
  'panel.classLog.classrooms': 'Classes', // ALTA
  'panel.gcal.formerHint': 'Former students are at the end of the list: the lesson only goes into their history, with no Board notice.', // ALTA
  'panel.gcal.formerBankGroup': 'Former students without an account (history only)', // ALTA
  'panel.classLog.formerTag': 'former student', // ALTA
  'panel.classLog.forWhom': 'For whom', // ALTA
  'panel.classLog.moreFields': 'More fields (Observations and Notes)', // ALTA
  'panel.classLog.classroomsHint': 'A class lesson is logged once and shows up for every student in the class.', // ALTA
  'panel.classLog.labels.name': 'Label name', // ALTA
  'panel.classLog.labels.color': 'Color', // ALTA
  'panel.classLog.labels.archive': 'Archive', // ALTA
  'panel.classLog.color.green': 'Green', // ALTA
  'panel.classLog.color.red': 'Red', // ALTA
  'panel.classLog.color.yellow': 'Yellow', // ALTA
  'panel.classLog.color.orange': 'Orange', // ALTA
  'panel.classLog.color.blue': 'Blue', // ALTA
  'panel.classLog.color.purple': 'Purple', // ALTA
  'panel.classLog.color.gray': 'Gray', // ALTA
  'panel.classLog.color.pink': 'Pink', // ALTA
  'panel.classLog.color.brown': 'Brown', // ALTA
  'panel.classLog.labels.createPlaceholder': 'Type a name and press Enter to create a label', // ALTA
  'panel.classLog.labels.edit': 'Edit the {name} label', // ALTA
  'panel.classLog.labels.done': 'Done', // ALTA
  'panel.classLog.time': 'Time (optional)', // ALTA
  'panel.classLog.durationMin': 'Length', // ALTA
  'panel.classLog.repeatWeekly': 'Repeat every week', // ALTA
  'panel.classLog.repeatUntil': 'Until', // ALTA
  'panel.classLog.repeatHint': 'Creates one lesson a week, same day and time, until that date (52 at most).', // ALTA
  'panel.classLog.view.lessons': 'Lessons', // ALTA
  'panel.classLog.view.check': 'To check', // ALTA
  'panel.classLog.checkHint': 'Lessons that came from Notion and Google Calendar and need you: approve them, say whose they are, or discard them.', // ALTA
  'panel.classLog.cal.legend': 'The color is the attendance one; no color = scheduled lesson or not logged yet.', // ALTA
  'panel.classLog.cal.schedule': 'Schedule a lesson on this day', // ALTA
  'panel.notion.formerGroup': 'Former students (history only)', // ALTA
  'panel.notion.formerHint': 'Former student: the lesson only goes into their history, with no Board notice.', // ALTA
  'panel.notion.assignRow': 'Link this lesson', // ALTA
  'panel.notion.assignHint': 'This row has no student record in Notion. Pick who this one lesson belongs to, or discard it if it isn\'t a lesson (e.g. a sales pitch).', // ALTA
  'panel.notion.title': 'Notion', // ALTA
  'panel.notion.more': 'More Notion options', // ALTA
  'panel.notion.oneWayShort': 'Read-only, from Notion to the site', // ALTA
  'panel.notion.ind.recent': 'updated in 7 days', // ALTA
  'panel.notion.ind.linked': 'linked lessons', // ALTA
  'panel.notion.ind.approval': 'to approve', // ALTA
  'panel.notion.ind.review': 'to review', // ALTA
  'panel.notion.on': 'Connected', // ALTA
  'panel.notion.toCheck': '{n} to check', // ALTA
  'panel.notion.oneWay': 'One-way sync: Notion → site. The site only reads your Notion; nothing is written there.', // ALTA
  'panel.notion.howItWorks': 'Connect your Notion lesson database: every hour the site reads new or edited rows and fills in the lesson for the same student and day (or creates it). That way the board notice, the bell and the Review Bank cards go out on their own.', // ALTA
  'panel.notion.connect': 'Connect Notion', // ALTA
  'panel.notion.reconnect': 'Connect again', // ALTA
  'panel.notion.loadError': 'Couldn\'t load Notion right now.', // ALTA
  'panel.notion.connectedTo': 'Connected to {name}.', // ALTA
  'panel.notion.nextPick': 'Now choose your lesson database and tell the site which column is which.', // ALTA
  'panel.notion.pickDatabaseBtn': 'Choose the lesson database', // ALTA
  'panel.notion.disconnect': 'Disconnect', // ALTA
  'panel.notion.disconnectConfirm': 'Disconnect Notion? Lessons already on the site stay as they are.', // ALTA
  'panel.notion.disconnected': 'Notion disconnected.', // ALTA
  'panel.notion.sourceLine': 'Reading "{title}" ({name})', // ALTA
  'panel.notion.errReconnect': 'Notion asked you to sign in again. Click "Connect again".', // ALTA
  'panel.notion.errGeneric': 'Something went wrong with Notion. Try again in a moment.', // ALTA
  'panel.notion.syncNow': 'Read now', // ALTA
  'panel.notion.reading': 'Reading Notion...', // ALTA
  'panel.notion.synced': 'Notion read.', // ALTA
  'panel.notion.editColumns': 'Columns', // ALTA
  'panel.notion.otherDatabase': 'Change database', // ALTA
  'panel.notion.pickDatabase': 'Which one is your lesson database?', // ALTA
  'panel.notion.useThis': 'Use this one', // ALTA
  'panel.notion.noDatabases': 'No Notion database was shared with the site.', // ALTA
  'panel.notion.noDatabasesHint': 'Can\'t find yours? Click "Connect again" and, in Notion, tick your lesson database in the list of pages the site can read.', // ALTA
  'panel.notion.cancel': 'Cancel', // ALTA
  'panel.notion.columnsTitle': 'Columns of "{title}"', // ALTA
  'panel.notion.columnsHint': 'Tell the site which Notion column holds each piece of information. Only Date and Student are required; anything left blank isn\'t read.', // ALTA
  'panel.notion.relationHint': 'A column linked to another database (a relation, like a student record) only shows up here if that other database is also shared with the site in Notion (⋯ > Connections). The site only reads each page\'s name.', // ALTA
  'panel.notion.f.date': 'Date', // ALTA
  'panel.notion.f.student': 'Student or class', // ALTA
  'panel.notion.f.topic': 'Lesson topic', // ALTA
  'panel.notion.f.homework': 'For next lesson', // ALTA
  'panel.notion.f.attendance': 'Attendance', // ALTA
  'panel.notion.f.skills': 'Skills', // ALTA
  'panel.notion.f.language': 'Language', // ALTA
  'panel.notion.pickColumn': 'Choose the column', // ALTA
  'panel.notion.noColumn': 'Don\'t read', // ALTA
  'panel.notion.importFrom': 'Bring lessons from', // ALTA
  'panel.notion.importFromHint': 'Lessons from before today go to "To approve": students only see them after you approve, and there\'s no board notice.', // ALTA
  'panel.notion.saveSource': 'Save and read', // ALTA
  'panel.notion.needDateStudent': 'Choose at least the Date and Student columns.', // ALTA
  'panel.notion.errSave': 'Couldn\'t save. Check the columns and the date.', // ALTA
  'panel.notion.reviewTitle': 'From Notion to check', // ALTA
  'panel.notion.tabApproval': 'To approve ({n})', // ALTA
  'panel.notion.tabReview': 'To review ({n})', // ALTA
  'panel.notion.tabWaiting': 'Waiting for an account ({n})', // ALTA
  'panel.notion.approvalHint': 'Lessons from before you connected Notion. Approving saves them to the lesson with no board notice or bell.', // ALTA
  'panel.notion.reviewHint': 'The site couldn\'t tell whose lesson this is. Link the name once and the next rows with that name come in on their own.', // ALTA
  'panel.notion.waitingTabHint': 'Students who don\'t have an account on the site yet (or aren\'t linked to you). Their lessons come in once the account is linked.', // ALTA
  'panel.notion.approveAll': 'Approve all ({n})', // ALTA
  'panel.notion.approve': 'Approve', // ALTA
  'panel.notion.discard': 'Discard', // ALTA
  'panel.notion.approved': 'Lesson approved.', // ALTA
  'panel.notion.approvedAll': 'Lessons approved.', // ALTA
  'panel.notion.discarded': 'Row discarded. The lesson on the site didn\'t change.', // ALTA
  'panel.notion.pick': 'Whose lesson is this?', // ALTA
  'panel.notion.pickFirst': 'Choose the student or class.', // ALTA
  'panel.notion.link': 'Link', // ALTA
  'panel.notion.ignoreName': 'Ignore this name', // ALTA
  'panel.notion.linkHint': 'Applies to every row with "{name}".', // ALTA
  'panel.notion.linked': 'Done.', // ALTA
  'panel.notion.linkConfirmTitle': 'Link this name?', // ALTA
  'panel.notion.linkConfirmText': 'All lessons for "{name}" in Notion will go to "{who}", current and future ones.', // ALTA
  'panel.notion.linkConfirmDiff': 'Careful: the names are different. If the right person is not on the list, add them first in Students > "+ New student".', // ALTA
  'panel.notion.namesTitle': 'Linked names ({n})', // ALTA
  'panel.notion.namesHint': 'Who gets the lessons for each Notion name. "Change" also moves the lessons already recorded; "Undo" only forgets the link.', // ALTA
  'panel.notion.nameIgnored': 'ignored name', // ALTA
  'panel.notion.nameDiff': 'Different names', // ALTA
  'panel.notion.nameNew': 'Who gets the lessons for this name', // ALTA
  'panel.notion.relinkTitle': 'Change who gets the lessons?', // ALTA
  'panel.notion.relinkMoves': { one: '{n} lesson already recorded moves too.', other: '{n} lessons already recorded move too.' }, // ALTA
  'panel.notion.undoTitle': 'Undo this link?', // ALTA
  'panel.notion.undoText': 'Lessons already recorded stay where they are. New lessons for "{name}" are recognized by name again or wait for you in "To check".', // ALTA
  'panel.notion.noName': 'No name', // ALTA
  'panel.notion.inNotion': 'in Notion: {name}', // ALTA
  'panel.notion.r.unknown': 'A name the site didn\'t recognize.', // ALTA
  'panel.notion.r.many': 'More than one student with this name.', // ALTA
  'panel.notion.r.lang': 'This student studies more than one language with you: pick which.', // ALTA
  'panel.notion.r.noDate': 'Row without a date.', // ALTA
  'panel.notion.r.noName': 'Row without a student.', // ALTA
  'panel.notion.connectedToast': 'Notion connected.', // ALTA
  'panel.notion.cancelledToast': 'Notion connection cancelled.', // ALTA
  'panel.notion.confirmFailed': "We couldn't confirm the Notion connection. Start again in the same browser where you're signed in to the site.", // ALTA
  'panel.gcal.more': 'More Google Calendar options', // ALTA
  'panel.gcal.on': 'Connected', // ALTA
  'panel.gcal.toReview': '{n} to review', // ALTA
  'panel.gcal.ind.linked': 'linked lessons', // ALTA
  'panel.gcal.ind.review': 'to review', // ALTA
  'panel.gcal.ind.waiting': 'waiting for an account', // ALTA
  'panel.gcal.title': 'Google Calendar', // ALTA
  'panel.gcal.oneWay': 'One-way sync: Google Calendar → site. The site only reads your calendar; nothing is written to your Google account.', // ALTA
  'panel.gcal.howItWorks': 'Connect your Google account and choose the calendars with your lessons. Every 15 minutes the site reads the events and creates or updates each lesson on the right day and time, recognizing the student by the name in the title or the guest\'s email. If you move a lesson in Google, the site follows.', // ALTA
  'panel.gcal.connect': 'Connect Google Calendar', // ALTA
  'panel.gcal.connectedAs': 'Connected as {email}', // ALTA
  'panel.gcal.lastRead': 'last read: {when}', // ALTA
  'panel.gcal.never': 'not read yet', // ALTA
  'panel.gcal.justNow': 'just now', // ALTA
  'panel.gcal.minAgo': '{n} min ago', // ALTA
  'panel.gcal.calendars': 'Calendars', // ALTA
  'panel.gcal.calendarsHint': 'Check the calendars that have lessons. "Every event is a lesson": anything the site doesn\'t recognize goes to review. "Only recognized events": personal events (lunch, birthdays) are ignored.', // ALTA
  'panel.gcal.primary': 'main', // ALTA
  'panel.gcal.modeAll': 'Every event is a lesson', // ALTA
  'panel.gcal.modeMatched': 'Only recognized events', // ALTA
  'panel.gcal.noCalendars': 'No calendars found. Click "Refresh calendar list".', // ALTA
  'panel.gcal.syncNow': 'Read now', // ALTA
  'panel.gcal.refreshList': 'Refresh calendar list', // ALTA
  'panel.gcal.disconnect': 'Disconnect', // ALTA
  'panel.gcal.disconnectConfirm': 'Disconnect Google Calendar? Your lessons stay on the site; it just stops reading your calendar.', // ALTA
  'panel.gcal.disconnected': 'Google Calendar disconnected.', // ALTA
  'panel.classLog.classroomsSelected': { one: '{n} class', other: '{n} classes' }, // ALTA
  'panel.classLog.membersCount': { one: '{n} student', other: '{n} students' }, // ALTA
  'loading.notion': 'Loading Notion...', // ALTA
  'loading.googleCalendar': 'Loading Google Calendar...', // ALTA
  'loading.reviewBank': 'Loading the Review Bank...', // ALTA
  'panel.classLog.whoPlaceholder': 'Choose students or a class', // ALTA
  'panel.gcal.waitingTitle': 'Students without a site account', // ALTA
  'panel.gcal.waitingHint': 'These events were already recognized and are kept. They become lessons on their own once the student creates an account and is linked to you.', // ALTA
  'panel.gcal.reviewTitle': 'Events to review ({n})', // ALTA
  'panel.gcal.reviewHint': 'The site didn\'t recognize these events. Choose whose lesson it is, or mark "Not a lesson" or "Not on the site" (former student or a student who doesn\'t use the site: it doesn\'t become a lesson). With "remember" checked, it also applies to future events from the same person (by guest email) or with the same title. A student who will be linked to you later: use "Skip for now". The event goes to Skipped and becomes a lesson on its own once the site recognizes the student.', // ALTA
  'panel.gcal.pick': 'Whose lesson is this?', // ALTA
  'panel.gcal.pickFirst': 'Choose the student or class first. Student not on the list: use "Skip for now" or "Not on the site".', // ALTA
  'panel.gcal.assign': 'Save', // ALTA
  'panel.gcal.ignore': 'Not a lesson', // ALTA
  'panel.gcal.remember': 'Remember for future events from this person (or with this title)', // ALTA
  'panel.gcal.calendarGone': 'calendar no longer in the list', // ALTA
  'panel.gcal.noTitle': '(no title)', // ALTA
  'panel.gcal.noAccountGroup': 'Students without a site account', // ALTA
  'panel.gcal.cancelledHint': 'This event was deleted or canceled in Google. The lesson stays on the site with everything you recorded until you choose what to do.', // ALTA
  'panel.gcal.deleteLessonTitle': 'Delete this lesson from the site?', // ALTA
  'panel.gcal.deleteLessonText': 'This lesson already has things recorded (topic, attendance, notes or a Notion row). All of it leaves the site with the lesson, and the Notion row is no longer read. This cannot be undone.', // ALTA
  'panel.gcal.lessonDeleted': 'Lesson deleted.', // ALTA
  'panel.gcal.saved': 'Done.', // ALTA
  'panel.gcal.reconnect': 'Connect again', // ALTA
  'panel.gcal.restored': 'Back in To review.', // ALTA
  'panel.gcal.restore': 'Bring back', // ALTA
  'panel.gcal.dateRange': '{from} to {to}', // ALTA
  'panel.gcal.outsideCount': '{n} events', // ALTA
  'panel.gcal.outsideCountOne': '1 event', // ALTA
  'panel.gcal.emptyOutside': 'No one marked as not on the site.', // ALTA
  'panel.gcal.outsideHint': 'People marked as "Not on the site" (former students or students who don\'t use the site). Their events don\'t become lessons. "Bring back" returns all of that person\'s events to the To review list.', // ALTA
  'panel.gcal.tabOutside': 'Not on the site ({n})', // ALTA
  'panel.gcal.emptySkipped': 'No skipped events.', // ALTA
  'panel.gcal.emptyOpen': 'Nothing to review right now.', // ALTA
  'panel.gcal.skippedHint': 'Skipped events are still read: they become lessons on their own once the site recognizes the student.', // ALTA
  'panel.gcal.outsideTitle': 'Former student or a student who doesn\'t use the site: the event doesn\'t become a lesson', // ALTA
  'panel.gcal.outside': 'Not on the site', // ALTA
  'panel.gcal.unskipped': 'Back on the list.', // ALTA
  'panel.gcal.skipped': 'Moved to Skipped.', // ALTA
  'panel.gcal.unskip': 'Back to the list', // ALTA
  'panel.gcal.skip': 'Skip for now', // ALTA
  'panel.gcal.showMore': 'Show {n} more ({rest} left)', // ALTA
  'panel.gcal.sortOldest': 'Oldest first', // ALTA
  'panel.gcal.sortRecent': 'Most recent first', // ALTA
  'panel.gcal.sortLabel': 'Order', // ALTA
  'panel.gcal.tabSkipped': 'Skipped ({n})', // ALTA
  'panel.gcal.tabOpen': 'To review ({n})', // ALTA
  'panel.gcal.reading': 'Reading your calendar...', // ALTA
  'panel.gcal.synced': 'Calendar read.', // ALTA
  'panel.gcal.loadError': 'Couldn\'t load the Google connection right now.', // ALTA
  'panel.gcal.errReconnect': 'Google asked you to connect again. Click "Connect again" (nothing is lost).', // ALTA
  'panel.gcal.errGeneric': 'Something went wrong with Google Calendar. Please try again in a moment.', // ALTA
  'panel.gcal.connectedToast': 'Google Calendar connected. Now choose the calendars with your lessons.', // ALTA
  'panel.gcal.cancelledToast': 'Google connection canceled.', // ALTA
  'panel.gcal.confirmFailed': "We couldn't confirm the Google Calendar connection. Start again in the same browser where you're signed in to the site.", // ALTA
  'panel.gcal.timeFromGoogle': 'Time comes from Google Calendar: to change it, change it there.', // ALTA
  'rb.sub.cards': 'Cards', // ALTA
  'panel.notion.nameChange': 'Change', // ALTA
  'panel.notion.nameUndo': 'Undo', // ALTA
};
