/**
 * T-269: the privacy policy says what the server really keeps, in each of its
 * four languages, as App Review 5.1.1(i) and Google's brand verification ask.
 * Read through the real app and its /privacy and /support routes. Every language
 * is written on its own, so every language is checked on its own.
 */
import { jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const database = { get: jest.fn(), all: jest.fn(), run: jest.fn(), transaction: jest.fn() };
jest.unstable_mockModule('../../database/db.js', () => ({ default: database, isPostgres: false }));
jest.unstable_mockModule('../../config/env.js', () => { throw new Error('Tests must not load .env'); });

const runtime = { ensureInitialized: jest.fn(), checkReady: jest.fn() };
const LANGS = ['en', 'ru', 'es', 'de'];
const TRANSLATIONS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../src/i18n/translations');

// The app's plain strings, by language: a button the policy names has to exist.
function strings(file) {
  const source = fs.readFileSync(path.join(TRANSLATIONS, file), 'utf8');
  const byLang = {};
  for (const [, lang, body] of source.matchAll(/export const (\w+) = \{([\s\S]*?)\n\};/g)) {
    byLang[lang] = {};
    for (const [, key, value] of body.matchAll(/^\s+(\w+): '((?:[^'\\]|\\.)*)',$/gm)) {
      byLang[lang][key] = value.replace(/\\(.)/g, '$1');
    }
  }
  return byLang;
}
const calendarSync = strings('calendarSync.ts');
const profile = strings('profile.ts');

let server;
const pages = {};
beforeAll(async () => {
  const { createApp } = await import('../../app.js');
  await new Promise((resolve, reject) => {
    server = createApp({ databaseRuntime: runtime }).listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  for (const page of ['privacy', 'support']) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/${page}`);
    expect(response.status).toBe(200);
    pages[page] = await response.text();
  }
});
afterAll(async () => {
  server?.closeAllConnections();
  if (server) await new Promise(resolve => server.close(resolve));
});

function markup(page, lang) {
  const match = new RegExp(`<section data-content="${lang}"[^>]*>([\\s\\S]*?)</section>`).exec(pages[page]);
  expect(match).not.toBeNull();
  return match[1];
}
// Markup out and lines joined, so a phrase broken across lines still reads.
const text = (page, lang) => markup(page, lang).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

// The part of the policy under one <h2>, up to the next one.
function part(lang, heading) {
  const html = markup('privacy', lang);
  const start = html.search(heading);
  expect(start).toBeGreaterThanOrEqual(0);
  const next = html.indexOf('<h2>', start + 4);
  return html.slice(start, next < 0 ? undefined : next).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
}

const COPY = {
  en: {
    processors: /same or equal protection as stated in this policy/,
    signIns: /time of your last sign-in/i,
    inbox: /notifications? .*inbox/i,
    seen: /marked as seen/i,
    ipHash: /keyed hash of your IP address/i,
    hostingLogs: /Vercel[^.]*about an hour/i,
    restoreHistory: /Neon[^.]*up to 7 days/i,
    keepsImported: /Turning off Auto Sync[^.]*does not remove/i,
    oldButton: 'Clear imported',
    cardPromise: /card details|payment provider/i,
    noPayments: [/No payment details — the app does not process payments, see below/,
      /Rehearsly has no in-app purchases and does not process payments, so we do not receive or store any payment details\./],
    // "busy and free periods" is free time, not a price.
    price: /\bfree\b|\bat no cost\b|\bcharges nothing\b/i,
    priceAllowed: ['busy and free periods'],
  },
  ru: {
    processors: /защищает их не хуже, чем обещает эта политика/,
    signIns: /время последнего входа/i,
    inbox: /Уведомления, отправленные вам[^.]*на экране «Уведомления»/,
    seen: /просмотрен/i,
    ipHash: /хеш вашего IP-адреса/i,
    hostingLogs: /Vercel[^.]*около часа/i,
    restoreHistory: /Neon[^.]*до 7 дней/i,
    keepsImported: /выключить переключатель «Автосинхронизация»[^.]*не удалится/,
    oldButton: 'Очистить импортированные',
    cardPromise: /данные (банковских )?карт|платёжн/i,
    noPayments: [/Данные об оплате — в приложении нет покупок и платежей, см\. ниже/,
      /В Rehearsly нет покупок и платежей, поэтому данных об оплате мы не получаем и не храним\./],
    price: /бесплат/i,
    priceAllowed: [],
  },
  es: {
    processors: /los protege al menos tan bien como promete esta política/,
    signIns: /hora de tu último inicio de sesión/i,
    inbox: /notificaciones[^.]*bandeja de entrada/i,
    seen: /marcad[oa]s? como vist[oa]s?/i,
    ipHash: /hash con clave de tu dirección IP/i,
    hostingLogs: /Vercel[^.]*alrededor de una hora/i,
    restoreHistory: /Neon[^.]*un máximo de 7 días/i,
    keepsImported: /Si desactivas la sincronización automática[^.]*no se borran/,
    oldButton: 'Borrar lo importado',
    cardPromise: /tarjeta|proveedor de pagos/i,
    noPayments: [/Datos de pago: en la aplicación no hay compras ni pagos, véase más abajo/,
      /En Rehearsly no hay compras ni pagos, así que no recibimos ni guardamos datos de pago\./],
    price: /gratuit|gratis|sin coste/i,
    priceAllowed: [],
  },
  de: {
    processors: /mindestens so gut/,
    signIns: /Zeitpunkt deiner letzten Anmeldung/i,
    inbox: /Mitteilungen[^.]*Posteingang/i,
    seen: /als gesehen markiert/i,
    ipHash: /mit einem geheimen Schlüssel gebildeter Hash deiner IP-Adresse/i,
    hostingLogs: /Vercel[^.]*etwa eine Stunde/i,
    restoreHistory: /Neon[^.]*bis zu 7 Tage/i,
    keepsImported: /Wenn du Auto-Sync ausschaltest[^.]*nicht gelöscht/i,
    oldButton: 'Importierte löschen',
    cardPromise: /Kartendaten|Zahlungsdienstleister/i,
    noPayments: [/Zahlungsdaten – Rehearsly nimmt keine Zahlungen entgegen, siehe unten/,
      /Die App enthält keine In-App-Käufe, und Rehearsly nimmt keine Zahlungen entgegen\. Deshalb erhalten und speichern wir keine Zahlungsdaten\./],
    price: /kostenlos|gratis|umsonst/i,
    priceAllowed: [],
  },
};

// T-293: the admin's statistics are a purpose of their own, named in every language.
// T-295: the whole list of what they read (rehearsals created, the introduction,
// calendar sync used either way), overall and per account, and what they show
// (notifications and email codes reaching people).
// T-294: two records are collected only for them — the days in the app with its
// version, and the invitation counts — so the section names them instead of
// "nothing extra", and the lede no longer says "only what the app needs".
const STATISTICS = {
  en: { heading: 'Internal statistics',
    purpose: /also use some of the data listed above for statistics, both overall and for each account, on our own admin page/,
    shows: /how people come to Rehearsly[^.]*first steps[^.]*projects are doing[^.]*notifications and email codes reach people[^.]*how often people use the app and which versions of it are still in use/,
    onlyForThem: /Two of these records are collected only for the statistics: the days you use the app with its version, and the invitation counts \(no IP addresses, not linked to anyone\)/,
    onlyOperator: /Only the person who runs Rehearsly sees these statistics/, noThirdParty: /not shared with any third party, Meta included/,
    reads: [/finished or skipped the app’s introduction/, /including which ones you created and which you have marked as seen/,
      /whether you have used calendar sync/, /the notifications in your in-app inbox/, /the days you have used the app with its version/,
      /for each project, the counts of how often its invitation is opened and how many people join through it/],
    signInWhy: /still in use, and for the internal statistics/, updated: 'Last updated: December 1, 2026',
    lede: /keeps what it needs to run the app and schedule rehearsals, plus two records for its internal statistics, described below: the days you use the app, and counts of how often invitations are opened and how many people join through them\./,
    elseKept: /Everything else on this list is kept anyway, for the purposes given in the table above/,
    wasOnly: /keeps only what it needs|Nothing extra is collected|kept to run the app anyway/ },
  ru: { heading: 'Внутренняя статистика',
    purpose: /Часть перечисленных выше данных мы используем и для статистики в нашей собственной панели администратора/,
    shows: /как люди приходят в Rehearsly[^.]*первые шаги[^.]*как живут проекты[^.]*доходят ли до людей уведомления и письма с кодами[^.]*как часто пользуются приложением и какие его версии ещё в ходу/,
    onlyForThem: /Только для неё мы собираем две вещи: дни, когда вы пользуетесь приложением, с его версией, а также счётчики приглашений \(без IP-адресов и без связи с человеком\)/,
    onlyOperator: /Эту статистику видит только тот, кто отвечает за Rehearsly/, noThirdParty: /Третьим лицам, в том числе Meta, она не передаётся/,
    reads: [/Статистика строится как в целом, так и по каждому аккаунту/, /прошли или пропустили знакомство с приложением/,
      /какие из них создали вы и какие отметили как просмотренные/, /пользовались ли вы синхронизацией календаря/,
      /дни, когда вы пользовались приложением, и его версию/, /по каждому проекту — счётчики открытий его приглашения и присоединений по нему/],
    signInWhy: /ещё пользуются, и составлять внутреннюю статистику \(о ней ниже\)/, updated: 'Обновлено: 1 декабря 2026 г.',
    lede: /хранит то, что нужно для работы приложения и планирования репетиций, и несколько записей для внутренней статистики: дни, когда вы пользуетесь приложением, и счётчики открытий приглашений и присоединений по ним \(о них ниже\)/,
    elseKept: /Всё остальное из этого списка хранится и так — для целей, указанных в таблице выше/,
    wasOnly: /хранит только то|Дополнительных данных для неё мы не собираем|хранится и так — для работы приложения/ },
  es: { heading: 'Estadísticas internas',
    purpose: /también se usan para elaborar estadísticas en nuestro propio panel de administración, tanto en conjunto como para cada cuenta/,
    shows: /cómo llegan las personas a Rehearsly[^.]*primeros pasos[^.]*cómo marchan los proyectos[^.]*con qué frecuencia se usa la aplicación y qué versiones siguen en uso/,
    onlyForThem: /Solo para ellas se recopilan dos cosas: los días en que usas la aplicación, con su versión, y los recuentos de las invitaciones \(sin direcciones IP y sin vínculo con ninguna persona\)/,
    onlyOperator: /Solo la persona que gestiona Rehearsly ve estas estadísticas/, noThirdParty: /No se comparten con ningún tercero, tampoco con Meta/,
    reads: [/si has completado u omitido la introducción de la aplicación/, /cuáles has creado tú y cuáles has marcado como vistos/,
      /si has usado la sincronización de calendario/, /llegan a sus destinatarios/, /los días en que has usado la aplicación y su versión/,
      /de cada proyecto, cuántas veces se ha abierto su invitación y cuántas personas se han unido con ella/],
    signInWhy: /siguen en uso y elaborar las estadísticas internas/, updated: 'Última actualización: 1 de diciembre de 2026',
    lede: /guarda lo que necesita para funcionar y para planificar ensayos, además de unos pocos registros para sus estadísticas internas: los días en que usas la aplicación, cuántas veces se abren las invitaciones y cuántas personas se unen con ellas \(se describen más abajo\)/,
    elseKept: /Todo lo demás de esta lista se guarda de todos modos, para los fines indicados en la tabla de arriba/,
    wasOnly: /y nada más|no se recopila ningún dato adicional|para que la aplicación funcione\./ },
  de: { heading: 'Interne Statistik',
    purpose: /nutzen wir auch für Statistiken in unserem eigenen Admin-Bereich, sowohl insgesamt als auch für jedes einzelne Konto/,
    shows: /wie Menschen zu Rehearsly kommen[^.]*ersten Schritte[^.]*wie es den Projekten geht[^.]*ob Mitteilungen und E-Mail-Codes ankommen[^.]*wie oft die App genutzt wird und welche Versionen noch im Einsatz sind/,
    onlyForThem: /Nur dafür erheben wir zwei Dinge: an welchen Tagen du die App nutzt, samt App-Version, und die Zählungen der Einladungen \(ohne IP-Adressen und ohne Verbindung zu einer Person\)/,
    onlyOperator: /Diese Statistiken sieht nur die Person, die Rehearsly betreibt/, noThirdParty: /nicht an Dritte weitergegeben, auch nicht an Meta/,
    reads: [/ob du die Einführung in die App abgeschlossen oder übersprungen hast/, /welche davon du angelegt und welche du als gesehen markiert hast/,
      /ob du die Kalendersynchronisation genutzt hast/, /an welchen Tagen du die App genutzt hast und mit welcher Version/,
      /für jedes Projekt, wie oft seine Einladung geöffnet wurde und wie viele darüber beigetreten sind/],
    signInWhy: /noch genutzt werden, und die unten beschriebene interne Statistik erstellen/, updated: 'Zuletzt aktualisiert: 1. Dezember 2026',
    lede: /speichert, was für den Betrieb der App und die Probenplanung nötig ist, und dazu einige wenige Einträge für die interne Statistik: an welchen Tagen du die App nutzt, wie oft Einladungen geöffnet werden und wie viele darüber beitreten \(siehe unten\)/,
    elseKept: /Alles andere in dieser Liste wird ohnehin gespeichert, für die Zwecke in der Tabelle oben/,
    wasOnly: /und nicht mehr|keine zusätzlichen Daten erhoben|ohnehin für den Betrieb der App gespeichert/ },
};

// T-294: the two records in "What we collect" — what, why, when, how long; the
// days go with the account, the counts carry no IP and no person.
const USAGE_ROWS = {
  en: [['The days you use the app, with the app version on each of them. Kept for no longer than 13 months and deleted with your account',
    'To see how often Rehearsly is used and which versions of the app are still in use',
    'When the app, signed in to your account, contacts our server'],
  ['Daily counts of how often each project’s invitation is opened — in a browser and in the app — and how many people join through it. No IP addresses, and nothing that links a count to a person. Kept for no longer than 13 months and deleted with its project',
    'To see how invitations bring people into projects', 'When an invitation is opened or someone joins through it']],
  ru: [['Дни, когда вы пользовались приложением, и версия приложения в каждый из них. Хранятся не дольше 13 месяцев и удаляются вместе с аккаунтом',
    'Видеть, как часто пользуются Rehearsly и какие версии приложения ещё в ходу',
    'Когда приложение, в котором вы вошли в аккаунт, обращается к нашему серверу'],
  ['Счётчики по дням: сколько раз открыли приглашение в каждый проект — в браузере и в приложении — и сколько человек по нему присоединилось. Без IP-адресов и без связи с конкретным человеком. Хранятся не дольше 13 месяцев и удаляются вместе с проектом',
    'Видеть, как приглашения приводят людей в проекты', 'Когда приглашение открывают или по нему присоединяются']],
  es: [['Los días en que usas la aplicación, con la versión de la aplicación de cada uno. Se conservan como máximo 13 meses y se borran junto con tu cuenta',
    'Ver con qué frecuencia se usa Rehearsly y qué versiones de la aplicación siguen en uso',
    'Cuando la aplicación, con tu sesión iniciada, se comunica con nuestro servidor'],
  ['Recuentos diarios de cuántas veces se abre la invitación de cada proyecto —en el navegador y en la aplicación— y de cuántas personas se unen con ella. Sin direcciones IP y sin nada que vincule un recuento con una persona. Se conservan como máximo 13 meses y se borran junto con su proyecto',
    'Ver cómo las invitaciones atraen a personas a los proyectos', 'Cuando se abre una invitación o alguien se une con ella']],
  de: [['Die Tage, an denen du die App nutzt, jeweils mit der App-Version. Höchstens 13 Monate gespeichert und mit deinem Konto gelöscht',
    'Sehen, wie oft Rehearsly genutzt wird und welche App-Versionen noch im Einsatz sind',
    'Wenn die App, in der du angemeldet bist, unseren Server kontaktiert'],
  ['Tägliche Zählungen, wie oft die Einladung eines Projekts geöffnet wurde – im Browser und in der App – und wie viele darüber beigetreten sind. Ohne IP-Adressen und ohne etwas, das eine Zählung mit einer Person verbindet. Höchstens 13 Monate gespeichert und mit dem jeweiligen Projekt gelöscht',
    'Sehen, wie Einladungen Menschen in Projekte bringen', 'Wenn eine Einladung geöffnet wird oder jemand darüber beitritt']],
};

// T-294: "How long we keep it" — the days in the app with their version are
// among what goes with the account; the days and the invitation counts are kept
// at most 13 months, and the counts also go with their project.
const RETENTION = {
  en: [/project memberships, and the days you used the app with its version — is removed from our database/,
    /The days you use the app and the invitation counts are kept for no longer than 13 months, and the counts of an invitation are also deleted with its project/],
  ru: [/участие в проектах, дни, когда вы пользовались приложением, с его версией/,
    /Дни использования приложения и счётчики приглашений хранятся не дольше 13 месяцев, а счётчики удаляются и вместе со своим проектом/],
  es: [/pertenencia a proyectos, así como los días en que usaste la aplicación, con su versión/,
    /Los días de uso de la aplicación y los recuentos de las invitaciones se conservan como máximo 13 meses, y los recuentos de una invitación se borran también junto con su proyecto/],
  de: [/Projektmitgliedschaften, außerdem die Tage, an denen du die App genutzt hast, samt App-Version/,
    /Die Tage der App-Nutzung und die Zählungen der Einladungen speichern wir höchstens 13 Monate, und die Zählungen einer Einladung werden außerdem mit ihrem Projekt gelöscht/],
};

// T-409, worded by the native speakers in T-413: deleting the account on a phone
// takes out of the calendar the rehearsals Rehearsly added on that phone. The
// line is where an event was added: an iCloud or Google calendar is one calendar
// on every device, and another device's export takes the same event
// (findDuplicateEvent), so those added elsewhere only "may remain". What cannot be
// removed (no access, a failure) stays, and the account goes all the same; the
// policy names the button that clears the other devices and promises no message.
// The button is the calendar screen's own string, as IMPORT_BUTTON below.
const REMOVE_BUTTON = Object.fromEntries(LANGS.map(lang => [lang, calendarSync[lang].removeAll]));
const CALENDAR_ON_DELETION = {
  en: `When you delete your account in the app on your phone, Rehearsly also removes from your calendar the rehearsals it added on that phone. If any cannot be removed — for example, because the app no longer has access to your calendar — they stay there, and your account is deleted all the same. Rehearsals it added on your other devices may remain. To remove those as well, tap “${REMOVE_BUTTON.en}” in Profile → Calendar Sync on each of those devices before you delete your account. You can delete the rest yourself in the Calendar app.`,
  ru: `Когда вы удаляете аккаунт, Rehearsly сначала убирает из календаря репетиции, которые добавил на телефоне, где вы это делаете. Те, что убрать не получилось (например, если у приложения нет доступа к календарю), остаются в календаре, но аккаунт всё равно удаляется. Репетиции, которые Rehearsly добавил на других ваших устройствах, могут остаться. Чтобы убрать и их, до удаления аккаунта нажмите на каждом из этих устройств кнопку «${REMOVE_BUTTON.ru}» в разделе Профиль → Синхронизация. Всё, что осталось, можно удалить вручную в приложении «Календарь».`,
  es: `Cuando eliminas tu cuenta desde un teléfono, Rehearsly quita primero del calendario de ese teléfono los ensayos que había añadido desde él. Si alguno no se puede quitar —por ejemplo, porque la aplicación no tiene acceso al calendario—, permanece en el calendario y la cuenta se elimina igualmente. Los que Rehearsly haya añadido desde tus otros dispositivos pueden seguir en sus calendarios. Para quitarlos, antes de eliminar tu cuenta, abre Perfil → Sincronización en cada uno de esos dispositivos y toca «${REMOVE_BUTTON.es}». Los que queden, en ese teléfono o en otros dispositivos, puedes borrarlos tú en la aplicación Calendario.`,
  de: `Löschst du dein Konto in der App, entfernt sie zuvor die Proben, die sie auf diesem Gerät in den Kalender eingetragen hat. Lassen sich nicht alle entfernen – etwa weil die App keinen Zugriff auf den Kalender hat –, bleiben die übrigen im Kalender; dein Konto wird trotzdem gelöscht. Proben, die Rehearsly auf deinen anderen Geräten eingetragen hat, bleiben möglicherweise ebenfalls im Kalender. Um sie zu entfernen, tippe vor dem Löschen deines Kontos auf jedem dieser Geräte unter Profil → Kalender-Sync auf „${REMOVE_BUTTON.de}“. Was danach noch übrig ist, kannst du in der Kalender-App selbst löschen.`,
};
// What T-409 said first: other devices "will stay", with no condition on this one.
const CALENDAR_WAS = {
  en: /on your other devices they stay/,
  ru: /на других ваших устройствах они остаются/,
  es: /en tus otros dispositivos se quedan/,
  de: /auf deinen anderen Geräten bleiben sie/,
};

// T-413 (M6): the paragraphs beside it no longer read as the whole list of what
// outlasts the deletion.
const NEIGHBOURS = {
  en: { says: [/Two other records outlast your account for a short time\./], was: [] },
  ru: { says: [/Ещё в двух местах данные ненадолго переживают удаление\./,
    /Но push-уведомления, которые уже показаны на чужих телефонах, остаются: убрать их оттуда мы не можем\./],
  was: [/Остаются только/, /(^|\. )В двух местах/] },
  es: { says: [/Otros dos registros duran algo más\./,
    /En cambio, no podemos borrar una notificación push que ya llegó al teléfono de otra persona/],
  was: [/Lo único/, /(^|\. )Dos registros/] },
  de: { says: [/Zwei weitere Aufzeichnungen bleiben etwas länger bestehen\./], was: [/(^|\. )Zwei Aufzeichnungen/] },
};

// T-298: the native speakers' fixes, by meaning. The days row records only a day
// and a version, so it shows how *often* the app is used, not how; both new rows
// keep their records *at most* 13 months, as "How long we keep it" says, never a
// bare "13 months"; and the lede calls them the *internal* statistics, the name
// of the section, not "own statistics".
const NATIVE = {
  en: { often: 'To see how often Rehearsly is used', atMost: 'Kept for no longer than 13 months', months: /13 months/,
    lede: /records for its internal statistics/, ledeWas: /own statistics/ },
  ru: { often: 'Видеть, как часто пользуются Rehearsly', atMost: 'Хранятся не дольше 13 месяцев', months: /13 месяцев/,
    lede: /записей для внутренней статистики/, ledeWas: /собственной статистики/ },
  es: { often: 'Ver con qué frecuencia se usa Rehearsly', atMost: 'Se conservan como máximo 13 meses', months: /13 meses/,
    lede: /registros para sus estadísticas internas/, ledeWas: /propias estadísticas/ },
  de: { often: 'Sehen, wie oft Rehearsly genutzt wird', atMost: 'Höchstens 13 Monate gespeichert', months: /13 Monate/,
    lede: /Einträge für die interne Statistik/, ledeWas: /eigene Statistik/ },
};

// T-295: the rows for what the app keeps about calendar export and the
// introduction, each right after the row it belongs beside, and the export
// records named among what goes with the account. `after` is the start of the
// row before; text() leaves one space between cells.
const ROWS = {
  en: {
    exported: ['Which rehearsals Rehearsly has added to your phone’s calendar, with technical identifiers of that calendar and of each event',
      'So that the next sync updates those events instead of adding copies, and so that they can be removed later',
      'Only if you turn on calendar sync'],
    exportedAfter: 'Start and end times of your calendar events',
    introduction: ['Whether you have finished or skipped the app’s introduction', 'To show the introduction only once', 'When you finish or skip it'],
    introductionAfter: 'Time zone, language, first day of the week',
    keeping: /<h2>How long we keep it<\/h2>/,
    goesWithAccount: /the record of which rehearsals were added to\s+your phone’s calendar/,
  },
  ru: {
    exported: ['Какие репетиции Rehearsly добавил в календарь вашего телефона — с техническими идентификаторами этого календаря и каждого события',
      'Чтобы следующая синхронизация не добавила копии, а обновила эти события и чтобы их потом можно было удалить',
      'Только если включена синхронизация календаря'],
    exportedAfter: 'Время начала и окончания событий календаря',
    introduction: ['Отметка о том, что вы прошли или пропустили знакомство с приложением',
      'Показывать знакомство с приложением только один раз', 'Когда вы проходите или пропускаете его'],
    introductionAfter: 'Часовой пояс, язык, начало недели',
    keeping: /<h2>Сколько храним<\/h2>/,
    goesWithAccount: /записи о том, какие репетиции\s+добавлены в календарь вашего телефона/,
  },
  es: {
    exported: ['Los ensayos que Rehearsly ha añadido al calendario de tu teléfono, con identificadores técnicos de ese calendario y de cada evento',
      'Actualizar esos eventos en la siguiente sincronización, en lugar de duplicarlos, y poder eliminarlos más adelante',
      'Solo si activas la sincronización de calendario'],
    exportedAfter: 'Hora de inicio y fin de los eventos de tu calendario',
    introduction: ['Si has completado u omitido la introducción de la aplicación', 'Mostrar la introducción una sola vez',
      'Cuando la completas o la omites'],
    introductionAfter: 'Zona horaria, idioma, inicio de la semana',
    keeping: /<h2>Cuánto tiempo conservamos tus datos<\/h2>/,
    goesWithAccount: /registro de los ensayos añadidos al calendario de tu teléfono/,
  },
  de: {
    exported: ['Welche Proben Rehearsly in den Kalender auf deinem iPhone eingetragen hat, sowie technische Kennungen dieses Kalenders und jedes Termins',
      'Damit die nächste Synchronisation diese Termine aktualisiert, statt sie doppelt einzutragen, und damit sie sich später wieder entfernen lassen',
      'Nur wenn du die Kalendersynchronisation einschaltest'],
    exportedAfter: 'Beginn und Ende deiner Kalendertermine',
    introduction: ['Ob du die Einführung in die App abgeschlossen oder übersprungen hast', 'Die Einführung nur einmal anzeigen',
      'Wenn du sie abschließt oder überspringst'],
    introductionAfter: 'Zeitzone, Sprache, Wochenbeginn',
    keeping: /<h2>Wie lange wir sie speichern<\/h2>/,
    goesWithAccount: /der Vermerk, welche Proben in den Kalender auf deinem iPhone eingetragen wurden/,
  },
};

// T-436: from 1.0.3 the app has Meta's SDK (T-435, FBSDKCoreKit 18.0.3), so the
// policy no longer says there is no analytics or tracking SDK, that the data is
// not used for advertising, or that only our providers receive anything. It has
// a section on Meta with the same three lists in every language — what Meta
// receives, what it does not, where the SDK is not started — and Meta in the
// list of recipients, set apart from the providers that work for us only.
// `was` is what T-295 and T-269 had the policy say, in each language's words.
const META = {
  en: { heading: 'Meta and install measurement',
    was: [/no analytics or tracking SDKs/, /no third-party analytics SDK/, /we do not use it for\s+advertising/, /No advertising identifiers, no analytics/],
    lede: /We do not sell your data, and the app shows no ads\. Starting with version 1\.0\.3, the app includes Meta’s SDK[^.]*\. Meta also uses what it receives for its own purposes\./,
    notCollected: /No advertising identifier \(IDFA\): the app does not ask for permission to track you/,
    why: /To see whether those ads lead to installs/, noAds: /The app shows no ads, and we do not sell your data/,
    sent: [/installed/, /random identifier that the SDK creates/, /device model, iOS version[^.]*screen size and pixel density, and the number of processor cores/, /IP address/, /SDK’s own technical records/],
    notSent: [/name, email address or phone number/, /account identifier[^.]*Google or Apple/, /projects, rehearsals, availability or calendar/, /IDFA[^.]*does not ask for permission to track you/],
    closed: [/An EU country, Iceland, Liechtenstein, Norway, the United Kingdom or Switzerland[^.]*unless you are first given a choice, and Rehearsly does not offer one/, /Russia/, /unknown/i],
    storefront: /country or region of your App Store account, not where you are/,
    own: /also uses what it receives for its own purposes/, notProvider: /Unlike the other companies we rely on, Meta does not work only for us\./,
    link: /link what it receives to people who use Facebook, Instagram or other Meta products/,
    stop: [/The app has no switch for this/, /Deleting the app from your device stops it/, /Deleting your Rehearsly account does not/],
    att: [/The app does not ask for permission to track you/, /on iOS 17 and later/, /the SDK marks the app events it sends to Meta as sent without that permission/, /says only that Meta may restrict its use of such data/, /we have no way to check what Meta actually does with it/],
    attNot: [/Meta (does|will) not use/i, /Meta restricts/],
    adChoice: [/Ad Preferences in Meta’s Accounts Center/, /That choice does not stop the SDK from sending what is listed above/],
    right: /^Stop what the app sends to Meta — delete the app from your device/,
    kept: /What Meta has received through its SDK is not tied to your account, so deleting your account does not delete it; under Meta’s terms, Meta may keep it for up to two years\. Only deleting the app stops the SDK from sending more\./,
    ours: /The data we keep about you lives for as long as your account does/,
    apple: /Separately from Meta’s SDK, and in every country — including those where the SDK is not used — the app tells iOS once/,
    recipient: /unlike the others, it does not work only for us[^.]*prepares reports on our ads for us, and also uses that data for its own purposes/, exceptMeta: /We confirm that, with the exception of Meta, each of these providers that receives your data from us/,
    wasSaid: [/not a service provider like the others/, /Meta is not one of the service providers listed above/, /a person who uses Facebook or Instagram/, /other than Meta,/],
    signIn: /Meta receives none of it/, statistics: /not shared with any third party, Meta included/ },
  ru: { heading: 'Meta и учёт установок',
    was: [/нет SDK ни для аналитики, ни для отслеживания/, /сторонние SDK аналитики/, /не используем их для рекламы/, /SDK для аналитики и отслеживания — их в приложении нет/],
    lede: /Мы не продаём ваши данные, и в приложении нет рекламы\. Начиная с версии 1\.0\.3 в приложении есть SDK компании Meta[^.]*\. Meta использует полученное и в собственных целях\./,
    notCollected: /Рекламный идентификатор устройства \(IDFA\) — разрешения на отслеживание приложение не запрашивает/,
    why: /Чтобы понимать, приводит ли эта реклама к установкам/, noAds: /В самом приложении рекламы нет, и ваши данные мы не продаём/,
    sent: [/установлено/, /Случайный идентификатор, который SDK создаёт/, /модель устройства, версия iOS[^.]*размер экрана, плотность пикселей и число ядер процессора/, /IP-адрес/, /Служебные записи самого SDK/],
    notSent: [/Имя, адрес почты, номер телефона/, /Идентификатор аккаунта[^.]*Google или Apple/, /Проекты, репетиции, занятость, календарь/, /IDFA[^.]*разрешения на отслеживание приложение не запрашивает/],
    closed: [/Европейского союза, Исландия, Лихтенштейн, Норвегия, Великобритания и Швейцария[^.]*только если вам сначала предложили выбор, а Rehearsly такого выбора не предлагает/, /Россия/, /неизвестна/i],
    storefront: /страна или регион вашей учётной записи App Store, а не то, где вы находитесь/,
    own: /использует полученное и в собственных целях/, notProvider: /В отличие от остальных сервисов из списка выше, Meta работает не только на нас\./,
    link: /связывать полученное с людьми, которые пользуются Facebook, Instagram или другими продуктами Meta/,
    stop: [/Переключателя для этого в приложении нет/, /Передача прекращается, если удалить приложение с устройства/, /Удаление аккаунта Rehearsly её не прекращает/],
    att: [/Приложение не запрашивает у вас разрешения на отслеживание/, /в iOS 17 и более поздних версиях/, /SDK, отправляя Meta события приложения, сообщает, что отслеживание не разрешено/, /сказано лишь, что компания может ограничить их использование/, /проверить, что Meta с ними делает, мы не можем/],
    attNot: [/Meta (их )?не использует/i, /Meta ограничивает/],
    adChoice: [/в Центре аккаунтов Meta, в разделе рекламных предпочтений/, /Этот выбор не останавливает SDK: то, что перечислено выше, он отправляет по-прежнему/],
    right: /^Прекратить передачу сведений в Meta — удалите приложение с устройства/,
    kept: /То, что Meta получила через свой SDK, с вашим аккаунтом не связано: вместе с аккаунтом оно не удаляется, а по условиям Meta может храниться до двух лет\. Передачу прекращает только удаление приложения\./,
    ours: /Данные, которые храним мы, живут ровно столько, сколько существует аккаунт/,
    apple: /Независимо от SDK Meta и в любой стране, в том числе там, где SDK не используется, приложение один раз сообщает iOS/,
    recipient: /в отличие от остальных, работает не только на нас[^.]*готовит для нас отчёты о рекламе Rehearsly и использует полученное ещё и в собственных целях/, exceptMeta: /Мы подтверждаем: за исключением Meta, каждый из этих сервисов, который получает от нас ваши данные/,
    wasSaid: [/не наш подрядчик/, /Meta не относится к сервисам из списка выше/, /с человеком, который пользуется Facebook или Instagram/, /— все, кроме Meta, —/, /нет сведений ни о вас/],
    signIn: /Meta из них не получает ничего/, statistics: /Третьим лицам, в том числе Meta, она не передаётся/ },
  es: { heading: 'Meta y la medición de instalaciones',
    was: [/ningún SDK\s+de análisis ni de rastreo/, /ningún SDK de análisis de\s+terceros/, /no los usamos con fines publicitarios/, /SDK de análisis o de rastreo/],
    lede: /No vendemos tus datos y la aplicación no muestra anuncios\. Desde la versión 1\.0\.3, la aplicación incluye el SDK de Meta[^.]*\. Meta también usa lo que recibe para sus propios fines\./,
    notCollected: /El identificador de publicidad del dispositivo \(IDFA\): la aplicación no pide permiso para rastrearte/,
    why: /Para saber si esos anuncios consiguen instalaciones/, noAds: /La aplicación no muestra anuncios y no vendemos tus datos/,
    sent: [/instalado/, /identificador aleatorio que el SDK crea/, /modelo del dispositivo, versión de iOS[^.]*tamaño y densidad de píxeles de la pantalla y número de núcleos del procesador/, /dirección IP/, /Registros técnicos del propio SDK/],
    notSent: [/nombre, tu dirección de correo ni tu número de teléfono/, /identificador de tu cuenta[^.]*Google o Apple/, /proyectos, ensayos, disponibilidad ni calendario/, /IDFA[^.]*no pide permiso para rastrearte/],
    closed: [/Unión Europea, Islandia, Liechtenstein, Noruega, el Reino Unido y Suiza[^.]*si antes se te da a elegir, y Rehearsly no ofrece esa opción/, /Rusia/, /desconocido/i],
    storefront: /el país o la región de tu cuenta de Apple, no el lugar donde te encuentras/,
    own: /además usa lo que recibe para sus propios fines/, notProvider: /A diferencia de nuestros demás proveedores, Meta no trabaja solo para nosotros\./,
    link: /asociar lo que recibe con personas que usan Facebook, Instagram u otros productos de Meta/,
    stop: [/La aplicación no tiene ningún interruptor para esto/, /Si eliminas la aplicación de tu dispositivo, el envío se detiene/, /Eliminar tu cuenta de Rehearsly no lo detiene/],
    att: [/La aplicación no pide permiso para rastrearte/, /en iOS 17 o posterior/, /el SDK comunica a Meta, junto con los eventos de la aplicación que envía, que no se ha permitido el rastreo/, /solo dice que Meta puede restringir el uso que hace de ellos/, /nosotros no podemos comprobar qué hace con ellos/],
    attNot: [/Meta no (los )?usa/i, /Meta restringe/],
    adChoice: [/en las preferencias de anuncios del Centro de cuentas de Meta/, /Esa elección no impide que el SDK envíe lo que se indica en «Qué recibe Meta»/],
    right: /^Detener el envío a Meta — elimina la aplicación de tu dispositivo/,
    kept: /Lo que Meta ha recibido a través de su SDK no está vinculado a tu cuenta: eliminarla no lo borra y, según sus condiciones, Meta puede conservarlo hasta dos años\. Solo si eliminas la aplicación se detiene el envío de datos a Meta\./,
    ours: /Los datos que guardamos sobre ti se conservan mientras exista tu cuenta/,
    apple: /Al margen del SDK de Meta, y en todos los países, incluidos aquellos en los que el SDK no se usa, la aplicación indica a iOS una sola vez/,
    recipient: /a diferencia de los demás, no trabaja solo para nosotros[^.]*elabora para nosotros los informes sobre nuestros anuncios y, además, usa lo que recibe para sus propios fines/, exceptMeta: /Confirmamos que, con la excepción de Meta, cada uno de estos proveedores que recibe tus datos de nosotros/,
    wasSaid: [/no es un proveedor como los demás/, /Meta no es uno de los proveedores de la lista anterior/, /una persona que use Facebook o Instagram/, /salvo Meta,/, /cuenta del App Store/],
    signIn: /Meta no recibe ninguno de estos datos/, statistics: /No se comparten con ningún tercero, tampoco con Meta/ },
  de: { heading: 'Meta und die Messung von Installationen',
    was: [/weder Analyse- noch Tracking-SDKs/, /kein Analyse-SDK eines\s+Drittanbieters/, /nutzen sie\s+nicht für Werbung/, /Werbe-IDs, Analyse- oder Tracking-SDKs/],
    lede: /Wir verkaufen deine Daten nicht, und die App zeigt keine Werbung\. Ab Version 1\.0\.3 enthält die App das SDK von Meta[^.]*\. Meta nutzt diese Angaben auch für eigene Zwecke\./,
    notCollected: /Werbe-ID des Geräts \(IDFA\) – die App fragt nicht nach der Erlaubnis zum Tracking/,
    why: /Um zu sehen, ob sie zu Installationen führen/, noAds: /Die App selbst zeigt keine Werbung, und wir verkaufen deine Daten nicht/,
    sent: [/installiert/, /zufällige Kennung, die das SDK/, /Gerätemodell, iOS-Version[^.]*Bildschirmgröße, Pixeldichte und Anzahl der Prozessorkerne/, /IP-Adresse/, /Technische Meldungen des SDK über sich selbst/],
    notSent: [/Namen, deine E-Mail-Adresse oder deine Telefonnummer/, /Kennung deines Rehearsly-Kontos[^.]*Google oder Apple/, /Projekte, Proben, Verfügbarkeit, Kalender oder sonst etwas/, /IDFA[^.]*fragt nicht nach der Erlaubnis zum Tracking/],
    closed: [/Europäischen Union, Island, Liechtenstein, Norwegen, das Vereinigte Königreich und die Schweiz[^.]*wenn du vorher eine Wahl bekommst, und Rehearsly bietet keine an/, /Russland/, /unbekannt/i],
    storefront: /das Land oder die Region deines Apple Accounts – danach richtet sich auch, welchen App Store du nutzt –, nicht dein Aufenthaltsort/,
    own: /Meta nutzt das Erhaltene auch für eigene Zwecke/, notProvider: /Anders als unsere übrigen Dienstleister arbeitet Meta nicht nur für uns\./,
    link: /das Erhaltene Personen zuordnen, die Facebook, Instagram oder andere Meta-Produkte nutzen/,
    stop: [/Die App hat dafür keinen Schalter/, /Wenn du die App von deinem Gerät löschst, endet die Übermittlung/, /Das Löschen deines Rehearsly-Kontos beendet sie nicht/],
    att: [/Die App fragt nicht nach der Erlaubnis zum Tracking/, /Ab iOS 17/, /meldet das SDK Meta deshalb mit den App-Ereignissen, die es sendet, dass Tracking nicht erlaubt ist/, /sagt Metas Dokumentation nur, dass Meta ihre Nutzung möglicherweise einschränkt/, /was Meta tatsächlich damit tut, können wir nicht überprüfen/],
    attNot: [/Meta nutzt (sie|diese Daten) nicht/i, /Meta schränkt/],
    adChoice: [/in Metas Kontenübersicht unter „Werbepräferenzen“/, /Diese Einstellung ändert nichts daran, dass das SDK sendet, was oben unter „Was Meta erhält“ steht/],
    right: /^Übermittlung an Meta beenden – lösche die App von deinem Gerät/,
    kept: /Was Meta über sein SDK erhalten hat, ist nicht mit deinem Konto verknüpft: Es bleibt bei Meta, auch wenn du dein Konto löschst, und nach seinen Bedingungen darf Meta es bis zu zwei Jahre aufbewahren\. Die Übermittlung endet nur, wenn du die App löschst\./,
    ours: /Was wir selbst von dir speichern, behalten wir, solange dein Konto besteht/,
    apple: /Unabhängig vom SDK von Meta teilt die App iOS einmal mit, dass sie installiert und geöffnet wurde \(Apples SKAdNetwork\) – in jedem Land, auch dort, wo das SDK nicht genutzt wird/,
    recipient: /anders als die übrigen nicht nur für uns tätig[^.]*erstellt für uns die Berichte über unsere Anzeigen und nutzt das Erhaltene auch für eigene Zwecke/, exceptMeta: /Für jeden dieser Dienste außer Meta bestätigen wir: Erhält er deine Daten von uns, schützt er sie mindestens so gut/,
    wasSaid: [/kein Dienstleister wie die anderen/, /Meta gehört nicht zu den Diensten in der Liste oben/, /einer Person zuordnen, die Facebook oder Instagram nutzt/, /Jeder dieser Dienste außer Meta, der/, /App-Store-Account/],
    signIn: /Meta erhält nichts davon/, statistics: /nicht an Dritte weitergegeben, auch nicht an Meta/ },
};
const META_TERMS = 'https://www.facebook.com/legal/terms/businesstools';
const META_POLICY = 'https://www.facebook.com/privacy/policy/';

// The items of one of the section's lists, by its id, as text.
function items(lang, id) {
  const list = new RegExp(`<ul id="${id}-${lang}">([\\s\\S]*?)</ul>`).exec(markup('privacy', lang));
  expect(list).not.toBeNull();
  return [...list[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, item]) => item.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

// The storefronts where the app does not start the SDK: the one list (T-435).
// The policy names them by group, so a change of the list has to come here too.
const CLOSED_STOREFRONTS = {
  eu: ['AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'CZE', 'DNK', 'EST', 'FIN', 'FRA', 'DEU', 'GRC', 'HUN', 'IRL',
    'ITA', 'LVA', 'LTU', 'LUX', 'MLT', 'NLD', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE'],
  named: ['ISL', 'LIE', 'NOR', 'GBR', 'CHE', 'RUS'],
};

test('the storefronts the policy names are the ones where the app does not start Meta’s SDK', () => {
  const source = fs.readFileSync(path.resolve(TRANSLATIONS, '../../shared/services/metaSdk.ts'), 'utf8');
  const list = /META_SDK_CLOSED_STOREFRONTS[^=]*= new Set\(\[([\s\S]*?)\]\)/.exec(source);
  expect(list).not.toBeNull();
  const codes = [...list[1].replace(/\/\/.*$/gm, '').matchAll(/'([A-Z]{3})'/g)].map(([, code]) => code);
  expect(codes.sort()).toEqual([...CLOSED_STOREFRONTS.eu, ...CLOSED_STOREFRONTS.named].sort());
  // An unknown storefront is a refusal too: the third item of the policy's list.
  expect(source).toMatch(/return \{ start: false, why: 'storefront unknown' \}/);
});

describe.each(LANGS)('privacy policy, %s', lang => {
  const copy = COPY[lang];

  test('names the internal statistics as a purpose: what they use, who sees them, nothing to third parties', () => {
    const statistics = STATISTICS[lang];
    const page = text('privacy', lang);
    expect(markup('privacy', lang)).toContain(`<h3>${statistics.heading}</h3>`);
    for (const key of ['purpose', 'shows', 'onlyForThem', 'elseKept', 'onlyOperator', 'noThirdParty', 'signInWhy', 'lede']) {
      expect(page).toMatch(statistics[key]);
    }
    for (const claim of statistics.reads) expect(page).toMatch(claim);
    expect(page).toContain(statistics.updated);
    // No longer true once the app's days are recorded for statistics (T-294).
    expect(page).not.toMatch(statistics.wasOnly);
  });

  test('lists the days in the app and the invitation counts in what we collect, with how long they are kept', () => {
    const html = markup('privacy', lang).replace(/\s+/g, ' ');
    for (const row of USAGE_ROWS[lang]) {
      expect(html).toContain(`<tr> ${row.map(cell => `<td>${cell}</td>`).join(' ')} </tr>`);
    }
  });

  test('says how often the app is used, at most 13 months in both rows, and "internal statistics" in the lede', () => {
    const native = NATIVE[lang];
    const html = markup('privacy', lang).replace(/\s+/g, ' ');
    const cells = [...html.matchAll(/<td>([^<]*)<\/td>/g)].map(match => match[1]);
    // The days row says why: how often.
    expect(cells.filter(cell => cell.startsWith(native.often))).toHaveLength(1);
    // Every table cell with a 13-month term is one of the two rows, and says "at most".
    const terms = cells.filter(cell => native.months.test(cell));
    expect(terms).toHaveLength(2);
    for (const cell of terms) expect(cell).toContain(native.atMost);
    // The lede names the section's own term.
    const lede = /<p class="lede">([\s\S]*?)<\/p>/.exec(html)[1];
    expect(lede).toMatch(native.lede);
    expect(lede).not.toMatch(native.ledeWas);
  });

  test('says how long the days in the app and the invitation counts are kept, and what deletes them', () => {
    const page = text('privacy', lang);
    for (const claim of RETENTION[lang]) expect(page).toMatch(claim);
  });

  test('says the deletion removes what this phone added, that a failure keeps the account’s deletion, and what other devices added may remain', () => {
    const keeping = part(lang, ROWS[lang].keeping);
    expect(keeping).toContain(CALENDAR_ON_DELETION[lang]);
    expect(keeping).not.toMatch(CALENDAR_WAS[lang]);
  });

  test('names the calendar screen’s own button for the other devices', () => {
    expect(typeof REMOVE_BUTTON[lang]).toBe('string');
    expect(REMOVE_BUTTON[lang].length).toBeGreaterThan(0);
    expect(part(lang, ROWS[lang].keeping)).toContain(REMOVE_BUTTON[lang]);
  });

  test('the paragraphs beside it do not read as the whole list of what stays', () => {
    const keeping = part(lang, ROWS[lang].keeping);
    for (const claim of NEIGHBOURS[lang].says) expect(keeping).toMatch(claim);
    for (const was of NEIGHBOURS[lang].was) expect(keeping).not.toMatch(was);
  });

  test('carries no mark left for the native speakers’ reading of T-409', () => {
    expect(markup('privacy', lang)).not.toMatch(/T-409: new/);
  });

  test('has a row for the calendar export records and one for the introduction, each beside its neighbour', () => {
    const rows = ROWS[lang];
    const html = markup('privacy', lang).replace(/\s+/g, ' ');
    for (const [row, after] of [[rows.exported, rows.exportedAfter], [rows.introduction, rows.introductionAfter]]) {
      // The three cells, in order, in one row.
      const at = html.indexOf(`<tr> ${row.map(cell => `<td>${cell}</td>`).join(' ')} </tr>`);
      expect(at).toBeGreaterThan(0);
      // The row before is the one named: exactly one row starts between them.
      const before = html.lastIndexOf(`<td>${after}`, at);
      expect(before).toBeGreaterThan(0);
      expect(html.slice(before, at + 4).match(/<tr>/g)).toHaveLength(1);
    }
  });

  test('names the calendar export records among what goes with the account', () => {
    expect(part(lang, ROWS[lang].keeping)).toMatch(ROWS[lang].goesWithAccount);
  });

  test('no longer says there is no analytics or tracking SDK, or that the data is not used for advertising', () => {
    const page = text('privacy', lang);
    for (const was of META[lang].was) expect(page).not.toMatch(was);
    expect(page).toMatch(META[lang].lede);
    expect(page).toMatch(META[lang].notCollected);
    expect(page).toMatch(META[lang].statistics);
  });

  test('has a section on Meta: why, what Meta receives, what it does not, where the SDK is not started', () => {
    const meta = META[lang];
    expect(markup('privacy', lang)).toContain(`<h2 id="meta-${lang}">${meta.heading}</h2>`);
    const section = part(lang, new RegExp(`<h2 id="meta-${lang}">`));
    for (const claim of [meta.why, meta.noAds, meta.storefront, meta.own, meta.notProvider, meta.link, meta.apple, ...meta.stop]) expect(section).toMatch(claim);
    expect(section).toContain('Meta Platforms, Inc.');
    expect(section).toContain('1.0.3');
    for (const [id, claims] of [['meta-sent', meta.sent], ['meta-not-sent', meta.notSent], ['meta-closed', meta.closed]]) {
      const list = items(lang, id);
      // One claim per item, in order: the same set of items in every language.
      expect(list).toHaveLength(claims.length);
      claims.forEach((claim, index) => expect(list[index]).toMatch(claim));
    }
    const html = markup('privacy', lang);
    expect(html).toContain(`href="${META_TERMS}"`);
    expect(html).toContain(`href="${META_POLICY}"`);
  });

  test('promises no way to stop the SDK that the app does not have', () => {
    const section = part(lang, new RegExp(`<h2 id="meta-${lang}">`));
    // No switch, no setting, no opt-out screen in the app.
    expect(section).not.toMatch(/Profile →|Профиль →|Perfil →|Profil →/);
    // Nor the browser opt-outs Meta's terms name for websites: they never reach
    // the SDK (E7 of audit/evidence/T-436/natives-round2.md). What the page names
    // instead is Meta's own ad setting, and that it does not stop the sending.
    expect(markup('privacy', lang)).not.toMatch(/aboutads|youronlinechoices/);
    for (const claim of META[lang].adChoice) expect(section).toMatch(claim);
  });

  // The owner's decision of 01.12.2026: 1.0.3 has no App Tracking Transparency
  // prompt. The policy says what that means and no more than Meta's page does
  // ("we may restrict our use of that event"): the SDK reports, with the app
  // events, that tracking was not allowed (iOS 17 and later), Meta may restrict
  // its use, and we cannot check. It does not promise that Meta does not use it.
  test('says the app does not ask for the tracking permission, and of Meta only that it may restrict its use', () => {
    const section = part(lang, new RegExp(`<h2 id="meta-${lang}">`));
    for (const claim of META[lang].att) expect(section).toMatch(claim);
    for (const promise of META[lang].attNot) expect(section).not.toMatch(promise);
  });

  test('says that what Meta received does not go with the account, and names deleting the app among the rights', () => {
    const page = text('privacy', lang);
    expect(page).toMatch(META[lang].ours);
    expect(page).toMatch(META[lang].kept);
    const rights = [...markup('privacy', lang).matchAll(/<li>([\s\S]*?)<\/li>/g)]
      .map(([, item]) => item.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
      .filter(item => META[lang].right.test(item));
    expect(rights).toHaveLength(1);
    expect(rights[0]).toContain(META[lang].heading);
  });

  test('no longer words Meta’s place as the native editors found wrong', () => {
    const page = text('privacy', lang);
    for (const was of META[lang].wasSaid) expect(page).not.toMatch(was);
  });

  test('names Meta among the recipients, apart from the providers that work for us only', () => {
    const recipients = items(lang, 'processors');
    const meta = recipients.filter(item => /^Meta\b/.test(item));
    expect(meta).toHaveLength(1);
    expect(meta[0]).toContain('Meta Platforms, Inc.');
    expect(meta[0]).toMatch(META[lang].recipient);
    expect(recipients.at(-1)).toBe(meta[0]);
    expect(text('privacy', lang)).toMatch(META[lang].exceptMeta);
  });

  test('says that Meta receives nothing of the Google and Apple sign-in data', () => {
    expect(part(lang, SIGN_IN[lang].heading)).toMatch(META[lang].signIn);
  });

  test('confirms that the providers protect the data as this policy does', () => {
    expect(text('privacy', lang)).toMatch(copy.processors);
  });

  test('names sign-in times, the notification inbox and the seen marks', () => {
    const page = text('privacy', lang);
    expect(page).toMatch(copy.signIns);
    expect(page).toMatch(copy.inbox);
    expect(page).toMatch(copy.seen);
  });

  test('says what happens to the IP address and how long the history lasts', () => {
    const page = text('privacy', lang);
    expect(page).toMatch(copy.ipHash);
    expect(page).toMatch(copy.hostingLogs);
    expect(page).toMatch(copy.restoreHistory);
  });

  test('names no button the app does not have', () => {
    const labels = Object.values(calendarSync[lang]);
    expect(labels.length).toBeGreaterThan(0);
    if (!labels.includes(copy.oldButton)) expect(text('privacy', lang)).not.toContain(copy.oldButton);
  });

  test('sends people to the calendar screen by its name in the app', () => {
    expect(text('privacy', lang)).toContain(`${profile[lang].title} → ${calendarSync[lang].title}`);
  });

  test('says that switching Auto Sync off keeps what was imported', () => {
    // Spanish writes the feature in lower case inside a sentence (its editor).
    expect(text('privacy', lang).toLowerCase()).toContain(calendarSync[lang].autoSync.toLowerCase());
    expect(text('privacy', lang)).toMatch(copy.keepsImported);
  });

  // The owner (25.11, T-413): no "free" in public texts. The policy speaks of
  // data — no purchases or payments, so no payment details — not of a price.
  test('promises no card payment: no purchases or payments, so no payment details, and no word of price', () => {
    const page = text('privacy', lang);
    expect(page).not.toMatch(copy.cardPromise);
    for (const claim of copy.noPayments) expect(page).toMatch(claim);
    expect(copy.priceAllowed.reduce((rest, phrase) => rest.split(phrase).join(' '), page)).not.toMatch(copy.price);
  });
});

// Google's verification asks how the app gets, uses, keeps and shares the data
// of a Google user. Each line stands for what the code does: oauthVerification.js
// takes these fields, accountLinking.js keeps them, no Google API is called.
const SIGN_IN = {
  en: {
    heading: /<h2>Google and Apple sign-in data<\/h2>/,
    says: [/first and last name/i, /email address/i, /verified/i, /account identifier/i, /profile photo/i,
      /Gmail/, /Google Calendar/, /Google Contacts/, /Neon/, /do not sell/i, /advertising/i, /train/i,
      /Delete Account/, /Google Account settings/, /privaterelay\.appleid\.com/, /Hide My Email/,
      /include your account in the internal statistics described above/],
  },
  ru: {
    heading: /<h2>Данные Google и Apple при входе<\/h2>/,
    // Not «передача Rehearsly информации»: Rehearsly does not decline, and it
    // read as a dative, the transfer *to* Rehearsly (the ru editor).
    limitedUse: /Rehearsly использует и передаёт информацию[^.]*Limited Use/,
    says: [/имя и фамилия/i, /адрес почты/i, /подтвержд/i, /идентификатор/i, /фото профиля/i,
      /Gmail/, /Google Календар/, /Google Контакт/, /Neon/, /не продаём/i, /реклам/i, /обучени/i,
      /Удалить аккаунт/, /настройках аккаунта Google/, /privaterelay\.appleid\.com/, /Скрыть e-mail/,
      /учитывать ваш аккаунт во внутренней статистике \(о ней выше\)/],
  },
  es: {
    heading: /<h2>Datos de Google y Apple al iniciar sesión<\/h2>/,
    limitedUse: /cumplen[^.]*Limited Use/,
    says: [/nombre y apellido/i, /dirección de correo/i, /verificad/i, /identificador/i, /foto de perfil/i,
      /Gmail/, /Google Calendar/, /Contactos de Google/, /Neon/, /no los vendemos/i, /publicidad/i, /entrenar/i,
      /Eliminar cuenta/, /configuración de tu cuenta de Google/, /privaterelay\.appleid\.com/, /Ocultar mi correo/,
      /e incluir tu cuenta en las estadísticas internas/],
  },
  de: {
    heading: /<h2>Google- und Apple-Daten bei der Anmeldung<\/h2>/,
    limitedUse: /entspricht[^.]*Limited Use/,
    says: [/Vor- und Nachname/i, /E-Mail-Adresse/i, /bestätig/i, /Kennung/i, /Profilfoto/i,
      /Gmail/, /Google Kalender/, /Google Kontakte/, /Neon/, /verkaufen/i, /Werbung/i, /Training/i,
      /Konto löschen/, /Einstellungen deines Google-Kontos/, /privaterelay\.appleid\.com/, /E-Mail-Adresse verbergen/,
      /deinen Namen zu zeigen und dein Konto in die oben beschriebene interne Statistik einzubeziehen/],
  },
};
const LIMITED_USE = "Rehearsly's use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements.";
const USER_DATA_POLICY = 'https://developers.google.com/terms/api-services-user-data-policy';

describe.each(LANGS)('Google and Apple sign-in data, %s', lang => {
  const copy = SIGN_IN[lang];

  test('has its own section, saying what is received, why, where it goes and how it is removed', () => {
    const body = part(lang, copy.heading);
    for (const claim of copy.says) expect(body).toMatch(claim);
  });

  test('carries the Limited Use statement word for word, with the link to the policy', () => {
    const body = part(lang, copy.heading);
    expect(body).toContain(LIMITED_USE);
    if (copy.limitedUse) expect(body).toMatch(copy.limitedUse);
    expect(markup('privacy', lang)).toContain(`href="${USER_DATA_POLICY}"`);
  });
});

// T-269 review. A person's name goes into the notifications of those who run a
// project (member joined, new administrator, rehearsal seen), delivered through
// Expo and APNs. The owner's decision (19.11): deleting the account deletes those
// notifications too (T-278, released with this policy); only a push already shown
// on someone else's phone is out of reach. Apple's token comes at every sign-in;
// only the name comes once.
const AFTER_DELETION = {
  en: {
    keeping: /<h2>How long we keep it<\/h2>/,
    deletes: /Deleting your account also removes the notifications with your name/,
    pushStays: /push notification already shown on someone else’s phone stays on that phone/,
    exception: [/One thing stays with other people/, /except your name in notifications/,
      /deleting your account does not remove it/],
    delivery: /Expo Push Service[^.]*APNs[^.]*show your name/,
    promise: 'Delete everything',
    tokenExtras: /do not use or keep them/,
    appleEvery: /Each time you sign in, Apple gives us your account identifier/,
    appleOnce: /Your name comes only once, on your first sign-in, and only if you allow it/,
    appleOld: /your name if you allow it, on your first sign-in only/,
  },
  ru: {
    keeping: /<h2>Сколько храним<\/h2>/,
    deletes: /Удаляются и уведомления с вашим именем, которые получили другие люди/,
    pushStays: /Но push-уведомления, которые уже показаны на чужих телефонах, остаются/,
    exception: [/Одно остаётся у других людей/, /кроме вашего имени/, /удаление вашего аккаунта его не затрагивает/],
    delivery: /Expo Push Service[^.]*APNs[^.]*вашим именем/,
    promise: 'Удалить всё',
    tokenExtras: /мы их не используем и не храним/,
    appleEvery: /При каждом входе Apple передаёт нам идентификатор аккаунта/,
    appleOnce: /Имя приходит один раз, при первом входе, и только если вы им поделились/,
    appleOld: /имя, если вы его разрешили, — только при первом входе/,
  },
  es: {
    keeping: /<h2>Cuánto tiempo conservamos tus datos<\/h2>/,
    deletes: /Al eliminar tu cuenta, también borramos esas notificaciones de su bandeja de entrada/,
    pushStays: /notificación push que ya llegó al teléfono de otra persona: permanece en ese teléfono/,
    exception: [/Una cosa permanece en manos de otras personas/, /salvo tu nombre/, /eliminar tu cuenta no la borra/],
    delivery: /Expo Push Service[^.]*APNs[^.]*tu nombre/,
    promise: 'Eliminarlo todo',
    tokenExtras: /no los usamos ni los guardamos/,
    appleEvery: /Cada vez que inicias sesión, Apple nos da el identificador de tu cuenta/,
    appleOnce: /Tu nombre solo llega la primera vez que inicias sesión, y únicamente si lo permites/,
    appleOld: /tu nombre si lo permites, solo la primera vez/,
  },
  de: {
    keeping: /<h2>Wie lange wir sie speichern<\/h2>/,
    deletes: /Löschst du dein Konto, entfernen wir diese Mitteilungen auch aus deren Posteingang/,
    pushStays: /Push-Mitteilungen, die auf deren Geräten schon angezeigt wurden, bleiben allerdings dort/,
    exception: [/Eines bleibt bei anderen Personen/, /außer deinem Namen/, /das Löschen deines Kontos entfernt sie nicht/],
    delivery: /Expo Push Service[^.]*APNs[^.]*deinem Namen/,
    promise: 'Alles löschen',
    tokenExtras: /beides nutzen und speichern wir nicht/,
    appleEvery: /Bei jeder Anmeldung gibt uns Apple deine Kontokennung/,
    appleOnce: /Deinen Namen erhalten wir nur einmal, bei der ersten Anmeldung, und nur, wenn du es erlaubst/,
    appleOld: /deinen Namen, wenn du es erlaubst, nur bei der ersten Anmeldung/,
  },
};

describe.each(LANGS)('what the policy promises about names and Apple, %s', lang => {
  const copy = AFTER_DELETION[lang];
  const signIn = () => part(lang, SIGN_IN[lang].heading);

  test('deleting the account deletes the notifications that carry the name; a shown push stays', () => {
    const body = part(lang, copy.keeping);
    expect(body).toMatch(copy.deletes);
    expect(body).toMatch(copy.pushStays);
  });

  test('keeps no exception for the name, and promises nothing wider than deletion does', () => {
    const page = text('privacy', lang);
    for (const exception of copy.exception) expect(page).not.toMatch(exception);
    expect(page).not.toContain(copy.promise);
  });

  test('names the delivery services that carry the name', () => {
    expect(signIn()).toMatch(copy.delivery);
  });

  test('does not claim the sign-in token’s photo and language are never read', () => {
    expect(signIn()).toMatch(copy.tokenExtras);
  });

  test('separates what Apple sends at every sign-in from the name it sends once', () => {
    const body = signIn();
    expect(body).toMatch(copy.appleEvery);
    expect(body).toMatch(copy.appleOnce);
    expect(body).not.toMatch(copy.appleOld);
  });
});

// The screens the policy sends people to, by the names the app gives them: the
// German policy sent them to «Profil → Benachrichtigungen», a row the profile
// does not have (it is «Mitteilungen»).
describe.each(LANGS)('the screens are named as the app names them, %s', lang => {
  test('profile rows and the calendar screen', () => {
    const page = text('privacy', lang);
    const { title, notifications, deleteAccount, editProfile } = profile[lang];
    for (const row of [calendarSync[lang].title, notifications, deleteAccount, editProfile]) {
      expect(page).toContain(`${title} → ${row}`);
    }
  });
});

// T-270's button, by the name the screen gives it in each language: the
// policy and the button are one string, so neither changes alone.
const IMPORT_BUTTON = Object.fromEntries(LANGS.map(lang => [lang, calendarSync[lang].clearImported]));

test.each(LANGS)('the calendar screen has the button the policy names, %s', lang => {
  expect(typeof IMPORT_BUTTON[lang]).toBe('string');
  expect(IMPORT_BUTTON[lang].length).toBeGreaterThan(0);
});
const IMPORT_HEADING = {
  en: /<h3>About calendar import<\/h3>/,
  ru: /<h3>Про импорт календаря<\/h3>/,
  es: /<h3>Sobre la importación de calendario<\/h3>/,
  de: /<h3>Zum Kalenderimport<\/h3>/,
};
const RIGHTS = {
  en: /<h2>Your rights<\/h2>/,
  ru: /<h2>Ваши права<\/h2>/,
  es: /<h2>Tus derechos<\/h2>/,
  de: /<h2>Deine Rechte<\/h2>/,
};

describe.each(LANGS)('the button that removes imported busy times, %s', lang => {
  test('is named in the calendar import paragraph', () => {
    expect(part(lang, IMPORT_HEADING[lang])).toContain(IMPORT_BUTTON[lang]);
  });

  test('is a right of its own, on the calendar screen', () => {
    const rights = part(lang, RIGHTS[lang]);
    expect(rights).toContain(IMPORT_BUTTON[lang]);
    expect(rights).toContain(`${profile[lang].title} → ${calendarSync[lang].title} →`);
  });
});

// The owner's decision (19.11): material changes are emailed to the account's
// address before they take effect, so Resend's line names that purpose too.
const CHANGES = {
  en: {
    email: /Before a material change takes effect, we will also email you about it at your account’s email address/,
    resend: /Resend[^.;]*notices of material changes/,
    inApp: /notify you in the app/,
  },
  ru: {
    email: /О существенных изменениях мы заранее напишем на адрес почты вашего аккаунта — до того, как они вступят в силу/,
    resend: /Resend[^.;]*писем о существенных изменениях/,
    inApp: /сообщим об этом в приложении/,
  },
  es: {
    email: /te avisaremos además por correo, a la dirección de tu cuenta, antes de que entren en vigor/,
    resend: /Resend[^.;]*avisos de cambios sustanciales/,
    inApp: /te avisaremos en la aplicación/,
  },
  de: {
    email: /Über wesentliche Änderungen informieren wir dich per E-Mail an die Adresse deines Kontos, bevor sie in Kraft treten/,
    resend: /Resend[^.;]*wesentliche Änderungen/,
    inApp: /weisen in der App darauf hin/,
  },
};

describe.each(LANGS)('changes to the policy, %s', lang => {
  test('are emailed before they take effect, and Resend is named as sending them', () => {
    const page = text('privacy', lang);
    expect(page).toMatch(CHANGES[lang].email);
    expect(page).toMatch(CHANGES[lang].resend);
    expect(page).not.toMatch(CHANGES[lang].inApp);
  });
});

// Checked against the code and Apple's and Google's help (E8–E14): the IP hash
// is written on every /api/auth request (app.js), not only at sign-in; two
// per-minute counters are tied to the account (native_invite_account_rate_limits,
// native_member_availability_rate_limits); the seen marks are shown to everyone
// on the rehearsal (rehearsals.js, viewerOf); Google and Apple send us data and
// receive none; Apple's revocation reaches no handler on the server; Google's
// page is now linkedapps; Hide My Email has two domains.
const FACTS = {
  en: {
    ipEveryRequest: /other account requests from the app/,
    counters: /Two request counters linked to your account/,
    seenByRehearsal: /others on the same rehearsal/,
    fromUs: /each of these providers that receives your data from us/,
    appleKeeps: /As with Google, this does not delete what we already hold/,
  },
  ru: {
    ipEveryRequest: /других запросах к аккаунту/,
    counters: /Два счётчика запросов, привязанные к аккаунту/,
    seenByRehearsal: /остальным участникам репетиции/,
    fromUs: /каждый из этих сервисов, который получает от нас ваши данные/,
    appleKeeps: /Как и в случае с Google, это не удаляет то, что уже хранится у нас/,
  },
  es: {
    ipEveryRequest: /otras gestiones de tu cuenta/,
    counters: /Dos contadores de peticiones vinculados a tu cuenta/,
    seenByRehearsal: /a los demás participantes del ensayo/,
    fromUs: /cada uno de estos proveedores que recibe tus datos de nosotros/,
    appleKeeps: /Igual que con Google, eso no borra lo que ya tenemos/,
  },
  de: {
    ipEveryRequest: /anderen Anfragen zu deinem Konto/,
    counters: /Zwei Anfragezähler, die mit deinem Konto verknüpft sind/,
    seenByRehearsal: /für die Probe eingeteilt sind/,
    fromUs: /Für jeden dieser Dienste außer Meta bestätigen wir: Erhält er deine Daten von uns/,
    appleKeeps: /Wie bei Google löscht das nicht, was wir bereits gespeichert haben/,
  },
};

describe.each(LANGS)('what was checked against the code and the providers’ help, %s', lang => {
  const facts = FACTS[lang];

  test('the IP hash on every account request, and the two counters tied to the account', () => {
    const page = text('privacy', lang);
    expect(page).toMatch(facts.ipEveryRequest);
    expect(page).toMatch(facts.counters);
    expect(page).not.toContain('Smart Planner');
  });

  test('the seen marks are shown to the others on the rehearsal too', () => {
    expect(text('privacy', lang)).toMatch(facts.seenByRehearsal);
  });

  test('the equal-protection promise covers the providers that receive data from us', () => {
    expect(text('privacy', lang)).toMatch(facts.fromUs);
  });

  test('leaving Sign in with Apple deletes nothing; Google’s page is linked apps', () => {
    expect(part(lang, SIGN_IN[lang].heading)).toMatch(facts.appleKeeps);
    const html = markup('privacy', lang);
    expect(html).toContain('href="https://myaccount.google.com/linkedapps"');
    expect(html).not.toContain('myaccount.google.com/connections');
  });

  test('Hide My Email has both of Apple’s domains', () => {
    const body = part(lang, SIGN_IN[lang].heading);
    expect(body).toContain('@privaterelay.appleid.com');
    expect(body).toContain('@private.icloud.com');
  });
});

// The owner's rule: the texts do not guess a person's gender.
const GUESSES = {
  ru: [/занят с \d/, /единственным администратором/, /аккаунт завёл/],
  es: [/estás ocupado/, /«ocupado de/, /el único administrador/, /a un administrador/, /un menor/],
  de: [/der einzige Administrator/i, /einzige\s+Administrator/, /einen Admin\b/, /Teilnehmer(?!in|nde)/],
};
const CYRILLIC_END = '(?![а-яё])';

describe.each(['privacy', 'support'])('%s page does not guess the reader’s gender', page => {
  test.each(Object.keys(GUESSES))('%s', lang => {
    for (const guess of GUESSES[lang]) expect(text(page, lang)).not.toMatch(guess);
  });

  test('ru: no masculine past tense in the first person', () => {
    const body = text(page, 'ru');
    expect(body).not.toMatch(new RegExp(`(^|[^а-яё])я\\s+[а-яё]+л(ся)?${CYRILLIC_END}`, 'i'));
    // A question put in the reader's voice drops the pronoun: "Регистрировался через Google".
    expect(body).not.toMatch(new RegExp(`[а-яё]{3,}[аеиыя]лся${CYRILLIC_END}`, 'i'));
    const questions = [...markup(page, 'ru').matchAll(/<h3>([\s\S]*?)<\/h3>/g)].map(([, q]) => q.trim());
    for (const question of questions) {
      expect(question).not.toMatch(new RegExp(`^[А-ЯЁ][а-яё]+л(ся)?${CYRILLIC_END}`));
    }
  });
});
