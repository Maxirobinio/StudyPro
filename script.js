'use strict';

const $ = id => document.getElementById(id);
const pages = {
  home: 'Übersicht',
  assistant: 'Lernassistent',
  notes: 'Lernzettel',
  cards: 'Karteikarten',
  quiz: 'Quiz',
  planner: 'Lernplaner',
  grades: 'Notenübersicht',
  share: 'Teilen & Sichern',
  profiles: 'Profile'
};

const labels = {
  notes: 'Lernzettel',
  cards: 'Karteikarten',
  tasks: 'Aufgaben',
  grades: 'Noten',
  quizzes: 'Quizfragen',
  results: 'Quizversuche'
};

const types = Object.keys(labels);
const materials = ['notes', 'cards', 'quizzes'];
const guestStorageKey = 'studypro-v2';
let storageKey = guestStorageKey;
const blank = () => Object.fromEntries(types.map(type => [type, []]));
const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
const text = (value, limit = 1000) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

const today = () => new Date().toLocaleDateString('sv-SE');
const dateLabel = value => value ? value.split('-').reverse().join('.') : 'Ohne Termin';
const number = value => value.toLocaleString('de-DE', { maximumFractionDigits: 2 });

// =========================================
// STUDYPRO – SPEICHERÜBERWACHUNG
// =========================================

// Der letzte erfolgreich geladene oder
// gespeicherte Originalzustand.
//
// undefined = Speicherung gesperrt
// null      = Noch kein Speicherstand
// String    = Vorhandener Speicherstand

let lastSnapshot;


// =========================================
// DAUERHAFTE SPEICHERWARNUNG ERSTELLEN
// =========================================

const storageWarning = document.createElement('p');


storageWarning.className = 'item';


storageWarning.setAttribute(

  'role',

  'alert'

);


storageWarning.hidden = true;


// Warnung oberhalb des eigentlichen
// Seiteninhalts einfügen.

$('view').before(storageWarning);


// =========================================
// SPEICHERUNG SPERREN
// =========================================

function lockStorage(reason) {

  // Speichervorgänge verhindern.

  lastSnapshot = undefined;


  // Verständliche Fehlermeldung anzeigen.

  storageWarning.textContent =

    reason +

    ' Speichern und Synchronisieren sind gesperrt. ' +

    'Kopiere offene Eingaben und lade die Seite neu. ' +

    'Lösche keine Browserdaten.';


  // Die Warnung bleibt dauerhaft sichtbar,
  // bis der Speicherstand neu geladen wird.

  storageWarning.hidden = false;

}


// =========================================
// DATENOBJEKTE ÜBERPRÜFEN
// =========================================

function isRecord(value) {

  return (

    value !== null &&

    typeof value === 'object' &&

    !Array.isArray(value)

  );

}


// =========================================
// ERFAHRUNGSPUNKTE ÜBERPRÜFEN
// =========================================

function validXP(value) {

  return (

    Number.isSafeInteger(value) &&

    value >= 0

  );

}


// =========================================
// ALLGEMEINE DATENVALIDIERUNG
// =========================================

function checkStorage(condition) {

  if (!condition) {

    throw new Error('format');

  }

}
// =========================================
// STUDYPRO – SPRACHBIBLIOTHEK
// =========================================

const cardLanguages = {

  'de-DE': [

    'Deutsch',

    'äöüßÄÖÜẞ'

  ],

  'en-GB': [

    'Englisch',

    '’–'

  ],

  'fr-FR': [

    'Französisch',

    'àâæçéèêëîïôœùûüÿÉÇ'

  ],

  'es-ES': [

    'Spanisch',

    'áéíóúüñÑ¿¡'

  ],

  'it-IT': [

    'Italienisch',

    'àèéìòù'

  ],

  'pt-PT': [

    'Portugiesisch',

    'áàâãçéêíóôõú'

  ],

  'tr-TR': [

    'Türkisch',

    'çğıöşüÇĞİÖŞÜ'

  ],

  'pl-PL': [

    'Polnisch',

    'ąćęłńóśźż'

  ]

};


// Sprache überprüfen

function cardLanguage(code) {

  return typeof code === 'string' &&

    Object.hasOwn(cardLanguages, code)

      ? code

      : 'de-DE';

}
// =========================================
// STUDYPRO – AUFGABENKONFIGURATION
// =========================================


// Verfügbare Prioritätsstufen

const taskRanks = [

  'Niedrig',

  'Normal',

  'Hoch',

  'Dringend'

];


// Verfügbare Wiederholungsintervalle

const taskCycles = [

  'Einmalig',

  'Täglich',

  'Wöchentlich'

];


// Aktuell ausgewählte Aufgabenfilter

let taskFilter = {};
function cleanEntry(type, value) {
  if (!value || typeof value !== 'object') return null;

  const key = typeof value.id === 'number' && Number.isSafeInteger(value.id)
    ? String(value.id) : text(value.id, 100) || id();
  const subject = text(value.subject, 100) || 'Allgemein';
  const title = text(value.title, 150);
  const date = typeof value.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.date)
    ? value.date : '';

  switch (type) {
    case 'notes': {
      const body = text(value.body, 20000);
         return title && body
        ? {
            id: key,

            title,

            subject,

            body,

            // Formatierung

            format: value.format === 'study1'
              ? 'study1'
              : 'plain',

            // Organisation

            topic: text(value.topic, 100),

            tags: text(value.tags, 180),

            // Abbildung

            photo: notePhoto(value.photo),

            alt: text(value.alt, 160)
          }

        : null;
    }
    case 'cards': {
      const front = text(value.front);
      const back = text(value.back);
           const deck = text(value.deck, 80);

      return front && back

        ? {

            id: key,

            subject,

            deck,
                      // =================================
            // ERWEITERTER KARTEIKARTEN-EDITOR
            // =================================

            // Formatierung der Vorderseite

            frontRich:

              value.frontRich === true ||

              value.frontRich === 'on',

            // Formatierung der Rückseite

            backRich:

              value.backRich === true ||

              value.backRich === 'on',

            // Bild der Vorderseite

            frontPhoto: notePhoto(

              value.frontPhoto

            ),

            // Bild der Rückseite

            backPhoto: notePhoto(

              value.backPhoto

            ),

            // Bildbeschreibung der Vorderseite

            frontAlt: text(

              value.frontAlt,

              160

            ),

            // Bildbeschreibung der Rückseite

            backAlt: text(

              value.backAlt,

              160

            ),
            frontLang: cardLanguage(
              value.frontLang
            ),

            backLang: cardLanguage(
              value.backLang
            ),
            front,

            back

          }

        : null;
    }
    case 'tasks':
      return title

        ? {

          id: key,

          title,

          subject,

          date,

          done: value.done === true,

          // Erweiterte Aufgabeninformationen

          ...taskFields(value)

        }

        : null;
    // =========================================
    // STUDYPRO – ERWEITERTE NOTEN VALIDIEREN
    // =========================================

    case 'grades':

      return GradeBook.clean(

        value,

        key,

        subject,

        date

      );
      // =========================================
    // ERWEITERTE QUIZFRAGEN VALIDIEREN
    // =========================================

    case 'quizzes':

      return readQuestion(

        value,

        key,

        subject

      );
    case 'results': {
      const { score, total } = value;
      return title && date && Number.isInteger(score) && Number.isInteger(total)
        && total > 0 && score >= 0 && score <= total
        ? { id: key, title, date, score, total } : null;
    }
    default:
      return null;
  }
}

function normalize(value) {
  const clean = blank();
  for (const type of types) {
    if (!Array.isArray(value?.[type])) continue;
    const entries = value[type].map(item => cleanEntry(type, item)).filter(Boolean);
    clean[type] = [...new Map(entries.map(item => [item.id, item])).values()];
  }
  return clean;
}
// =========================================
// STUDYPRO – PROFILDATEN VORBEREITEN
// =========================================

function prepareProfile(item) {

  // =========================================
  // GRUNDSTRUKTUR
  // =========================================

  const data = item.data ?? {};

  const settings = item.settings ?? {};

  const progress = item.progress ?? {};

  const xp = progress.xp ?? 0;

  const days = progress.days ?? {};

  const subjects = progress.subjects ?? {};


  // =========================================
  // GRUNDSTRUKTUR ÜBERPRÜFEN
  // =========================================

  checkStorage(

    isRecord(data) &&

    isRecord(settings) &&

    isRecord(progress)

  );


  checkStorage(

    validXP(xp) &&

    isRecord(days) &&

    isRecord(subjects)

  );


  // =========================================
  // TAGESFORTSCHRITT ÜBERPRÜFEN
  // =========================================

  for (const day of Object.values(days)) {

    checkStorage(

      isRecord(day) &&

      Array.isArray(day.actions)

    );


    checkStorage(

      day.actions.every(

        action => typeof action === 'string'

      )

    );

  }


  // =========================================
  // FACHZIELE UND FACH-XP ÜBERPRÜFEN
  // =========================================

  for (const score of Object.values(subjects)) {

    checkStorage(

      isRecord(score) &&

      text(score.name, 100)

    );


    // Fehlende XP ergänzen.

    score.xp ??= 0;


    // Vorhandene XP überprüfen.

    checkStorage(

      validXP(score.xp)

    );


    // Fachziele überprüfen.

    if (score.goal != null) {

      checkStorage(

        validXP(score.goal)

      );

    }

  }


  // =========================================
  // LERNINHALTE VORBEREITEN
  // =========================================

  const entries = {

    ...data

  };


  // Sämtliche vorhandenen Datentypen
  // durchlaufen.
  //
  // Lernzettel
  // Karteikarten
  // Aufgaben
  // Noten
  // Quizfragen
  // Quizversuche

  for (const type of types) {

    const list = Object.hasOwn(data, type)

      ? data[type]

      : [];


    // Jeder Datentyp muss eine Liste sein.

    checkStorage(

      Array.isArray(list)

    );


    // Bereits verwendete IDs sammeln.

    const seen = new Set();


    entries[type] = list.map(entry => {

      // Einzelnen Eintrag überprüfen.

      checkStorage(

        isRecord(entry)

      );


      // Bestehende StudyPro-Prüffunktion
      // weiterverwenden.

      const clean = cleanEntry(

        type,

        entry

      );


      // Ungültige Einträge und doppelte
      // IDs erkennen.

      checkStorage(

        clean &&

        !seen.has(clean.id)

      );


      // Verhindern, dass vorhandene Texte
      // unbemerkt gekürzt werden.

      for (
        const [key, value]
        of Object.entries(clean)
      ) {

        const original = entry[key];

        if (

          typeof value === 'string' &&

          typeof original === 'string'

        ) {

          checkStorage(

            !original.trim() ||

            original.trim() === value

          );

        }

      }


      // Erfolgreich geprüfte ID merken.

      seen.add(clean.id);


      // Zusätzliche vorhandene Eigenschaften
      // nach Möglichkeit erhalten.

      return {

        ...entry,

        ...clean

      };

    });

  }


  // =========================================
  // AUFBEREITETES PROFIL ZURÜCKGEBEN
  // =========================================
  // =========================================
  // LERNZETTEL-PAPIERKORB VALIDIEREN
  // =========================================

  if (item.noteTrash !== undefined) {
    checkStorage(
      Array.isArray(item.noteTrash) &&

      item.noteTrash.every(n =>
        isRecord(n) &&

        typeof n.id === 'string' &&

        n.id &&

        cleanEntry('notes', n)
      )
    );
  }
    // =========================================
  // STUDYPRO – AUFGABENPAPIERKORB PRÜFEN
  // =========================================

  if (item.taskTrash !== undefined) {

    checkStorage(

      Array.isArray(item.taskTrash) &&

      item.taskTrash.every(t =>

        isRecord(t) &&

        t.id &&

        cleanEntry('tasks', t)

      )

    );

  }
    // =========================================
  // STUDYPRO – KALENDERDATEN ÜBERPRÜFEN
  // =========================================

  if (item.events !== undefined) {

    checkStorage(

      SchoolCal.valid(item.events)

    );

  }
  return {

    ...item,

    name: text(item.name, 50),
    school: schoolIndex(

      item.school,

      entries,

      subjects

    ),
    data: entries,

    settings,

    avatar: item.avatar ?? null,

    progress: {

      ...progress,

      xp,

      days,

      subjects

    }

  };

}


// =========================================
// STUDYPRO – GESAMTEN SPEICHERSTAND PRÜFEN
// =========================================

// =========================================
// STUDYPRO – DATENVERSIONSVERWALTUNG
// =========================================

// Aktuell unterstützte interne Datenversion.
//
// Version 0:
// Bisherige Speicherstände ohne Versionsnummer.
//
// Version 1:
// Speicherstände mit Versionsverwaltung,
// Migrationsprotokoll und Sicherung.
//
// Die Versionsnummer der exportierten
// Sicherungsdateien wird getrennt verwaltet.

const DATA_VERSION = 1;


// =========================================
// AUSSTEHENDE MIGRATION
// =========================================

// Enthält ausschließlich Informationen über
// eine noch nicht abgeschlossene Migration.
//
// Nach erfolgreicher Speicherung wird dieser
// Wert wieder auf null gesetzt.

let pendingMigration = null;


// =========================================
// SCHLÜSSEL DER MIGRATIONSSICHERUNG
// =========================================

function migrationKey() {

  // Durch die Verbindung mit storageKey
  // erhält jedes Konto eine eigene Sicherung.
  //
  // Auch der Gastbereich bleibt getrennt.

  return 'studypro:before-v1:' + storageKey;

}


// =========================================
// STUDYPRO – DATENVERSION ERKENNEN
// =========================================

function readVersion(value) {

  // =========================================
  // GRUNDSTRUKTUR ÜBERPRÜFEN
  // =========================================

  checkStorage(

    isRecord(value)

  );


  // =========================================
  // EXPORTDATEIEN VON INTERNEN DATEN TRENNEN
  // =========================================

  // Exportierte Sicherungsdateien besitzen
  // eine eigene Versionsnummer.
  //
  // Diese dürfen nicht versehentlich als
  // interner Speicherstand behandelt werden.

  if (Object.hasOwn(value, 'version')) {

    throw Error('version');

  }


  // =========================================
  // ÄLTEREN SPEICHERSTAND ERKENNEN
  // =========================================

  if (

    !Object.hasOwn(value, 'schemaVersion')

  ) {

    return 0;

  }


  // =========================================
  // UNTERSTÜTZTE VERSION ÜBERPRÜFEN
  // =========================================

  if (

    value.schemaVersion !== DATA_VERSION

  ) {

    throw Error('version');

  }


  return DATA_VERSION;

}


// =========================================
// STUDYPRO – GESAMTEN SPEICHERSTAND PRÜFEN
// =========================================

function decodeState(value) {

  // =========================================
  // DATENVERSION ÜBERPRÜFEN
  // =========================================

  readVersion(value);


  // =========================================
  // PROFILLISTE ÜBERPRÜFEN
  // =========================================

  checkStorage(

    Array.isArray(value.profiles) &&

    value.profiles.length > 0

  );


  // Bereits verwendete Profil-IDs sammeln.

  const seen = new Set();


  // =========================================
  // ALLE PROFILE DURCHGEHEN
  // =========================================

  const profiles = value.profiles.map(item => {

    // =========================================
    // PROFILSTRUKTUR ÜBERPRÜFEN
    // =========================================

    checkStorage(

      isRecord(item) &&

      text(item.id) &&

      text(item.name, 50)

    );


    // =========================================
    // PROFILNAMEN ÜBERPRÜFEN
    // =========================================

    checkStorage(

      item.name.trim().length <= 50

    );


    // =========================================
    // DOPPELTE PROFIL-IDs VERHINDERN
    // =========================================

    checkStorage(

      !seen.has(item.id) &&

      isRecord(item.data)

    );


    // =========================================
    // LERNINHALTE ÜBERPRÜFEN
    // =========================================

    checkStorage(

      types.some(

        type => Array.isArray(item.data[type])

      )

    );


    // Erfolgreich geprüfte Profil-ID merken.

    seen.add(item.id);


    // Vorhandene Prüffunktion aus Schritt 2
    // für jedes Profil weiterverwenden.

    return prepareProfile(item);

  });


  // =========================================
  // AKTIVES PROFIL ÜBERPRÜFEN
  // =========================================

  checkStorage(

    seen.has(value.active)

  );


  // =========================================
  // GEPRÜFTE DATEN ZURÜCKGEBEN
  // =========================================

  return {

    ...value,

    profiles

  };

}


// =========================================
// STUDYPRO – ALTE GASTDATEN ÜBERNEHMEN
// =========================================

function legacyState(old) {

  // =========================================
  // ALTES DATENFORMAT ÜBERPRÜFEN
  // =========================================

  checkStorage(

    readVersion(old) === 0

  );


  // Eine moderne Profilstruktur darf nicht
  // als alter Einzelprofilstand behandelt werden.

  checkStorage(

    !Object.hasOwn(old, 'profiles')

  );


  // Mindestens ein bekannter Datentyp
  // muss vorhanden sein.

  checkStorage(

    types.some(

      type => Array.isArray(old[type])

    )

  );


  // =========================================
  // NEUE DATENSTRUKTUR VORBEREITEN
  // =========================================

  const data = blank();


  // =========================================
  // VORHANDENE LERNINHALTE ÜBERNEHMEN
  // =========================================

  for (const type of types) {

    if (Object.hasOwn(old, type)) {

      data[type] = old[type];

    }

  }


  // =========================================
  // ERSTES PROFIL ERSTELLEN
  // =========================================

  const first = prepareProfile({

    id: id(),

    name: text(old.name, 50) || 'Gast',

    data

  });


  // =========================================
  // AUFBEREITETEN SPEICHERSTAND ZURÜCKGEBEN
  // =========================================

  return {

    active: first.id,

    profiles: [first]

  };

}


// =========================================
// STUDYPRO – SPEICHERQUELLE ÜBERPRÜFEN
// =========================================

function sourceUnchanged() {

  return (

    // Die Speicherung darf nicht gesperrt sein.

    lastSnapshot !== undefined &&


    // Der aktuell gespeicherte Stand muss
    // dem zuletzt geladenen Zustand entsprechen.

    localStorage.getItem(storageKey)

      === lastSnapshot &&


    // Bei einer Migration muss zusätzlich
    // die ursprüngliche Quelle unverändert sein.

    (

      !pendingMigration ||

      localStorage.getItem(

        pendingMigration.source

      ) === pendingMigration.raw

    )

  );

}


// =========================================
// STUDYPRO – MIGRATIONSANZEIGE ERSTELLEN
// =========================================

// Die Anzeige wird dynamisch erzeugt.
//
// Deshalb sind keine Änderungen an der
// index.html erforderlich.

const migrationBox = document.createElement('div');

migrationBox.className = 'stack';


// =========================================
// INFORMATIONSTEXT
// =========================================

const migrationText = document.createElement('small');


// =========================================
// WIEDERHERSTELLUNGSBUTTON
// =========================================

const recoveryButton = document.createElement('button');


recoveryButton.type = 'button';


recoveryButton.className = 'button secondary';


recoveryButton.textContent =

  'Stand vor der Umstellung herunterladen';


// =========================================
// ELEMENTE ZUSAMMENFÜGEN
// =========================================

migrationBox.append(

  migrationText,

  recoveryButton

);


// Oberhalb des eigentlichen Seiteninhalts
// einfügen.

$('view').before(migrationBox);


// =========================================
// STUDYPRO – MIGRATIONSSTATUS ANZEIGEN
// =========================================

function showMigrationStatus() {

  let available = false;


  // =========================================
  // VORHANDENE SICHERUNG ERKENNEN
  // =========================================

  try {

    available =

      localStorage.getItem(

        migrationKey()

      ) !== null;


  } catch {

    available = false;

  }


  // =========================================
  // SPEICHERSPERRE ERKENNEN
  // =========================================

  const locked =

    lastSnapshot === undefined;


  // =========================================
  // SICHTBARKEIT FESTLEGEN
  // =========================================

  // Die Versionsanzeige soll im Bereich
  // "Teilen & Sichern" sichtbar sein.
  //
  // Bei einem Ladefehler darf eine vorhandene
  // Sicherung auch auf anderen Seiten
  // heruntergeladen werden.

  const show =

    locked ||

    page === 'share';


  migrationBox.style.display =

    show

      ? 'grid'

      : 'none';


  // =========================================
  // WIEDERHERSTELLUNGSBUTTON ANZEIGEN
  // =========================================

  recoveryButton.style.display =

    available

      ? ''

      : 'none';


  // =========================================
  // STATUSMELDUNG ERSTELLEN
  // =========================================

  migrationText.textContent =

    locked

      ? ''

      : pendingMigration

        ? 'Umstellung auf Datenformat 1 beim nächsten Speichern.'

        : 'Datenformat 1' +

          (

            typeof state.lastMigration?.at === 'string'

              ? ' · Umgestellt am ' +

                new Date(

                  state.lastMigration.at

                ).toLocaleString('de-DE')

              : ''

          );

}


// =========================================
// STUDYPRO – FRÜHEREN STAND HERUNTERLADEN
// =========================================

recoveryButton.addEventListener('click', () => {

  try {

    // =========================================
    // GESICHERTE ORIGINALDATEN LADEN
    // =========================================

    const backup = JSON.parse(

      localStorage.getItem(

        migrationKey()

      )

    );


    // =========================================
    // URSPRÜNGLICHE DATENQUELLE ERKENNEN
    // =========================================

    const legacy =

      backup.source === 'studypro-data';


    // =========================================
    // KONTOZUGEHÖRIGKEIT ÜBERPRÜFEN
    // =========================================

    checkStorage(

      legacy

        ? storageKey === guestStorageKey

        : backup.source === storageKey

    );


    // =========================================
    // ORIGINALEN SPEICHERSTAND LESEN
    // =========================================

    const original = JSON.parse(

      backup.raw

    );


    // =========================================
    // GESICHERTE DATEN ÜBERPRÜFEN
    // =========================================

    const saved = legacy

      ? legacyState(original)

      : decodeState(original);


    // =========================================
    // BESTÄTIGUNG ANFORDERN
    // =========================================

    if (

      window.confirm(

        'Früheren Stand aller damaligen Profile vom ' +

        new Date(

          backup.at

        ).toLocaleString('de-DE') +

        ' als unverschlüsselte Sicherung herunterladen?'

      )

    ) {

      // =========================================
      // BACKUPSYSTEM AUS SCHRITT 3 VERWENDEN
      // =========================================

      download(

        'profile-backup',

        saved

      );

    }


  } catch {

    announce(

      'Die lokale Sicherung konnte nicht gelesen werden.'

    );

  }

});


// =========================================
// STUDYPRO – SICHERES LADEN DER DATEN
// =========================================

function load() {

  // =========================================
  // VORHERIGE WARNUNGEN ZURÜCKSETZEN
  // =========================================

  storageWarning.hidden = true;


  // Die Speicherung zunächst sperren,
  // bis alle Prüfungen abgeschlossen sind.

  lastSnapshot = undefined;


  // Eine vorherige Migration darf nicht
  // auf ein anderes Konto übertragen werden.

  pendingMigration = null;


  // =========================================
  // GASTBEREICH ERKENNEN
  // =========================================

  const guest =

    storageKey === guestStorageKey;


  try {

    // =========================================
    // AKTUELLEN SPEICHERSTAND LADEN
    // =========================================

    const raw = localStorage.getItem(

      storageKey

    );


    if (raw !== null) {

      // =========================================
      // JSON LESEN
      // =========================================

      const original = JSON.parse(raw);


      // =========================================
      // SPEICHERSTAND ÜBERPRÜFEN
      // =========================================

      const saved = decodeState(original);


      // =========================================
      // ÄLTERE DATENVERSION ERKENNEN
      // =========================================

      if (

        readVersion(original) === 0

      ) {

        // Die Migration erfolgt erst beim
        // nächsten erfolgreichen Speichern.

        pendingMigration = {

          source: storageKey,

          raw,

          from: 'unversioniert'

        };

      }


      // =========================================
      // ORIGINALZUSTAND MERKEN
      // =========================================

      lastSnapshot = raw;


      return saved;

    }


    // =========================================
    // SEHR ALTE GASTDATEN ERKENNEN
    // =========================================

    // Der frühere StudyPro-Speicherschlüssel
    // darf ausschließlich im Gastbereich
    // ausgewertet werden.

    const old = guest

      ? localStorage.getItem('studypro-data')

      : null;


    if (old !== null) {

      // =========================================
      // ALTE DATEN AUFBEREITEN
      // =========================================

      const saved = legacyState(

        JSON.parse(old)

      );


      // =========================================
      // MIGRATION VORMERKEN
      // =========================================

      pendingMigration = {

        source: 'studypro-data',

        raw: old,

        from: 'studypro-data'

      };


      // Für den aktuellen Speicherschlüssel
      // existiert noch kein Eintrag.

      lastSnapshot = null;


      return saved;

    }


    // =========================================
    // NEUES PROFIL ERSTELLEN
    // =========================================

    // Dieser Bereich wird ausschließlich
    // verwendet, wenn keine gespeicherten
    // Anwendungsdaten vorhanden sind.

    const first = prepareProfile({

      id: id(),

      name: guest

        ? 'Gast'

        : 'Mein Lernprofil'

    });


    lastSnapshot = null;


    // Neue Profile beginnen direkt mit
    // dem aktuellen Datenformat.

    return {

      schemaVersion: DATA_VERSION,

      profiles: [first],

      active: first.id

    };


  } catch (error) {

    // =========================================
    // UNBEKANNTE DATENVERSION
    // =========================================

    lockStorage(

      error.message === 'version'

        ? 'Unbekannte Datenversion. Bitte aktualisiere StudyPro.'

        : 'Der Speicherstand konnte nicht sicher geladen werden.'

    );


    // =========================================
    // GESCHÜTZTEN LESEMODUS STARTEN
    // =========================================

    // Das ursprüngliche Profil wird im
    // Browserspeicher nicht überschrieben.

    const empty = prepareProfile({

      id: id(),

      name: 'Lesemodus'

    });


    return {

      profiles: [empty],

      active: empty.id

    };

  }

}

let state = load();
let page = 'home';
let edit = null;
let search = '';
let subjectFilter = '';
let cardIndex = 0;
let flipped = false;
let quiz = null;
let quizMode = 'mixed';
let sourceId = '';
let chat = [];
let timer;

const profile = (source = state) => source.profiles.find(item => item.id === source.active);
const data = () => profile().data;
const getEntry = (type, key) => data()[type].find(item => item.id === key);
const subjects = entries => [...new Set(entries.map(entry => entry.subject))].sort((a, b) => a.localeCompare(b, 'de'));

// =========================================
// STUDYPRO – ZENTRALES NACHRICHTENSYSTEM
// =========================================

// Unterstützte Nachrichtentypen:
//
// info     = Allgemeine Information
// success  = Erfolgreiche Aktion
// warning  = Warnung
// error    = Fehler


function announce(message, kind = 'info') {

  // =========================================
  // NACHRICHTENELEMENT ERMITTELN
  // =========================================

  const box = $('notice');


  if (!box) {

    return;

  }


  // =========================================
  // VORHERIGEN TIMER ENTFERNEN
  // =========================================

  clearTimeout(timer);


  // =========================================
  // NACHRICHTENTYP FESTLEGEN
  // =========================================

  box.dataset.kind = kind;


  // Nachrichten ausschließlich als Text
  // in die Benutzeroberfläche einsetzen.

  box.textContent = message;
  // =========================================
  // STUDYPRO – LEVELAUFSTIEG ANIMIEREN
  // =========================================

  if (

    kind === 'success' &&

       /Level [0-9]+|Abzeichen:/.test(message) &&

    !matchMedia(

      '(prefers-reduced-motion: reduce)'

    ).matches

  ) {

    box.animate?.(

      [

        {

          opacity: 0.4

        },

        {

          opacity: 1

        }

      ],

      {

        duration: 420

      }

    );

  }

  // =========================================
  // AUTOMATISCHES AUSBLENDEN
  // =========================================

  timer = setTimeout(

    () => {

      box.textContent = '';

    },

    kind === 'error'

      ? 12000

      : 5500

  );

}


// =========================================
// STUDYPRO – INTERNETSTATUS ERSTELLEN
// =========================================

const networkStatus = document.createElement('div');


networkStatus.className = 'study-network';


networkStatus.setAttribute(

  'role',

  'status'

);


// Die Internetanzeige oberhalb des
// aktuellen Seiteninhalts einfügen.

$('view').before(networkStatus);


// =========================================
// STUDYPRO – INTERNETVERBINDUNG ERKENNEN
// =========================================

function updateConnection() {

  const offline = navigator.onLine === false;


  // Der Offline-Hinweis bleibt sichtbar,
  // solange der Browser offline meldet.

  networkStatus.textContent = offline

    ? 'Offline · Lokales Lernen bleibt möglich. Cloud-Abgleich braucht Internet.'

    : '';

}


// =========================================
// STATUS BEIM START ÜBERPRÜFEN
// =========================================

updateConnection();


// =========================================
// INTERNETVERBINDUNG VERLOREN
// =========================================

window.addEventListener(

  'offline',

  updateConnection

);


// =========================================
// INTERNETVERBINDUNG WIEDERHERGESTELLT
// =========================================

window.addEventListener('online', () => {

  // Offline-Hinweis entfernen.

  updateConnection();


  // Nutzer über wiederhergestellte
  // Internetverbindung informieren.

  announce(

    'Wieder online. Du kannst die Synchronisierung erneut starten.',

    'info'

  );

});


// =========================================
// STUDYPRO – UNERWARTETE FEHLER BEHANDELN
// =========================================

function reportUnexpected() {

  // Keine privaten Informationen anzeigen.
  const message =
    'Unerwarteter Fehler. Sichere offene Eingaben und lade die Seite neu.';

  // Kontofenster und Nachrichtenfeld ermitteln.
  const dialog = $('account-dialog');
  const accountMessage = $('account-message');

  // Fehler direkt im geöffneten Kontofenster anzeigen.
  if (dialog?.open && accountMessage) {
    accountMessage.textContent = message;
    return;
  }

  // Allgemeine Fehlermeldung anzeigen.
  announce(message, 'error');
}


// =========================================
// UNBEHANDELTE JAVASCRIPT-FEHLER
// =========================================

window.addEventListener(
  'error',
  reportUnexpected
);


// =========================================
// UNBEHANDELTE ASYNCHRONE FEHLER
// =========================================

window.addEventListener(
  'unhandledrejection',
  reportUnexpected
);
// Tägliches Lernziel

const dailyGoal = 3;

function dailyPanel() {

  const { xp, days } = profile().progress;

  // =========================================
// PERSÖNLICHES TAGESZIEL
// =========================================

const dailyGoal = StudyGoals.daily();


// Auch Lernaktivitäten ohne XP zählen

const count = days[today()]?.actions.length || 0;
  return panel(`

    <div class="row between">

      <h2>Dein Tagesziel</h2>

    </div>

    <progress
      aria-label="Tagesziel"
      max="${dailyGoal}"
      value="${Math.min(count, dailyGoal)}">
    </progress>

    <strong>
      ${count >= dailyGoal
             ? 'Tagesziel erreicht!'
        : count + ' von ' + dailyGoal + ' Lernaktivitäten'}
        <small>

  Diese Woche

  ·

  ${StudyGoals.report().week}

  /

  ${StudyGoals.settings(

    profile().progress

  ).week}

  Aktivitäten

</small>
    </strong>
    ${mascotPanel(count)}
        ${StudyXP.panelHTML()}

    <div class="row">

      ${go('Aufgaben öffnen', 'planner')}

      ${go('Quiz starten', 'quiz')}

    </div>

  `);
}

// Speichersystem

// =========================================
// STUDYPRO – SICHERES SPEICHERSYSTEM
// =========================================

function save(

  change,

  message,

  activity = null,

  round = null

) {

  // Gesperrte oder beschädigte Speicherstände
  // dürfen nicht überschrieben werden.

  if (lastSnapshot === undefined) {

    announce(
      'Speichern gesperrt. Bitte den Speicherhinweis beachten.'
    );

    return false;

  }


  try {

    // =========================================
    // UNABHÄNGIGE ARBEITSKOPIE ERSTELLEN
    // =========================================

    const draft = JSON.parse(
      JSON.stringify(state)
    );


    // Änderungen zunächst ausschließlich
    // an der Arbeitskopie durchführen.

    change(
      draft,
      profile(draft)
    );


    // =========================================
    // XP UND TAGESBELOHNUNGEN
    // =========================================

      // =========================================
    // STUDYPRO – ZENTRALE XP-VERGABE
    // =========================================

    if (activity) {

      message += StudyXP.award(

        profile(draft),

        activity,

        round

      );
      // =====================================
      // STUDYPRO – ABZEICHEN AKTUALISIEREN
      // =====================================

      message += StudyBadges.update(

        profile(draft),

        activity,

        round

      );
    }


    // =========================================
    // SPEICHERSTAND VOLLSTÄNDIG PRÜFEN
    // =========================================

       // =========================================
    // STUDYPRO – SPEICHERSTAND VALIDIEREN
    // =========================================

    const checked = decodeState(draft);


    // =========================================
    // ÄNDERUNGEN IN ANDEREN TABS ERKENNEN
    // =========================================

    if (!sourceUnchanged()) {

      lockStorage(

        'Der Speicherstand wurde anderswo geändert.'

      );

      return false;

    }


    // =========================================
    // AUTOMATISCHE DATENMIGRATION
    // =========================================

    // Eine Migration wird nur durchgeführt,
    // wenn tatsächlich ein älterer
    // Speicherstand erkannt wurde.

    if (pendingMigration) {

      const {

        source,

        raw,

        from

      } = pendingMigration;


      // =========================================
      // ZEITPUNKT DER MIGRATION ERFASSEN
      // =========================================

      const at = new Date().toISOString();


      // =========================================
      // ORIGINALDATEN SICHERN
      // =========================================

      // Die bisherigen Daten werden vor der
      // Umstellung unverändert gesichert.

      const backup = JSON.stringify({

        source,

        raw,

        from,

        at

      });


      // Für jedes Benutzerkonto und den
      // Gastbereich existiert ein eigener
      // Sicherungsschlüssel.

      const key = migrationKey();


      // =========================================
      // SICHERUNG SPEICHERN
      // =========================================

      localStorage.setItem(

        key,

        backup

      );


      // =========================================
      // SICHERUNG ÜBERPRÜFEN
      // =========================================

      // Erst wenn die Sicherung erfolgreich
      // geschrieben und zurückgelesen wurde,
      // darf die Migration fortgesetzt werden.

      if (

        localStorage.getItem(key) !== backup

      ) {

        throw new Error('backup');

      }


      // =========================================
      // MIGRATION DOKUMENTIEREN
      // =========================================

      checked.lastMigration = {

        from,

        to: DATA_VERSION,

        at

      };

    }


    // =========================================
    // AKTUELLE DATENVERSION EINTRAGEN
    // =========================================

    checked.schemaVersion = DATA_VERSION;


    // =========================================
    // SPEICHERSTAND IN JSON UMWANDELN
    // =========================================

    const raw = JSON.stringify(checked);


    // =========================================
    // ERNEUTE KONFLIKTPRÜFUNG
    // =========================================

    // Während der Sicherung könnte ein anderer
    // Tab denselben Speicherstand geändert haben.

    if (!sourceUnchanged()) {

      lockStorage(

        'Der Speicherstand wurde während des Speicherns geändert.'

      );

      return false;

    }


    // =========================================
    // NEUEN SPEICHERSTAND SCHREIBEN
    // =========================================

    localStorage.setItem(

      storageKey,

      raw

    );


    // =========================================
    // ERFOLGREICHE SPEICHERUNG BESTÄTIGEN
    // =========================================

    lastSnapshot = raw;


    // Den geprüften Speicherstand übernehmen.
    // =========================================
    // ERSTEN LERNZETTEL-ENTWURF ÜBERNEHMEN
    // =========================================

    try {
      const firstKey =
        draftPrefix(storageKey, '@new') + 'new';

      const firstDraft =
        sessionStorage.getItem(firstKey);

      if (firstDraft !== null) {
        const dest =
          draftPrefix(storageKey, state.active) +
          'new';

        if (
          checked.profiles.some(
            p => p.id === state.active
          ) &&
          !sessionStorage.getItem(dest)
        ) {
          sessionStorage.setItem(
            dest,
            firstDraft
          );
        }

        sessionStorage.removeItem(firstKey);
      }

    } catch {}
    state = checked;


    // Eine abgeschlossene Migration darf
    // nicht erneut durchgeführt werden.

    pendingMigration = null;


    // Versionsanzeige aktualisieren.

    showMigrationStatus();


  } catch (error) {

    // =========================================
    // FEHLERBEHANDLUNG
    // =========================================

       // =========================================
    // STUDYPRO – SPEICHERFEHLER
    // =========================================

    announce(

      error?.name === 'QuotaExceededError'

        ? 'Speicher voll. Änderung nicht gespeichert. Sichere deine Eingabe.'

        : 'Speichern fehlgeschlagen. Sichere deine Eingabe und prüfe den Speicher.',

      'error'

    );


    // Fehlgeschlagene Speicherung melden.

    return false;

  }


  // =========================================
  // ERFOLGREICHE SPEICHERUNG
  // =========================================

  if (message) {

    announce(

      message,

      'success'

    );

  }


  return true;

}
const button = (label, attributes = '', style = 'quiet') =>
  `<button type="button" class="button ${style}" ${attributes}>${escape(label)}</button>`;
const go = (label, target) =>

  isVisible(target)

    ? button(
        label,
        `data-page="${target}"`,
        'secondary'
      )

    : '';
const action = (label, name) => button(label, `data-action="${name}"`);
const panel = content => `<section class="panel stack">${content}</section>`;
const empty = label => `<p class="empty">${escape(label)}</p>`;
const pill = label => `<span class="pill">${escape(label)}</span>`;
const submit = label => `<button class="button" type="submit">${escape(label)}</button>`;

function input(label, name, value = '', attributes = '') {
  const catalog = name === 'subject' ? 'list="subject-hints"' : '';
  return `<label>${label}<input name="${name}" value="${escape(value)}" ${attributes} ${catalog}></label>`;
}

function area(label, name, value = '', attributes = '') {
  return `<label>${label}<textarea name="${name}" ${attributes}>${escape(value)}</textarea></label>`;
}

function option(value, label, selected = '') {
  return `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${escape(label)}</option>`;
}

function entryForm(type, heading, body, label) {
  const editing = edit?.type === type;
  return panel(`
    <h2>${editing ? 'Eintrag bearbeiten' : heading}</h2>
    <form id="entry-form" data-type="${type}">
      ${body}
      <div class="row">${submit(editing ? 'Änderungen speichern' : label)}${editing ? action('Abbrechen', 'cancel') : ''}</div>
    </form>
  `);
}

function editable(type) {
  return edit?.type === type ? getEntry(type, edit.id) || {} : {};
}

function controls(type, item) {
  const reference = `data-type="${type}" data-id="${escape(item.id)}"`;
  return `<div class="row">
    ${button('Bearbeiten', `data-action="edit" ${reference}`)}
    ${button('Löschen', `data-action="delete" ${reference}`, 'danger')}
  </div>`;
}

// =========================================
// STUDYPRO – INTELLIGENTES DASHBOARD
// =========================================

function dashboard() {

  // =========================================
  // AKTUELLE PROFILDATEN LADEN
  // =========================================

  const {

    notes,
    cards,
    tasks,
    grades,
    results

  } = data();


  const {

    days,
    subjects = {}

  } = profile().progress;


  // =========================================
  // DATUM UND PERSÖNLICHE BEGRÜSSUNG
  // =========================================

  const now = new Date();

  const day = today();

  const hour = now.getHours();


  const greeting =

    hour < 5
      ? 'Hallo'

      : hour < 12
        ? 'Guten Morgen'

        : hour < 18
          ? 'Guten Tag'

          : 'Guten Abend';


  const date = now.toLocaleDateString(

    'de-DE',

    {
      dateStyle: 'full'
    }

  );


  // =========================================
  // OFFENE AUFGABEN ERMITTELN
  // =========================================

  const open = tasks

    .filter(task => !task.done)

    .sort((a, b) =>

      (a.date || '9999-99-99').localeCompare(

        b.date || '9999-99-99'

      )

    );


  // =========================================
  // ÜBERFÄLLIGE AUFGABEN
  // =========================================

  const late = open.filter(

    task => task.date && task.date < day

  ).length;


  // =========================================
  // HEUTE FÄLLIGE AUFGABEN
  // =========================================

  const due = open.filter(

    task => task.date === day

  ).length;


  // =========================================
  // ERLEDIGTE AUFGABEN
  // =========================================

  const done = tasks.length - open.length;


  // =========================================
  // NÄCHSTE OFFENE AUFGABE
  // =========================================

  const next =

    isVisible('planner') && open[0];


  // =========================================
  // TATSÄCHLICHEN NOTENDURCHSCHNITT BERECHNEN
  // =========================================

   // =========================================
  // STUDYPRO – GEWICHTETER NOTENDURCHSCHNITT
  // =========================================

  const average = GradeBook.summary(grades);


  // =========================================
  // FACHBEZOGENE LERNFORTSCHRITTE
  // =========================================

  const scores = Object.values(subjects)

       .filter(subject =>

      (subject.goal || subject.xp) &&

      !profile().school.some(f =>

        f.archived &&

        f.id === subject.subjectId

      )

    )

    .sort((a, b) =>

      Number(b.goal > b.xp) -

      Number(a.goal > a.xp) ||

      b.xp - a.xp

    );


  // Erstes noch nicht erreichtes Fachziel.

  const goal = scores.find(

    subject => subject.goal > subject.xp

  );


  // =========================================
  // LETZTEN QUIZVERSUCH ERMITTELN
  // =========================================

  const last = isVisible('quiz') &&

    results.reduce(

      (best, result) =>

        !best || result.date > best.date

          ? result

          : best,

      null

    );


  // =========================================
  // INTELLIGENTE LERNEMPFEHLUNG
  // =========================================

  let advice =

    'Lege ein Fachziel fest, um deinen Fortschritt zu verfolgen.';


  let action = '';


  // =========================================
  // PRIORITÄT 1 – OFFENE AUFGABEN
  // =========================================

  if (next) {

    const reason =

      late
        ? 'Überfällig'

        : due
          ? 'Heute fällig'

          : next.date
            ? 'Nächster Termin'

            : 'Noch ohne Termin';


    advice = reason + ' · ' + [

      next.title,

      next.subject,

      next.date && dateLabel(next.date)

    ].filter(Boolean).join(' · ');


    action = go(

      'Zum Lernplaner',

      'planner'

    );

  }


  // =========================================
  // PRIORITÄT 2 – QUIZ WIEDERHOLEN
  // =========================================

  else if (

    last &&

    last.score < last.total

  ) {

    advice =

      'Wiederhole „' +

      last.title +

      '“. Beim letzten Versuch waren ' +

      last.score +

      ' von ' +

      last.total +

      ' Antworten richtig.';


    action = go(

      'Quiz auswählen',

      'quiz'

    );

  }


  // =========================================
  // PRIORITÄT 3 – OFFENE FACHZIELE
  // =========================================

  else if (goal) {

    advice =

      'Lerne weiter für ' +

      goal.name +

      '. Zum Ziel fehlen dir ' +

      (goal.goal - goal.xp) +

      ' XP.';

  }


  // =========================================
  // PRIORITÄT 4 – KARTEIKARTEN WIEDERHOLEN
  // =========================================

  else if (

    isVisible('cards') && cards.length

  ) {

    advice =

      'Nutze deine gespeicherten Karten für eine kurze Wiederholung.';


    action = go(

      'Karten öffnen',

      'cards'

    );

  }


  // =========================================
  // LERNAKTIVITÄTEN EINES TAGES ERMITTELN
  // =========================================

  function activity(offset) {

    const d = new Date(now);

    d.setDate(

      d.getDate() - offset

    );


    const key = d.toLocaleDateString('sv-SE');


    return {

      label: dateLabel(key).slice(0, 5),

      n: days[key]?.actions.length || 0

    };

  }


  // =========================================
  // LETZTE SIEBEN TAGE
  // =========================================

  const week = Array.from(

    { length: 7 },

    (_, i) => activity(6 - i)

  );


  const total = week.reduce(

    (sum, entry) => sum + entry.n,

    0

  );


  const peak = Math.max(

 StudyGoals.daily(),

    ...week.map(entry => entry.n)

  );


  // =========================================
  // AKTUELLE LERNSERIE
  // =========================================

// =========================================
// ZENTRALE LERNSERIENBERECHNUNG
// =========================================

const series = StudyStreaks.calc(days);

const streak = series.current;

  // =========================================
  // PERSONALISIERTE ÜBERSICHTSKARTEN
  // =========================================

  const tiles = [

    [
      'notes',
      notes.length,
      'Lernzettel'
    ],

    [
      'cards',
      cards.length,
      'Karteikarten'
    ],

    [
      'planner',
      open.length,
      'Offene Aufgaben'
    ],

    [
      'grades',
      average,
         'Gewichteter Schnitt (' +
        grades.length + ')'
    ]

  ].filter(

    ([key]) => isVisible(key)

  );


  // =========================================
  // PERSONALISIERTE SCHNELLZUGRIFFE
  // =========================================

  const quick = [

    [
      'notes',
      'Lernzettel erstellen'
    ],

    [
      'cards',
      'Karteikarte erstellen'
    ],

    [
      'quiz',

      quiz && !quiz.finished

        ? 'Quiz fortsetzen'

        : 'Beispielquiz starten'
    ],

    [
      'planner',
      'Aufgabe hinzufügen'
    ],

    [
      'grades',
      'Note eintragen'
    ]

  ]

    .filter(

      ([key]) => isVisible(key)

    )

    .map(([key, label]) =>

      button(

        label,

        `data-quick="${key}"`,

        'secondary'

      )

    )

    .join('')


    + go(

      'Lernassistent',

      'assistant'

    )


    + go(

      'Material teilen',

      'share'

    );


  // =========================================
  // DASHBOARD DARSTELLEN
  // =========================================

  return `
    ${SchoolCal.home()}
        ${StudyStreaks.view(series)}
        <details

      class="panel"

      id="study-stats"

    >

      <summary>

        Lernstatistiken

      </summary>


      <div

        id="stats-body"

        class="stack"

      ></div>

    </details>
    <div class="home-top">


      <section class="hero">

        <small>
          ${date}
        </small>


        <h2>

          ${greeting},
          ${escape(profile().name)}!

        </h2>


        <p>

          <strong>
            Dein nächster Schritt
          </strong>

          <br>

          ${escape(advice)}

        </p>


        <div class="row">

          ${action}

       ${go('Lernziele', 'goals')}

        </div>

      </section>


      ${dailyPanel()}


    </div>


    ${tiles.length ? `

      <div class="tiles">

        ${tiles.map(([key, value, label]) => `

          <button

            type="button"

            class="tile"

            data-page="${key}"

          >

            <strong>
              ${value}
            </strong>

            <small>
              ${label}
            </small>

          </button>

        `).join('')}

      </div>

    ` : ''}


    <div class="columns dashboard-grid">


      ${quick ? panel(`

        <h2>
          Schnellzugriff
        </h2>

        <div class="row">

          ${quick}

        </div>

      `) : ''}


      ${isVisible('planner') ? panel(`

        <h2>
          Deine Aufgaben
        </h2>


        <div class="row">

          ${pill(late + ' überfällig')}

          ${pill(due + ' heute fällig')}

        </div>


        <p>

          ${done} von ${tasks.length}
          Aufgaben erledigt

        </p>


        <progress

          aria-label="Erledigte Aufgaben"

          value="${done}"

          max="${Math.max(1, tasks.length)}"

        ></progress>


        ${open.slice(0, 3).map(task => `

          <div class="item">

            <strong>

              ${escape(task.title)}

            </strong>

            <br>

            <small>

              ${escape(

                [

                  task.subject,

                  dateLabel(task.date)

                ]

                  .filter(Boolean)

                  .join(' · ')

              )}

            </small>

          </div>

        `).join('')

          || '<p>Keine offenen Aufgaben.</p>'

        }


        ${go('Lernplaner öffnen', 'planner')}


      `) : ''}


      ${panel(`

        <h2>
          Letzte 7 Tage
        </h2>


        <p>

          ${total} Lernaktivitäten

          ·

          Lernserie: ${streak}

          ${streak === 1 ? 'Tag' : 'Tage'}

        </p>


        ${week.map(entry => `

          <div class="activity-day">

            <span>
              ${entry.label}
            </span>


            <progress

              aria-label="Aktivitäten am ${entry.label}"

              max="${peak}"

              value="${entry.n}"

            ></progress>


            <strong>
              ${entry.n}
            </strong>

          </div>

        `).join('')}


        <small>

      Es zählen Karten, Aufgaben und Quizversuche,
auch ohne XP.
        </small>

      `)}


      ${panel(`

        <h2>
          Meine Fächer
        </h2>


        ${scores.slice(0, 4).map(subject => `

          <div>

            <strong>

              ${escape(subject.name)}

            </strong>


            <p>

              ${subject.xp}

              ${subject.goal

                ? 'von ' + subject.goal

                : ''

              }

              XP

            </p>


            ${subject.goal ? `

              <progress

                aria-label="${escape(subject.name)}"

                max="${subject.goal}"

                value="${Math.min(

                  subject.goal,

                  subject.xp

                )}"

              ></progress>

            ` : ''}


          </div>

        `).join('')

          || '<p>Noch keine Fachpunkte oder Ziele.</p>'

        }

        ${schoolHome()}
        ${go('Alle Fachziele', 'goals')}

      `)}


    </div>

  `;

}

// =========================================
// STUDYPRO – PROFESSIONELLER LERNZETTEL-EDITOR
// =========================================

// =========================================
// 1. TEXTFORMATIERUNG
// =========================================

function noteInline(raw) {
  const tags = {
    '**': 'strong',
    '*': 'em',
    '++': 'u',
    '~~': 's',
    '==': 'mark',
    '`': 'code',
    '^^': 'sup',
    ',,': 'sub',
    '$$': 'var'
  };

  const token = /(\*\*|\+\+|~~|==|`|\^\^|,,|\$\$|\*)(.{1,600}?)\1|\[(rot|blau|grün|violett)\](.{1,600}?)\[\/\]|\[([^\]]{1,160})\]\((https?:\/\/[^\s()]{1,1200})\)/gu;

  let html = '';
  let start = 0;

  for (const m of raw.matchAll(token)) {
    html += escape(raw.slice(start, m.index));

    start = m.index + m[0].length;

    if (m[1]) {
      const tag = tags[m[1]];

      html +=
        `<${tag}>${escape(m[2])}</${tag}>`;

    } else if (m[3]) {
      html += `
        <span class="ink-${m[3]}">
          ${escape(m[4])}
        </span>
      `;

    } else {
      try {
        const url = new URL(m[6]);

        if (!['https:', 'http:'].includes(url.protocol)) {
          throw Error();
        }

        html += `
          <a
            href="${escape(url.href)}"
            target="_blank"
            rel="noopener noreferrer"
          >${escape(m[5])}</a>
        `;

      } catch {
        html += escape(m[0]);
      }
    }
  }

  return html + escape(raw.slice(start));
}

// =========================================
// 2. BILDER VALIDIEREN
// =========================================

function notePhoto(photo) {
  return (
    typeof photo === 'string' &&
    photo.length <= 64000 &&
    /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(photo)
  ) ? photo : '';
}

// =========================================
// 3. LERNZETTEL DARSTELLEN
// =========================================

function noteHTML(note) {
  const img = notePhoto(note.photo);

  const image = img
    ? `<img
        class="note-photo"
        src="${img}"
        alt="${escape(note.alt || 'Abbildung')}"
      >`
    : '';

  if (note.format !== 'study1') {
    return image +
      `<p class="pre">${escape(note.body)}</p>`;
  }

  const lines = note.body.split(/\r?\n/);

  let html = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Codeblöcke

    if (line.startsWith('```')) {
      const code = [];

      while (
        ++i < lines.length &&
        !lines[i].startsWith('```')
      ) {
        code.push(lines[i]);
      }

      html +=
        '<pre><code>' +
        escape(code.join('\n')) +
        '</code></pre>';

    // Tabellen

    } else if (/^\|.*\|$/.test(line)) {
      let rows = '';

      for (
        let n = 0;
        i < lines.length &&
        /^\|.*\|$/.test(lines[i]);
        n++, i++
      ) {
        const cell = n ? 'td' : 'th';

        rows += '<tr>' +
          lines[i]
            .slice(1, -1)
            .split('|')
            .map(c =>
              `<${cell}>${noteInline(c.trim())}</${cell}>`
            )
            .join('') +
          '</tr>';
      }

      i--;

      html +=
        '<div class="paper-table"><table>' +
        rows +
        '</table></div>';

    // Aufzählungen und Checklisten

    } else if (/^(- |\d+\. )/.test(line)) {
      const ol = /^\d/.test(line);

      const tag = ol ? 'ol' : 'ul';

      const rx = ol ? /^\d+\. / : /^- /;

      html += '<' + tag + '>';

      while (
        i < lines.length &&
        rx.test(lines[i])
      ) {
        const entry = lines[i++]
          .replace(rx, '')
          .replace(
            /^\[([ xX])\] /,
            (_, x) => x === ' ' ? '☐ ' : '☑ '
          );

        html +=
          '<li>' +
          noteInline(entry) +
          '</li>';
      }

      i--;

      html += '</' + tag + '>';

    // Überschriften

    } else if (/^#{1,3} /.test(line)) {
      const h = line.indexOf(' ') + 2;

      html +=
        `<h${h}>${noteInline(line.slice(h - 1))}</h${h}>`;

    // Trennlinie

    } else if (line === '---') {
      html += '<hr>';

    // Zitate

    } else if (line.startsWith('> ')) {
      html +=
        '<blockquote>' +
        noteInline(line.slice(2)) +
        '</blockquote>';

    // Normaler Text

    } else {
      html +=
        '<p>' +
        (noteInline(line) || '<br>') +
        '</p>';
    }
  }

  return image +
    '<div class="paper">' +
    html +
    '</div>';
}
// =========================================
// 4. LERNZETTELLISTE
// =========================================

function noteList() {
  const q = search.trim().toLowerCase();

  const list = data().notes
    .filter(n =>
      [
        n.title,
        n.subject,
        n.body,
        n.tags,
        n.topic
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
    .sort(
      (a, b) =>
        Number(!!b.star) - Number(!!a.star)
    );

  return list.map(n => `
    <article class="item stack">

      <div>
        ${pill(n.subject)}

        <strong>
          ${n.star ? '★ ' : ''}
          ${escape(n.title)}
        </strong>
      </div>

      <small>
        ${escape(
          [
            n.topic,
            n.tags,
            n.updated && dateLabel(n.updated)
          ].filter(Boolean).join(' · ')
        )}
      </small>

      <details>
        <summary>Lesen</summary>
        ${noteHTML(n)}
      </details>

      ${studyActions(n)}

      <div class="row">

        ${controls('notes', n)}

        ${button(
          'Kopieren',
          `data-note-copy="${escape(n.id)}"`
        )}

        ${isVisible('assistant')
          ? button(
              'Im Assistenten nutzen',
              `data-action="use-note" data-id="${escape(n.id)}"`,
              'secondary'
            )
          : ''}

      </div>

    </article>
  `).join('') ||

  empty(
    q
      ? 'Kein Treffer.'
      : 'Noch keine Lernzettel.'
  );
}

// =========================================
// 5. THEMENORDNER ERMITTELN
// =========================================

function noteTopics(name, selected) {
  const f = profile().school.find(
    x =>
      subjectKey(x.name) ===
      subjectKey(name || 'Allgemein')
  );

  const paths = new Map([
    ['', 'Hauptordner']
  ]);

  for (const t of f?.topics || []) {
    paths.set(
      t.id,
      paths.get(t.parent) + ' / ' + t.name
    );
  }

  return [...paths].map(
    ([key, label]) =>
      option(key, label, selected)
  ).join('');
}

// =========================================
// 6. EDITOR-OBERFLÄCHE
// =========================================

function notesScreen() {
  const n = editable('notes');

  return `
    <div class="notebook stack">

      <section
        class="panel stack"
        id="writing"
      >

        <div class="row between">

          <h2>
            ${n.id
              ? 'Lernzettel bearbeiten'
              : 'Neuer Lernzettel'}
          </h2>

          <div class="row">

            ${button(
              'Vollbild',
              'id="expand-note"'
            )}

            ${button(
              'Drucken / PDF',
              'id="print-note"'
            )}

          </div>

        </div>

        <form
          id="entry-form"
          data-type="notes"
        >

          ${input(
            'Titel',
            'title',
            n.title,
            'required maxlength="150"'
          )}

          <div class="columns">

            ${input(
              'Fach',
              'subject',
              n.subject,
              'maxlength="100"'
            )}

            <label>
              Ordner

              <select name="topicId">
                ${noteTopics(
                  n.subject,
                  n.topicId
                )}
              </select>
            </label>

            ${input(
              'Thema',
              'topic',
              n.topic,
              'maxlength="100"'
            )}

            ${input(
              'Tags',
              'tags',
              n.tags,
              'maxlength="180" placeholder="z. B. Prüfung, Kapitel 1"'
            )}

          </div>

          <div class="row">

            <label class="check">
              <input
                name="star"
                type="checkbox"
                ${n.star ? 'checked' : ''}
              >
              Favorit
            </label>

            <label class="check">
              <input
                name="formatted"
                type="checkbox"
                ${!n.id || n.format === 'study1'
                  ? 'checked'
                  : ''}
              >
              Formatierung auswerten
            </label>

          </div>

          <details>

            <summary>
              Abbildung hinzufügen oder ersetzen
            </summary>

            <label>
              Bild (JPEG, PNG oder WebP · bis 5 MB)

              <input
                type="file"
                id="note-file"
                accept="image/jpeg,image/png,image/webp"
              >
            </label>

            <input
              type="hidden"
              name="photo"
              value="${notePhoto(n.photo)}"
            >

            ${input(
              'Bildbeschreibung',
              'alt',
              n.alt,
              'maxlength="160"'
            )}

            ${button(
              'Bild entfernen',
              'id="drop-photo"'
            )}

            <small>
              Eine verkleinerte Abbildung pro Lernzettel.
              Sie wird beim Teilen mitgegeben.
            </small>

          </details>

          <div
            class="row note-tools"
            role="group"
            aria-label="Formatierung"
          >

            ${[
              'Zurück',
              'Wiederholen',
              'H1',
              'H2',
              'H3',
              'Fett',
              'Kursiv',
              'Unterstrichen',
              'Durchgestrichen',
              'Marker',
              'Liste',
              'Nummern',
              'Checkliste',
              'Erledigt',
              'Zitat',
              'Linie',
              'Tabelle',
              'Code',
              'Link',
              'Formel',
              'Hoch',
              'Tief',
              'Rot',
              'Blau',
              'Grün',
              'Violett',
              'Lesemodus'
            ].map(op =>
              button(
                op,
                `data-tool="${op}"`
              )
            ).join('')}

          </div>

          <small>
            Text markieren und Werkzeug wählen.
            Formatzeichen bleiben im Text sichtbar.
            Für Checklisten [ ] oder [x] verwenden.
            Strg/⌘ + S speichert.
          </small>

          <div class="paper-grid">

            <label>
              Inhalt

              <textarea
                name="body"
                required
                maxlength="20000"
                rows="14"
              >${escape(n.body)}</textarea>

            </label>

            <article
              id="proof"
              aria-label="Live-Vorschau"
            ></article>

          </div>

          <div class="row between">

            <small id="word-count"></small>

            <small
              id="draft-info"
              role="status"
            ></small>

          </div>

          <div class="row">

            ${submit('Lernzettel speichern')}

            ${button(
              'Entwurf verwerfen',
              'id="clear-draft"'
            )}

            ${n.id
              ? action('Schließen', 'cancel')
              : ''}

          </div>

          <div
            class="row"
            id="note-history"
          ></div>

        </form>

      </section>

      ${panel(`
        <h2>Deine Lernzettel</h2>

        <label>
          Suche in Titel, Fach, Thema, Tags und Inhalt

          <input
            id="search"
            type="search"
            value="${escape(search)}"
          >
        </label>

        <div
          class="stack"
          id="notes-list"
        >
          ${noteList()}
        </div>
      `)}

      ${
        Array.isArray(profile().noteTrash) &&
        profile().noteTrash.length

        ? panel(`
          <details>

            <summary>
              Papierkorb (${profile().noteTrash.length})
            </summary>

            ${profile().noteTrash.map(row => `
              <div class="row between">

                ${escape(row.title)}

                ${button(
                  'Wiederherstellen',
                  `data-trash-note="${escape(row.id)}"`
                )}

              </div>
            `).join('')}

          </details>
        `)

        : ''
      }

    </div>
  `;
}
// =========================================
// 7. ENTWURFSSPEICHER
// =========================================

function draftPrefix(key, pid) {
  return 'studypro:note:' +
    JSON.stringify([key, pid]) +
    ':';
}

// =========================================
// 8. EDITOR INITIALISIEREN
// =========================================

function initNotebook() {
  const form = $('entry-form');

  if (form?.dataset.type !== 'notes') return;

  const f = form.elements;
  const body = f.body;
  const n = editable('notes');

  const box = $('writing');
  const info = $('draft-info');

  const key = draftPrefix(
    storageKey,
    lastSnapshot === null
      ? '@new'
      : profile().id
  ) + (n.id ? 'id:' + n.id : 'new');

  // Aktuellen Formularinhalt auslesen

  const read = () => ({
    ...Object.fromEntries(new FormData(form)),
    star: f.star.checked,
    formatted: f.formatted.checked
  });

  // Formularinhalt wiederherstellen

  function fill(v) {
    for (const k of [
      'title',
      'subject',
      'topic',
      'tags',
      'body',
      'photo',
      'alt'
    ]) {
      f[k].value = v[k] || '';
    }

    f.star.checked = !!v.star;

    f.formatted.checked = !!v.formatted;

    f.topicId.innerHTML = noteTopics(
      f.subject.value,
      v.topicId
    );
  }

  // Live-Vorschau aktualisieren

  function preview() {
    const value = body.value;

    $('word-count').textContent =
      (value.match(/[\p{L}\p{N}]+/gu) || []).length +
      ' Wörter · ' +
      value.length +
      ' / 20.000 Zeichen';

    $('proof').innerHTML =
      '<h2>' +
      escape(f.title.value || 'Vorschau') +
      '</h2>' +

      '<small>' +
      escape(
        [
          f.subject.value,
          f.topic.value,
          f.tags.value
        ].filter(Boolean).join(' · ')
      ) +
      '</small>' +

      noteHTML({
        body: value,
        photo: f.photo.value,
        alt: f.alt.value,
        format: f.formatted.checked
          ? 'study1'
          : ''
      });
  }

  const initial = read();

  let pending = false;

  // Entwurf entfernen

  function clearDraft() {
    try {
      sessionStorage.removeItem(key);

      sessionStorage.removeItem(
        draftPrefix(storageKey, profile().id) +
        (n.id ? 'id:' + n.id : 'new')
      );
    } catch {}

    pending = false;
  }

  form.clearNoteDraft = clearDraft;

  // Gesicherten Entwurf laden

  try {
    const draft = JSON.parse(
      sessionStorage.getItem(key)
    );

    if (
      draft &&
      typeof draft.body === 'string' &&
      draft.body.length <= 20000
    ) {
      fill(draft);

      info.textContent =
        'Tab-Entwurf wiederhergestellt. Vor dem Speichern prüfen.';
    }

  } catch {
    info.textContent =
      'Entwurfsspeicher nicht verfügbar.';
  }

  // Rückgängig-Verlauf

  let history = [read()];

  let pos = 0;

  function changed(record = true) {
    const value = read();

    if (record) {
      history.splice(pos + 1);

      history.push(value);

      if (history.length > 100) {
        history.shift();
      }

      pos = history.length - 1;
    }

    preview();

    try {
      sessionStorage.setItem(
        key,
        JSON.stringify(value)
      );

      pending = false;

      info.textContent =
        'Entwurf in diesem Tab gesichert';

    } catch {
      pending = true;

      info.textContent =
        'Entwurf nicht gesichert. Bitte jetzt speichern oder Text kopieren.';
    }
  }

  // Eingaben überwachen

  form.addEventListener('input', e => {
    if (e.target.id === 'note-file') return;

    if (e.target === f.subject) {
      f.topicId.innerHTML = noteTopics(
        f.subject.value,
        f.topicId.value
      );
    }

    changed();
  });

  // =========================================
  // 9. BILDVERARBEITUNG
  // =========================================

  const picker = $('note-file');

  $('drop-photo').onclick = () => {
    f.photo.value = '';
    f.alt.value = '';
    picker.value = '';

    changed();
  };

  picker.onchange = async () => {
    const file = picker.files[0];

    if (!file) return;

    picker.value = '';

    if (
      file.size > 5242880 ||
      ![
        'image/jpeg',
        'image/png',
        'image/webp'
      ].includes(file.type)
    ) {
      return announce(
        'Bitte ein JPEG-, PNG- oder WebP-Bild bis 5 MB wählen.'
      );
    }

    const saveButton = form.querySelector(
      'button[type=submit]'
    );

    let bitmap;

    try {
      picker.disabled = true;
      saveButton.disabled = true;

      bitmap = await createImageBitmap(file);

      if (!form.isConnected) return;

      const canvas = document.createElement('canvas');

      const ctx = canvas.getContext('2d');

      for (const limit of [960, 640, 420, 280]) {
        const scale = Math.min(
          1,
          limit / Math.max(
            bitmap.width,
            bitmap.height
          )
        );

        canvas.width = Math.max(
          1,
          Math.round(bitmap.width * scale)
        );

        canvas.height = Math.max(
          1,
          Math.round(bitmap.height * scale)
        );

        ctx.fillStyle = 'white';

        ctx.fillRect(
          0,
          0,
          canvas.width,
          canvas.height
        );

        ctx.drawImage(
          bitmap,
          0,
          0,
          canvas.width,
          canvas.height
        );

        const result = notePhoto(
          canvas.toDataURL('image/jpeg', 0.72)
        );

        if (result) {
          f.photo.value = result;

          changed();

          return;
        }
      }

      announce(
        'Das Bild ist zu groß. Bitte einen kleineren Ausschnitt verwenden.'
      );

    } catch {
      if (form.isConnected) {
        announce('Bild konnte nicht geladen werden.');
      }

    } finally {
      bitmap?.close();

      picker.disabled = false;
      saveButton.disabled = false;
    }
  };
    // =========================================
  // 10. TASTENKÜRZEL
  // =========================================

  form.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey)) return;

    const k = e.key.toLowerCase();

    if (k === 's') {
      e.preventDefault();

      if (!picker.disabled) {
        form.requestSubmit();
      }
    }

    if (['b', 'i', 'z', 'y'].includes(k)) {
      e.preventDefault();

      tool(
        k === 'b'
          ? 'Fett'
          : k === 'i'
            ? 'Kursiv'
            : k === 'y' || e.shiftKey
              ? 'Wiederholen'
              : 'Zurück'
      );
    }
  });

  // =========================================
  // 11. WERKZEUGLEISTE
  // =========================================

  form.addEventListener('click', e => {
    const op = e.target
      .closest('[data-tool]')
      ?.dataset.tool;

    if (op) tool(op);
  });

  function tool(op) {
    // Rückgängig und Wiederholen

    if (
      op === 'Zurück' ||
      op === 'Wiederholen'
    ) {
      pos = Math.min(
        history.length - 1,
        Math.max(
          0,
          pos + (op === 'Zurück' ? -1 : 1)
        )
      );

      fill(history[pos]);

      changed(false);

      body.focus();

      return;
    }

    // Lesemodus

    if (op === 'Lesemodus') {
      const on = box.classList.toggle('reading');

      form.querySelector(
        '[data-tool="Lesemodus"]'
      ).textContent = on
        ? 'Bearbeiten'
        : 'Lesemodus';

      return;
    }

    const a = body.selectionStart;
    const b = body.selectionEnd;

    const selected = body.value.slice(a, b);

    let insert = selected || 'Text';

    // Formatierungszeichen

    const wrap = {
      Fett: '**',
      Kursiv: '*',
      Unterstrichen: '++',
      Durchgestrichen: '~~',
      Marker: '==',
      Formel: '$$',
      Hoch: '^^',
      Tief: ',,'
    };

    const prefix = {
      H1: '# ',
      H2: '## ',
      H3: '### ',
      Liste: '- ',
      Nummern: '1. ',
      Checkliste: '- [ ] ',
      Erledigt: '- [x] ',
      Zitat: '> '
    };

    if (wrap[op]) {
      insert = wrap[op] + insert + wrap[op];

    } else if (op === 'Link') {
      const url = prompt(
        'Webadresse mit https://'
      );

      if (!url) return;

      if (!/^https?:\/\/[^\s()]{1,1200}$/.test(url)) {
        return announce(
          'Bitte eine gültige Webadresse eingeben.'
        );
      }

      insert = '[' + insert + '](' + url + ')';

    } else if (
      prefix[op] ||
      ['Linie', 'Tabelle', 'Code'].includes(op)
    ) {
      if (op === 'Linie') {
        insert = '---';

      } else if (op === 'Tabelle') {
        insert =
          '|Begriff|Erklärung|\n|Beispiel|Text|';

      } else if (op === 'Code') {
        insert =
          '```\n' + insert + '\n```';

      } else {
        insert = insert
          .split('\n')
          .map(line => prefix[op] + line)
          .join('\n');
      }

      if (a && body.value[a - 1] !== '\n') {
        insert = '\n' + insert;
      }

      if (body.value[b] !== '\n') {
        insert += '\n';
      }

    } else {
      insert =
        '[' +
        op.toLowerCase() +
        ']' +
        insert +
        '[/]';
    }

    if (
      body.value.length -
      b +
      a +
      insert.length > 20000
    ) {
      return announce(
        'Maximal 20.000 Zeichen.'
      );
    }

    f.formatted.checked = true;

    body.setRangeText(
      insert,
      a,
      b,
      'end'
    );

    body.focus();

    changed();
  }

  // =========================================
  // 12. VOLLBILDMODUS
  // =========================================

  $('expand-note').onclick = () => {
    const full = box.classList.toggle(
      'note-full'
    );

    $('expand-note').textContent = full
      ? 'Vollbild verlassen'
      : 'Vollbild';
  };

  box.addEventListener('keydown', e => {
    if (
      e.key === 'Escape' &&
      box.classList.contains('note-full')
    ) {
      $('expand-note').click();
    }
  });

  // =========================================
  // 13. DRUCKEN UND PDF
  // =========================================

  $('print-note').onclick = () => {
    window.print();
  };

  // =========================================
  // 14. ENTWURF VERWERFEN
  // =========================================

  $('clear-draft').onclick = () => {
    if (!confirm(
      'Tab-Entwurf verwerfen und gespeicherten Stand anzeigen?'
    )) return;

    clearDraft();

    fill(initial);

    history = [initial];

    pos = 0;

    preview();

    info.textContent = 'Entwurf verworfen.';
  };

  // =========================================
  // 15. VERSIONSHISTORIE
  // =========================================

  if (Array.isArray(n.versions)) {
    n.versions.slice(0, 3).forEach((v, i) => {
      if (!v || typeof v.body !== 'string') {
        return;
      }

      const btn = document.createElement('button');

      btn.type = 'button';

      btn.className = 'button quiet';

      btn.textContent =
        'Textstand ' +
        (i + 1) +
        ' · ' +
        text(v.updated, 10);

      btn.onclick = () => {
        body.value = v.body.slice(0, 20000);

        f.formatted.checked =
          v.format === 'study1';

        changed();
      };

      $('note-history').append(btn);
    });
  }

  form.notePending = () => pending;

  preview();
}

// =========================================
// 16. SCHUTZ BEI SPEICHERFEHLERN
// =========================================

window.addEventListener('beforeunload', e => {
  if ($('entry-form')?.notePending?.()) {
    e.preventDefault();

    e.returnValue = '';
  }
});
// =========================================
// 17. KOPIEREN UND PAPIERKORB
// =========================================

$('view').addEventListener('click', e => {
  const key = e.target
    .closest('button')
    ?.dataset.noteCopy;

  const restore = e.target
    .closest('button')
    ?.dataset.trashNote;

  // Lernzettel wiederherstellen

  if (restore && page === 'notes') {
    const row = profile().noteTrash?.find(
      n => n.id === restore
    );

    if (!row) return;

    if (save(
      (_, p) => {
        const copy = {
          ...row
        };

        if (
          p.data.notes.some(
            n => n.id === copy.id
          )
        ) {
          copy.id = id();
        }

        p.data.notes.unshift(copy);

        p.noteTrash = p.noteTrash.filter(
          n => n.id !== restore
        );
      },

      'Lernzettel wiederhergestellt.'
    )) {
      render();
    }

    return;
  }

  // Lernzettel duplizieren

  if (!key || page !== 'notes') return;

  if (save(
    (_, p) => {
      const source = p.data.notes.find(
        x => x.id === key
      );

      if (!source) throw Error();

      p.data.notes.unshift({
        ...source,

        id: id(),

        title: text(
          'Kopie · ' + source.title,
          150
        ),

        created: today(),

        updated: today(),

        versions: [],

        star: false
      });
    },

    'Kopie erstellt.'
  )) {
    $('notes-list').innerHTML = noteList();
  }
});
// =========================================
// 18. INTELLIGENTE VERKNÜPFUNGEN
// =========================================

function studyActions(n) {
  const options = [
    ['cards', 'Karteikarte', 'cards'],

    ['quizzes', 'Quizfrage', 'quiz'],

    ['notes', 'Zusammenfassung', 'notes'],

    ['tasks', 'Lerntermin', 'planner'],

    ['exam', 'Klassenarbeit', 'planner']
  ];

  return `
    <details>

      <summary>
        Aus Lernzettel erstellen
      </summary>

      <div class="row">

        ${options
          .filter(o => isVisible(o[2]))
          .map(([k, label]) =>
            button(
              label,
              `data-derive="${k}" data-origin="${escape(n.id)}"`
            )
          ).join('')}

      </div>

    </details>
  `;
}

// =========================================
// 19. VORSCHLÄGE ERZEUGEN
// =========================================

$('view').addEventListener('click', event => {
  const btn = event.target.closest(
    '[data-derive]'
  );

  if (!btn || page !== 'notes') return;

  const n = getEntry(
    'notes',
    btn.dataset.origin
  );

  if (!n) return;

  const kind = btn.dataset.derive;

  const type = kind === 'exam'
    ? 'tasks'
    : kind;

  // Text in einzelne Sätze zerlegen

  const source = n.body
    .split(/\n+|(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(Boolean);

  const line = source.find(
    s =>
      s.length <= 450 &&
      /\p{L}{5}/u.test(s)
  ) || source[0] || '';

  // Fachbegriffe ermitteln

  const terms = [
    ...new Set(
      line.match(/\p{L}{4,}/gu) || []
    )
  ].sort(
    (a, b) => b.length - a.length
  );

  const gap = terms[0]
    ? line.replace(terms[0], '___')
    : '';

  // Vorschaufenster erstellen

  const d = document.createElement('dialog');

  d.className = 'study-dialog';

  const field = (
    title,
    key,
    val,
    max = 500
  ) => input(
    title,
    key,
    text(val || '', max),
    'required maxlength="' + max + '"'
  );

  let fields;

  // Karteikarte

  if (type === 'cards') {
    fields =
      field(
        'Vorderseite',
        'front',
        gap || n.title
      ) +

      field(
        'Rückseite',
        'back',
        terms[0] || line
      );

  // Quizfrage

  } else if (type === 'quizzes') {
    fields =
      field('Frage', 'question', gap) +

      [0, 1, 2, 3].map(i =>
        field(
          i
            ? 'Falsche Antwort ' + i
            : 'Richtige Antwort',

          'opt' + i,

          terms[i]
        )
      ).join('');

  // Lerntermin und Klassenarbeit

  } else if (type === 'tasks') {
    fields =
      field(
        'Aufgabe',
        'title',

        (
          kind === 'exam'
            ? 'Klassenarbeit · '
            : 'Lernen · '
        ) + n.title,

        150
      ) +

      input(
        'Termin',
        'date',
        today(),
        'type="date" required'
      );

  // Zusammenfassung

  } else {
    fields =
      field(
        'Titel',
        'title',
        'Kurzfassung · ' + n.title,
        150
      ) +

      `
        <label>
          Auszug bearbeiten

          <textarea
            name="body"
            rows="8"
            required
            maxlength="20000"
          >${escape(
            source.slice(0, 4).join('\n')
          )}</textarea>

        </label>
      `;
  }

  // Bearbeitbare Vorschau anzeigen

  d.innerHTML = `
    <form class="stack">

      <h2>Vorschlag prüfen</h2>

      <p>
        ${escape(n.subject)}
        ·
        ${escape(n.title)}
      </p>

      ${fields}

      <small role="alert"></small>

      <div class="row">

        ${submit('Geprüft speichern')}

        ${button(
          'Abbrechen',
          'data-close-study'
        )}

      </div>

    </form>
  `;

  $('view').append(d);

  d.onclose = () => d.remove();

  d.querySelector(
    '[data-close-study]'
  ).onclick = () => d.close();

  // Bestätigten Vorschlag speichern

  d.querySelector('form').onsubmit = e => {
    e.preventDefault();

    e.stopPropagation();

    const v = Object.fromEntries(
      new FormData(e.target)
    );

    if (type === 'quizzes') {
      v.options = [
        v.opt0,
        v.opt1,
        v.opt2,
        v.opt3
      ];

      v.correct = Math.floor(
        Math.random() * 4
      );

      [
        v.options[0],
        v.options[v.correct]
      ] = [
        v.options[v.correct],
        v.options[0]
      ];
    }

    const row = cleanEntry(type, {
      ...v,

      subject: n.subject,

      id: id(),

      deck: n.title
    });

    if (!row) {
      d.querySelector(
        '[role=alert]'
      ).textContent =
        'Prüfe alle Felder. Quizantworten müssen unterschiedlich sein.';

      return;
    }

    if (
      !d.isConnected ||
      getEntry('notes', n.id) !== n
    ) {
      return d.close();
    }

    if (type === 'tasks') {
      row.noteId = n.id;
    }

    if (type === 'notes') {
      Object.assign(row, {
        created: today(),
        updated: today(),
        topicId: n.topicId || ''
      });
    }

    if (save(
      (_, p) => p.data[type].unshift(row),

      'Gespeichert.'
    )) {
      d.close();

      $('notes-list').innerHTML = noteList();
    }
  };

  d.showModal();
});
// =========================================
// STUDYPRO – KARTENFILTER
// =========================================

let selectedDeck = '';

let cardQuery = '';
// =========================================
// STUDYPRO – ERWEITERTER KARTEIKARTEN-EDITOR
// SCHRITT 20.6
// =========================================

// =========================================
// 1. TEXT UND FORMATIERUNGEN VERARBEITEN
// =========================================

function faceText(c, side, html = false) {

  const raw = c[side] || '';

  // Alte Karten weiterhin als Klartext anzeigen

  if (!c[side + 'Rich']) {

    return html ? escape(raw) : raw;

  }

  // Unterstützte Formatierungen

  const tags = {

    '**': 'strong',

    '*': 'em',

    '==': 'mark',

    '++': 'u',

    '^^': 'sup',

    ',,': 'sub',

    '$$': 'var'

  };

  // HTML-Eingaben absichern

  const s = html ? escape(raw) : raw;

  return s.replace(

    /(\*\*|==|\+\+|\^\^|,,|\$\$|\*)(.+?)\1/g,

    (_, k, v) => {

      // Klartext für Vorlesen und Antwortvergleich

      if (!html) {

        return k === '^^'

          ? '^(' + v + ')'

          : k === ',,'

            ? '_(' + v + ')'

            : v;

      }

      // =====================================
      // MATHEMATISCHE FORMELN
      // =====================================

      if (k === '$$') {

        const parts = v.split('/');

        // Brüche als MathML darstellen

        if (

          parts.length === 2 &&

          parts.every(x => x.trim())

        ) {

          return (

            '<math>' +

              '<mfrac>' +

                '<mtext>' +

                  parts[0] +

                '</mtext>' +

                '<mtext>' +

                  parts[1] +

                '</mtext>' +

              '</mfrac>' +

            '</math>'

          );

        }

        // Quadratwurzeln darstellen

        if (v.startsWith('√')) {

          return (

            '<math>' +

              '<msqrt>' +

                '<mtext>' +

                  v.slice(1) +

                '</mtext>' +

              '</msqrt>' +

            '</math>'

          );

        }

      }

      // Normale Formatierung

      return (

        '<' + tags[k] + '>' +

        v +

        '</' + tags[k] + '>'

      );

    }

  );

}

// =========================================
// 2. VOLLSTÄNDIGE KARTENSEITE DARSTELLEN
// =========================================

function cardFace(c, side) {

  // Bestehende Bildvalidierung weiterverwenden

  const src = notePhoto(

    c[side + 'Photo']

  );

  return faceText(c, side, true) + (

    src

      ? `<img

           class="note-photo"

           loading="lazy"

           src="${src}"

           alt="${escape(c[side + 'Alt'])}"

         >`

      : ''

  );

}
// =========================================
// 3. KARTEIKARTEN-EDITOR INITIALISIEREN
// =========================================

function initCardEditor() {

  const form = $('entry-form');

  const card = editable('cards');

  const submitter = form.querySelector(

    '[type=submit]'

  );

  // Anzahl laufender Bildverarbeitungen

  let busy = 0;

  // Vorderseite und Rückseite vorbereiten

  for (const side of ['front', 'back']) {

    const field = form.elements[side];

    const box = document.createElement('div');

    box.className = 'stack card-tools';

    // =====================================
    // FORMATIERUNGSWERKZEUGE
    // =====================================

    const tools = {

      'Fett': '**',

      'Kursiv': '*',

      'Markieren': '==',

      'Unterstreichen': '++',

      'Hoch': '^^',

      'Tief': ',,',

      'Formel': '$$',

      '√': '',

      'π': '',

      '±': '',

      '×': '',

      '≤': '',

      '≥': ''

    };

    // =====================================
    // WERKZEUGLEISTE ERSTELLEN
    // =====================================

    box.innerHTML = `

      <div class="row">

        ${Object.keys(tools).map(k =>

          button(

            k,

            'data-fmt="' + k + '"'

          )

        ).join('')}

      </div>

      <label class="check">

        <input

          type="checkbox"

          name="${side}Rich"

          ${card[side + 'Rich']

            ? 'checked'

            : ''}

        >

        Formatierung anzeigen

      </label>

      <input

        type="hidden"

        name="${side}Photo"

        value="${notePhoto(

          card[side + 'Photo']

        )}"

      >

      <details>

        <summary>

          Bild hinzufügen oder ersetzen

        </summary>

        <label>

          JPEG, PNG oder WebP bis 5 MB

          <input

            type="file"

            accept="image/jpeg,image/png,image/webp"

          >

        </label>

        ${input(

          'Bildbeschreibung',

          side + 'Alt',

          card[side + 'Alt'],

          'maxlength="160"'

        )}

        ${button(

          'Bild entfernen',

          'data-drop'

        )}

        <small>

          Bilder werden mit der Karte exportiert.

        </small>

      </details>

      <small role="status">

        Vorschau

      </small>

      <div class="pre"></div>

    `;

    // Werkzeugleiste unter den Sprachzeichen einfügen

    $('keys-' + side).after(box);

    // =====================================
    // FORMULARFELDER VERKNÜPFEN
    // =====================================

    const photo =

      form.elements[side + 'Photo'];

    const rich =

      form.elements[side + 'Rich'];

    const alt =

      form.elements[side + 'Alt'];

    const file = box.querySelector(

      '[type=file]'

    );

    const drop = box.querySelector(

      '[data-drop]'

    );

    const status = box.querySelector(

      '[role=status]'

    );
        // =====================================
    // 4. LIVE-VORSCHAU
    // =====================================

    function preview() {

      box.lastElementChild.innerHTML = cardFace(

        {

          [side]: field.value,

          [side + 'Rich']: rich.checked,

          [side + 'Photo']: photo.value,

          [side + 'Alt']: alt.value

        },

        side

      );

    }

    // Änderungen automatisch erkennen

    for (const el of [field, rich, alt]) {

      el.addEventListener(

        'input',

        preview

      );

    }

    // Erste Vorschau erstellen

    preview();

    // =====================================
    // 5. FORMATIERUNGSBUTTONS
    // =====================================

    box.onclick = e => {

      const key = e.target

        .closest('[data-fmt]')

        ?.dataset.fmt;

      if (!key) return;

      const a = field.selectionStart;

      const b = field.selectionEnd;

      const wrap = tools[key];

      // Markierten Text formatieren oder
      // mathematisches Zeichen einfügen

      const value = wrap

        ? wrap +

          (field.value.slice(a, b) || 'Text') +

          wrap

        : key;

      // Maximale Textlänge berücksichtigen

      if (

        field.value.length -

        b +

        a +

        value.length >

        field.maxLength

      ) {

        return announce(

          'Text zu lang.'

        );

      }

      // Formatierung automatisch aktivieren

      if (wrap) {

        rich.checked = true;

      }

      // Text einsetzen

      field.setRangeText(

        value,

        a,

        b,

        'end'

      );

      field.focus();

      preview();

    };

    // =====================================
    // 6. BILD ENTFERNEN
    // =====================================

    drop.onclick = () => {

      photo.value = '';

      alt.value = '';

      status.textContent = 'Bild entfernt';

      preview();

    };
        // =====================================
    // 7. BILDVERARBEITUNG
    // =====================================

    file.onchange = async () => {

      const img = file.files[0];

      file.value = '';

      if (!img) return;

      // Dateigröße und Dateityp überprüfen

      if (

        img.size > 5242880 ||

        ![

          'image/jpeg',

          'image/png',

          'image/webp'

        ].includes(img.type)

      ) {

        status.textContent =

          'Bitte JPEG, PNG oder WebP bis 5 MB auswählen.';

        return;

      }

      let bitmap;

      busy++;

      // Speichern während der Verarbeitung sperren

      file.disabled = true;

      drop.disabled = true;

      submitter.disabled = true;

      status.textContent =

        'Bild wird verkleinert …';

      try {

        bitmap = await createImageBitmap(img);

        // Wurde die Ansicht bereits verlassen?

        if (!form.isConnected) return;

        const canvas =

          document.createElement('canvas');

        const ctx = canvas.getContext('2d');

        // ===================================
        // AUTOMATISCHE BILDKOMPRIMIERUNG
        // ===================================

        for (const size of [

          900,

          640,

          420,

          280

        ]) {

          const scale = Math.min(

            1,

            size / Math.max(

              bitmap.width,

              bitmap.height

            )

          );

          canvas.width = Math.max(

            1,

            Math.round(bitmap.width * scale)

          );

          canvas.height = Math.max(

            1,

            Math.round(bitmap.height * scale)

          );

          // Transparente Bereiche weiß hinterlegen

          ctx.fillStyle = 'white';

          ctx.fillRect(

            0,

            0,

            canvas.width,

            canvas.height

          );

          ctx.drawImage(

            bitmap,

            0,

            0,

            canvas.width,

            canvas.height

          );

          // JPEG mit reduzierter Dateigröße

          const jpeg = notePhoto(

            canvas.toDataURL(

              'image/jpeg',

              0.72

            )

          );

          // Erfolgreich komprimiertes Bild übernehmen

          if (jpeg) {

            photo.value = jpeg;

            status.textContent =

              'Bild übernommen. Beschreibung prüfen.';

            preview();

            return;

          }

        }

        status.textContent =

          'Bitte einen kleineren Bildausschnitt wählen.';

      } catch {

        status.textContent =

          'Das Bild konnte nicht geladen werden.';

      } finally {

        // Ressourcen freigeben

        bitmap?.close();

        file.disabled = false;

        drop.disabled = false;

        // Erst nach Abschluss beider Seiten
        // darf wieder gespeichert werden

        submitter.disabled = --busy > 0;

      }

    };

  }

}
// =========================================
// STUDYPRO – LERNVERLAUF UND PROGNOSE
// SCHRITT 20.7
// =========================================

// =========================================
// 1. WOCHENSTATISTIK ERSTELLEN
// =========================================

function cardWeek(pool) {

  // Nur die ausgewählten Karten berücksichtigen

  const ids = new Set(

    pool.map(

      c => 'card:' + c.id

    )

  );

  // Nächste Wiederholungstermine sammeln

  const due = pool.map(

    c => reviewOf(c).due

  ).filter(Boolean);

  // =====================================
  // 2. DIAGRAMMBALKEN ERSTELLEN
  // =====================================

  function bars(future) {

    return Array.from(

      { length: 7 },

      (_, i) => {

        const day = new Date();

        day.setHours(12, 0, 0, 0);

        // Vergangene oder kommende sieben Tage

        day.setDate(

          day.getDate() +

          (future ? i + 1 : i - 6)

        );

        const key = day.toLocaleDateString(

          'sv-SE'

        );

        // Anzahl der Karten am jeweiligen Tag

        const n = future

          ? due.filter(

              t =>

                new Date(t).toLocaleDateString(

                  'sv-SE'

                ) === key

            ).length

          : (

              profile().progress.days[key]

                ?.actions || []

            ).filter(

              a => ids.has(a)

            ).length;

        // Balken und Zahlenwert anzeigen

        return `

          <label>

            ${day.toLocaleDateString(

              'de-DE',

              {

                day: '2-digit',

                month: '2-digit'

              }

            )}

            <progress

              max="${pool.length}"

              value="${n}"

            ></progress>

            ${n}

          </label>

        `;

      }

    ).join('');

  }

  // =====================================
  // 3. STATISTIKBEREICH
  // =====================================

  return `

    <details>

      <summary>

        Lernverlauf und Prognose

      </summary>

      <h3>

        Geübte Karten pro Tag

      </h3>

      ${bars(false)}

      <h3>

        Nächste Fälligkeiten ab morgen

      </h3>

      ${bars(true)}

    </details>

  `;

}
// =========================================
// 4. INTELLIGENTE PRÜFUNGSVORBEREITUNG
// =========================================

function examCards(pool, date) {

  // Verbleibende Kalendertage einschließlich
  // des heutigen Tages und Prüfungstages

  const days = 1 + (

    Date.parse(date) -

    Date.parse(today())

  ) / 86400000;

  // Ungültige Termine abfangen

  if (

    !Number.isInteger(days) ||

    days < 1

  ) {

    return [];

  }

  // =====================================
  // 5. PRIORITÄTEN BERECHNEN
  // =====================================

  const rank = c => {

    const r = reviewOf(c);

    // Priorität 0 – bereits fällige Karten

    if (

      r.last &&

      r.due <= Date.now()

    ) {

      return 0;

    }

    // Bereits heute erfolgreich bearbeitete
    // Karten zunächst zurückstellen

    if (

      r.last &&

      new Date(r.last).toLocaleDateString(

        'sv-SE'

      ) === today()

    ) {

      return 4;

    }

    // Priorität 1 – schwierige Karten

    if (r.difficulty >= 2) {

      return 1;

    }

    // Priorität 2 – neue Karten
    // Priorität 3 – bekannte Karten

    return r.last ? 3 : 2;

  };

  // =====================================
  // 6. KARTEN SORTIEREN
  // =====================================

  const rest = pool

    .filter(

      c => rank(c) < 4

    )

    .sort(

      (a, b) =>

        rank(a) - rank(b) ||

        reviewOf(a).last - reviewOf(b).last

    );

  // =====================================
  // 7. DRINGENDE KARTEN ERMITTELN
  // =====================================

  const urgent = rest.filter(

    c => rank(c) < 2

  ).length;

  // =====================================
  // 8. TAGESZIEL BERECHNEN
  // =====================================

  const target = Math.ceil(

    pool.length / days

  );

  // =====================================
  // 9. HEUTIGE LERNRUNDE ZUSAMMENSTELLEN
  // =====================================

  return rest.slice(

    0,

    Math.max(

      urgent,

      target - (pool.length - rest.length)

    )

  );

}

// Eindeutige Zuordnung von Fach und Set

function deckKey(card) {

  return JSON.stringify([

    card.subject,

    card.deck || 'Ohne Set'

  ]);

}


// Karten nach Fach, Set und Suche filtern

function filteredCards() {

  const query = cardQuery
    .trim()
    .toLowerCase();

  return data().cards.filter(card =>

    (
      !subjectFilter ||
      card.subject === subjectFilter
    )

    &&

    (
      !selectedDeck ||
      deckKey(card) === selectedDeck
    )

    &&

    [

      card.subject,

      card.deck || 'Ohne Set',

      card.front,

      card.back

    ].some(value =>

      value.toLowerCase().includes(query)

    )

  );

}
// =========================================
// STUDYPRO – KARTEIKARTEN-LERNANSICHT
// =========================================
// =========================================
// STUDYPRO – INTELLIGENTES KARTEIKARTENSYSTEM
// SCHRITT 20 – SPACED REPETITION
// =========================================

// =========================================
// 1. LERNFORTSCHRITT AUSLESEN
// =========================================
// =========================================
// STUDYPRO – INTELLIGENTE LERNMODI
// SCHRITT 20.4
// =========================================

// =========================================
// 1. ZENTRALE KARTEIKARTENBEWERTUNG
// =========================================
function gradeCard(

  card,

  grade,

  now = Date.now(),

  cardStart

) {

  // Nur gültige Bewertungen zulassen

  if (![0, 1, 2, 3].includes(grade)) {
    return false;
  }

  // Bisherigen Lernfortschritt laden

  const r = reviewOf(card);

  // Bisheriges Intervall in Tagen

  const days = Math.min(

    365,

    r.minutes / 1440

  );

  // Überfälligkeit berücksichtigen

  const late = Math.min(

    days,

    Math.max(

      0,

      now - r.due

    ) / 86400000

  );

  // =========================================
  // 2. NEUES INTERVALL BERECHNEN
  // =========================================

  const minutes = grade === 0

    ? 10

    : 1440 * Math.min(

        365,

        Math.max(

          [0, 1, 3, 7][grade],

          Math.round(

            (days + late / 4) *

            [0, 1.2, 2, 3][grade]

          )

        )

      );

  // =========================================
  // 3. LERNFORTSCHRITT SPEICHERN
  // =========================================

  return save(

    (_, p) => {

      const row = p.data.cards.find(

        x => x.id === card.id

      );

      if (!row) throw Error();
      // Persönliche Kartenlernzeit speichern

      StudyStats.card(

        p,

        row,

        cardStart

      );
      // Richtige Antworten

      const right =

        r.right + Number(grade > 0);

      // Falsche Antworten

      const wrong =

        r.wrong + Number(grade === 0);

      row.review = {

        right,

        wrong,

        // Gesamtanzahl der Wiederholungen

        count: right + wrong,

        // Letzte Wiederholung

        last: now,

        // Erster Lerntag der Karte

        firstDay: r.last

          ? r.firstDay || ''

          : today(),

        // Nächste Wiederholung

        due: now + minutes * 60000,

        // Intervall

        minutes,

        // Schwierigkeitsgrad

        difficulty: 3 - grade,

        // Lernphase

        status: grade === 0

          ? 'relearning'

          : minutes >= 10080

            ? 'review'

            : 'learning'

      };

    },

    'Bewertung gespeichert.',

    // Einmalige XP-Vergabe pro Karte und Tag

    'card:' + card.id

  );

}
// =========================================
// 4. PROFESSIONELLE KARTEIKARTEN-LERNRUNDE
// =========================================

function cardRound() {

  // Aktuelle Fach-, Stapel- und Suchfilter übernehmen

   const pool = filteredCards().map(card => ({

    ...card,

    // Originalkarte für die visuelle Darstellung

    original: card,

    // Text ohne Formatierungszeichen
    // für Vergleich und Multiple Choice

    front: faceText(card, 'front'),

    back: faceText(card, 'back')

  }));

  if (!pool.length) {

    return announce(

      'Bitte zuerst Karten auswählen.'

    );

  }

  // Dialogfenster erstellen

  const d = document.createElement('dialog');

  d.className = 'study-dialog';

  d.style.overflowWrap = 'anywhere';

  d.setAttribute(

    'aria-label',

    'Kartenrunde'

  );

  $('view').append(d);

  // =========================================
  // 5. KARTENSTATISTIKEN
  // =========================================

  const stats = pool.map(reviewOf);

  const now = Date.now();

  // Fällige Karten

  const due = r =>

    r.last > 0 && r.due <= now;

  // Schwierige Karten

  const hard = r =>

    r.difficulty >= 2;

  // Heute bereits neu gelernte Karten

  const used = data().cards.filter(

    c => reviewOf(c).firstDay === today()

  ).length;

  // Hilfsfunktion zum Zählen

  const count = test =>

    stats.filter(test).length;

  // Richtige Antworten

  const right = stats.reduce(

    (s, r) => s + r.right,

    0

  );

  // Gesamtanzahl aller Bewertungen

  const total = right + stats.reduce(

    (s, r) => s + r.wrong,

    0

  );

  // Tageslimit für neue Karten

  const quota = Math.max(

    0,

    (profile().cardLimit ?? 10) - used
  );

  // =========================================
  // 6. HILFSFUNKTIONEN
  // =========================================

  const b = (label, key) => button(

    label,

    'data-round="' + key + '"'

  );

  // Freitextantworten vereinheitlichen

  const norm = s =>

    s.normalize('NFC')

      .trim()

      .replace(/\s+/g, ' ')

      .toLowerCase();

  // Zufällige Reihenfolge

  function mix(a) {

    for (let i = a.length - 1; i > 0; i--) {

      const j = Math.floor(

        Math.random() * (i + 1)

      );

      [a[i], a[j]] = [a[j], a[i]];

    }

    return a;

  }

  // =========================================
  // 7. AUSWAHLFENSTER
  // =========================================

  d.innerHTML = `

    <form class="stack">

      <h2>Kartenrunde</h2>

      <small>

        Neu: ${count(r => !r.last)}

        · Geübt: ${count(r => r.last)}

        · Fällig: ${count(due)}

        · Schwierig: ${count(hard)}

      </small>

      <small>

        Erfolgsquote:

        ${total

          ? Math.round(100 * right / total) + ' %'

          : '–'}

        · In den nächsten 24 Stunden fällig:

        ${count(

          r =>

            r.due > now &&

            r.due <= now + 86400000

        )}

      </small>
      ${cardWeek(pool)}

      <label>

        Neue Karten pro Tag

        <input

          type="number"

          min="0"

          max="100"

          required

          name="daily"

          value="${escape(profile().cardLimit ?? 10)}"

        >

      </label>
      <label>

        Auswahl

        <select name="scope">

          <option value="plan">

            Fällige und neue Karten

          </option>

          <option value="due">

            Nur fällige Karten

          </option>

          <option value="hard">

            Nur schwierige Karten

          </option>

          <option value="all">

            Alle ausgewählten Karten

          </option>
          <option value="exam">

            Prüfungsvorbereitung

          </option>
        </select>

      </label>

      <small>

        Heute noch ${quota} neue Karten im Tagesplan.
        <span id="quota-info">

          Heute noch ${quota} neue Karten im Tagesplan.

        </span>

        Das Limit gilt nur für den Tagesplan.

      </small>

      <label id="exam-field" hidden>

        Prüfungstag

        <input

          type="date"

          name="examDate"

          min="${today()}"

          value="${escape(profile().cardExam || '')}"

        >

      </label>

      <small>

        Am Prüfungstag werden alle heute noch
        nicht geübten Karten angeboten.
      </small>

      <label>

        Antwort

        <select name="mode">

          <option value="flip">

            Umdrehen

          </option>

          <option value="text">

            Freitext

          </option>

          <option value="choice">

            Multiple Choice

          </option>

        </select>

      </label>

      <label class="check">

        <input

          type="checkbox"

          name="reverse"

        >

        Rückseite zuerst

      </label>

      <label class="check">

        <input

          type="checkbox"

          name="random"

        >

        Zufällige Reihenfolge

      </label>

      <small role="alert"></small>

      <div class="row">

        ${submit('Starten')}

        ${b('Abbrechen', 'close')}

      </div>

    </form>

  `;
    // =========================================
  // 8. LERNRUNDE VORBEREITEN
  // =========================================

  let queue;

  let mode;

  let front;

  let back;

  let start;
  // Startzeit der einzelnen Karte

  let cardStart;
  let xp;

  let options;

  let shown;

  let index = 0;

  let hits = 0;

  const form = d.querySelector('form');
  // =========================================
  // LERNPLAN-EINSTELLUNGEN INITIALISIEREN
  // =========================================

  const fields = form.elements;

  // Tageslimit live aktualisieren

  fields.daily.oninput = () => {

    d.querySelector(

      '#quota-info'

    ).textContent =

      'Heute noch ' +

      Math.max(

        0,

        Number(fields.daily.value) - used

      ) +

      ' neue Karten im Tagesplan.';

  };

  // Prüfungsdatum nur im Prüfungsmodus anzeigen

  fields.scope.onchange = () => {

    const exam =

      fields.scope.value === 'exam';

    d.querySelector(

      '#exam-field'

    ).hidden = !exam;

    fields.examDate.disabled = !exam;

    fields.examDate.required = exam;

  };

  // Anfangszustand herstellen

  fields.scope.onchange();
  form.onsubmit = e => {

    e.preventDefault();

    e.stopPropagation();

    const f = form.elements;

    const scope = f.scope.value;
    // =========================================
    // PERSÖNLICHEN LERNPLAN SPEICHERN
    // =========================================

    const limit = Number(f.daily.value);

    const date = scope === 'exam'

      ? f.examDate.value

      : profile().cardExam;

    // Nur bei tatsächlichen Änderungen speichern

    if (

      limit !== (profile().cardLimit ?? 10) ||

      date !== profile().cardExam

    ) {

      if (!save(

        (_, p) => {

          p.cardLimit = limit;

          p.cardExam = date;

        },

        'Lernplan gespeichert.'

      )) {

        form.querySelector(

          '[role=alert]'

        ).textContent =

          'Speichern fehlgeschlagen.';

        return;

      }

    }
    // Passende Karten auswählen

    const pick = fn =>

      pool.filter(

        c => fn(reviewOf(c))

      );

    // =========================================
    // 9. KARTENAUSWAHL FESTLEGEN
    // =========================================
    
    queue = scope === 'exam'

      ? examCards(pool, date)

      : scope === 'plan'
      ? [

          ...pick(due),

          ...pick(

            r => !r.last

               ).slice(

            0,

            Math.max(0, limit - used)

          )
        ]

      : scope === 'all'

        ? [...pool]

        : pick(

            scope === 'due'

              ? due

              : hard

          );

    // Keine passenden Karten vorhanden

    if (!queue.length) {

      form.querySelector(

        'small[role=alert]'

      ).textContent =

          scope === 'exam'

          ? 'Heutiges Prüfungsziel erreicht.'

          : 'Keine passenden Karten.';

      return;

    }

    // Zufällige Reihenfolge aktivieren

    if (f.random.checked) {

      mix(queue);

    }

    // Lernmodus festlegen

    mode = f.mode.value;

    // Kartenrichtung festlegen

    front = f.reverse.checked

      ? 'back'

      : 'front';

    back = f.reverse.checked

      ? 'front'

      : 'back';

    // Lernzeit starten

    start = Date.now();

    // Aktuelle Erfahrungspunkte merken

    xp = profile().progress.xp;

    // Erste Karte anzeigen

    show();

  };
    // =========================================
  // 10. KARTE ANZEIGEN
  // =========================================

  function show() {
    // Zeitmessung für die aktuelle Karte starten

    cardStart = StudyStats.time('cards');
    shown = false;

    const c = queue[index];

    let input = b(

      'Lösung anzeigen',

      'show'

    );

    // =========================================
    // 11. MULTIPLE-CHOICE-MODUS
    // =========================================

    if (mode === 'choice') {

      const wrong = new Map();

      // Falsche Antwortmöglichkeiten sammeln

      for (const x of pool) {

        if (

          norm(x[front]) !== norm(c[front]) &&

          norm(x[back]) !== norm(c[back])

        ) {

          wrong.set(

            norm(x[back]),

            x[back]

          );

        }

      }

      // Richtige Antwort und bis zu drei
      // unterschiedliche falsche Antworten

      options = mix([

        c[back],

        ...mix(

          [...wrong.values()]

        ).slice(0, 3)

      ]);

      // Antwortbuttons erzeugen

      if (options.length > 1) {

        input = options.map(

          (v, i) => b(

            v,

            'opt' + i

          )

        ).join('');

      }

    }

    // =========================================
    // 12. FREITEXTMODUS
    // =========================================

    if (

      mode === 'text' ||

      (

        mode === 'choice' &&

        options.length < 2

      )

    ) {

      input = `

        <form class="stack">

          <label>

            Deine Antwort

            <textarea

              required

              name="answer"

            ></textarea>

          </label>

          ${submit('Prüfen')}

        </form>

      `;

    }

    // =========================================
    // 13. LERNKARTE DARSTELLEN
    // =========================================

    d.innerHTML = `

      <div class="stack">

        <small>

          ${index + 1} von ${queue.length}

        </small>

        <h3 class="pre">

                 ${cardFace(

            c.original,

            front

          )}
        </h3>

        <div

          class="stack"

          id="round-answer"

        >

          ${input}

        </div>

        ${b(

          'Runde beenden',

          'end'

        )}

      </div>

    `;

    // Freitextantwort überprüfen

    const answer = d.querySelector('form');

    if (answer) {

      answer.onsubmit = e => {

        e.preventDefault();

        e.stopPropagation();

        reveal(

          answer.elements.answer.value

        );

      };

    }

    // Fokus setzen

    d.querySelector(

      'textarea,button'

    )?.focus();

  }
    // =========================================
  // 14. ANTWORT ÜBERPRÜFEN
  // =========================================

  function reveal(value) {

    // Doppelte Auswertung verhindern

    if (shown) return;

    shown = true;

    const solution = queue[index][back];

    // Antwort vergleichen

    const match = value === undefined

      ? 'Selbst bewerten'

      : norm(value) === norm(solution)

        ? 'Treffer'

        : 'Abweichung – bitte vergleichen';

    // =========================================
    // 15. LÖSUNG UND BEWERTUNG ANZEIGEN
    // =========================================

    d.querySelector(

      '#round-answer'

    ).innerHTML = `

      <strong>

        ${match}

      </strong>

      <p class="pre">

          ${cardFace(

          queue[index].original,

          back

        )}

      </p>

      <div class="row">

        ${[

          'Falsch',

          'Schwer',

          'Gut',

          'Einfach'

        ].map(

          (v, i) => b(

            v,

            'g' + i

          )

        ).join('')}

      </div>

      <small role="alert"></small>

    `;

    d.querySelector(

      '[data-round="g0"]'

    ).focus();

  }
    // =========================================
  // 16. LERNRUNDE ABSCHLIESSEN
  // =========================================

  function finish() {

    // Lernzeit berechnen

    const seconds = Math.round(

      (Date.now() - start) / 1000

    );

    // Ergebnisfenster darstellen

    d.innerHTML = `

      <div class="stack">

        <h2>Rundenergebnis</h2>

        <p>

          ${index} bewertet

          ·

          ${hits} richtig

          ·

          ${index

            ? Math.round(

                100 * hits / index

              ) + ' %'

            : '–'}

        </p>

        <p>

          ${seconds} Sekunden

                 ${profile().progress.pauseXP

            ? ''

            : ' · +' +

              (profile().progress.xp - xp) +

              ' XP'

          }
        </p>

        <p>

          ${hits < index

            ? 'Übe die schwierigen Karten erneut.'

            : 'Prüfe als Nächstes den Tagesplan.'}

        </p>

        ${b(

          'Schließen',

          'close'

        )}

      </div>

    `;

  }
    // =========================================
  // 17. BUTTONS DER LERNRUNDE
  // =========================================

  d.onclick = e => {

    const key = e.target

      .closest('[data-round]')

      ?.dataset.round;

    if (!key) return;

    // Dialog schließen

    if (key === 'close') {

      return d.close();

    }

    // Lernrunde vorzeitig beenden

    if (key === 'end') {

      return finish();

    }

    // Lösung anzeigen

    if (key === 'show') {

      return reveal();

    }

    // Multiple-Choice-Antwort auswählen

    if (/^opt[0-3]$/.test(key)) {

      return reveal(

        options[Number(key[3])]

      );

    }

    // =========================================
    // 18. BEWERTUNG SPEICHERN
    // =========================================

    if (

      !shown ||

      !/^g[0-3]$/.test(key)

    ) {

      return;

    }

    const grade = Number(key[1]);

    // Zentrale Bewertungsfunktion verwenden

    if (!gradeCard(

      queue[index],

           grade,

      Date.now(),

      cardStart

    )) {

      d.querySelector(

        '[role=alert]'

      ).textContent =

        'Speichern fehlgeschlagen. Speicherhinweis beachten.';

      return;

    }

    // Richtige Antworten zählen

    hits += Number(grade > 0);

    // Nächste Karte

    index++;

    // Lernrunde abschließen oder fortsetzen

    if (index === queue.length) {

      finish();

    } else {

      show();

    }

  };

  // =========================================
  // 19. DIALOG SCHLIESSEN
  // =========================================

  d.onclose = () => {

    d.remove();

    // Normale Karteikartenansicht aktualisieren

    if (

      page === 'cards' &&

      $('card-stage')

    ) {

      flipped = false;

      $('card-stage').innerHTML = cardStage();

    }

  };

  // Dialog öffnen

  d.showModal();

}

// =========================================
// 20. STARTBUTTON REGISTRIEREN
// =========================================

$('view').addEventListener('click', e => {

  if (

    page === 'cards' &&

    e.target.closest('#start-round')

  ) {

    cardRound();

  }

});

function reviewOf(card) {
  const r = card.review;

  // Bereits vorhandene Lerndaten überprüfen

  if (
    r &&

    [
      r.right,
      r.wrong,
      r.last,
      r.due,
      r.minutes
    ].every(
      n =>
        Number.isSafeInteger(n) &&
        n >= 0
    ) &&

    r.due <= 8640000000000000
  ) {
    return r;
  }

  // Neue Karte ohne bisherigen Lernfortschritt

  return {
    right: 0,
    wrong: 0,
    last: 0,
    due: 0,
    minutes: 0
  };
}

// =========================================
// 2. LERNSTATISTIK UND BEWERTUNGSBUTTONS
// =========================================

function reviewPanel(card, cards) {
  const r = reviewOf(card);

  const now = Date.now();

  const stats = cards.map(reviewOf);

  // Neue Karten zählen

  const fresh = stats.filter(
    x => !x.last
  ).length;

  // Fällige Karten zählen

  const due = stats.filter(
    x =>
      x.last &&
      x.due <= now
  ).length;

  // Nächsten Wiederholungstermin anzeigen

  const when = r.last
    ? new Date(r.due).toLocaleString('de-DE')
    : 'Neu';

  return `

    <small>
      Neu: ${fresh}
      ·
      Fällig: ${due}
      ·
      Gesamt: ${cards.length}
    </small>

    <small>
      Diese Karte:
      ${r.right} richtig
      ·
      ${r.wrong} falsch
      ·
      Wiederholung: ${when}
    </small>

    <div class="row">

      ${button(
        'Nächste fällige Karte',
        'data-rate="due"',
        'secondary'
      )}

      ${button(
        'Schwierige Karte',
        'data-rate="hard"',
        'secondary'
      )}

    </div>

    ${flipped ? `

      <div class="row">

        ${[
          'Falsch',
          'Schwer',
          'Gut',
          'Einfach'

        ].map((label, i) =>

          button(
            label,

            `data-rate="${i}"
             data-review-id="${escape(card.id)}"`
          )

        ).join('')}

      </div>

    ` : ''}

  `;
}

// =========================================
// 3. BEWERTUNGEN VERARBEITEN
// =========================================

$('view').addEventListener('click', e => {

  const btn = e.target.closest(
    'button[data-rate]'
  );

  if (!btn || page !== 'cards') return;

  const mode = btn.dataset.rate;

  const cards = filteredCards();

  const card = cards[cardIndex];

  if (!card) return;

  const now = Date.now();

  // Nur zu einer anderen Karte springen

  const jump =
    mode === 'due' ||
    mode === 'hard';

  // =========================================
  // 4. BEWERTUNG ÜBERPRÜFEN
  // =========================================

  if (!jump) {

    if (
      !flipped ||

      card.id !== btn.dataset.reviewId ||

      !/^[0-3]$/.test(mode)
    ) {
      return;
    }

     // =========================================
    // GEMEINSAME BEWERTUNGSFUNKTION
    // =========================================

    if (!gradeCard(

      card,

      Number(mode),

      now

    )) return;

  }

  // =========================================
  // 10. NÄCHSTE KARTE ERMITTELN
  // =========================================

  const list = filteredCards();

  const order = list.map(

    (_, i) =>
      (cardIndex + 1 + i) % list.length

  );

  // =========================================
  // 11. FÄLLIGE ODER SCHWIERIGE KARTEN
  // =========================================

  const next = order.find(i => {

    const r = reviewOf(list[i]);

    return mode === 'hard'

      ? r.difficulty >= 2

      : r.last && r.due <= now;

  });

  // =========================================
  // 12. NEUE KARTEN ERMITTELN
  // =========================================

  const fresh = order.find(

    i => !reviewOf(list[i]).last

  );

  // =========================================
  // 13. KEINE PASSENDE KARTE GEFUNDEN
  // =========================================

  if (jump && next === undefined) {

    return announce(

      mode === 'hard'

        ? 'Keine schwierigen Karten.'

        : 'Keine Wiederholung fällig.'

    );

  }

  // =========================================
  // 14. AUTOMATISCH WEITERSCHALTEN
  // =========================================

  cardIndex = next ?? fresh ?? cardIndex;

  flipped = false;

  $('card-stage').innerHTML = cardStage();

  $('card-stage')
    .querySelector('.flash')
    ?.focus({
      preventScroll: true
    });

  // =========================================
  // 15. LERNRUNDE ABGESCHLOSSEN
  // =========================================

  if (
    !jump &&
    next === undefined &&
    fresh === undefined
  ) {
    announce(
      'Runde geschafft. Keine Karte mehr fällig.'
    );
  }

});
function cardStage() {

  // =========================================
  // 1. GEFILTERTE KARTEIKARTEN ERMITTELN
  // =========================================

  const cards = filteredCards();


  // =========================================
  // 2. LEERE AUSWAHL BEHANDELN
  // =========================================

  if (!cards.length) {

    return empty(

      'Für diese Auswahl gibt es keine Karten.'

    );

  }


  // =========================================
  // 3. GÜLTIGE KARTENPOSITION SICHERSTELLEN
  // =========================================

  // Der Kartenindex darf weder negativ sein
  // noch außerhalb der Kartenliste liegen.

  cardIndex = Math.max(

    0,

    Math.min(

      cardIndex,

      cards.length - 1

    )

  );


  // =========================================
  // 4. AKTUELLE KARTE ERMITTELN
  // =========================================

  const card = cards[cardIndex];


  // Bei nur einer Karte die Navigation
  // zur vorherigen und nächsten Karte sperren.

  const disabled = cards.length < 2

    ? 'disabled'

    : '';


  // =========================================
  // 5. ANGEZEIGTE KARTENSEITE
  // =========================================

  const side = flipped

    ? 'Antwort'

    : 'Frage';


  // =========================================
  // 6. KORREKTE SPRACHE ERMITTELN
  // =========================================

  const language = cardLanguage(

    flipped

      ? card.backLang

      : card.frontLang

  );


  // =========================================
  // 7. KARTENINHALT ERMITTELN
  // =========================================

  const content = flipped

    ? card.back

    : card.front;


  // =========================================
  // 8. ÜBERSCHRIFT UND FORTSCHRITT
  // =========================================

  const heading =

    side +

    ' · ' +

    (cardIndex + 1) +

    ' von ' +

    cards.length;


  // =========================================
  // 9. HTML OHNE UNNÖTIGE LEERZEILEN
  // =========================================

  // Überschrift separat erzeugen, damit
  // keine Einrückungen und Leerzeilen aus
  // dem JavaScript-Quellcode sichtbar werden.

  const label =

    '<small>' +

    escape(heading) +

    '</small>';


  // Vom Benutzer eingegebene Zeilenumbrüche
  // im Lerninhalt bleiben erhalten.

  const body =

    '<span dir="auto" lang="' +

    escape(language) +

    '">' +

    cardFace(

      card,

      flipped ? 'back' : 'front'

    ) +

    '</span>';


  // =========================================
  // 10. KARTEIKARTE UND BEDIENELEMENTE
  // =========================================

  return `

    <button class="flash" type="button" data-action="flip">${label}${body}</button>
    ${reviewPanel(card, cards)}

    <div class="row">

      ${action(

        'Vorlesen',

        'read-card'

      )}


      ${action(

        'Stopp',

        'stop-card'

      )}

    </div>


    <div class="row">

      ${button(

        'Zurück',

        `data-action="previous-card" ${disabled}`

      )}


      ${action(

        'Umdrehen',

        'flip'

      )}


      ${button(

        'Weiter',

        `data-action="next-card" ${disabled}`

      )}

    </div>

  `;

}

// =========================================
// STUDYPRO – LERNKARTENBIBLIOTHEK
// =========================================


// Kartensets automatisch ermitteln

function deckButtons() {

  const decks = new Map();

  for (const card of data().cards) {

    if (
      subjectFilter &&
      card.subject !== subjectFilter
    ) {
      continue;
    }

    const key = deckKey(card);

    decks.set(
      key,
      (decks.get(key) || 0) + 1
    );

  }


  // Nicht mehr vorhandene Sets zurücksetzen

  if (!decks.has(selectedDeck)) {

    selectedDeck = '';

  }


  // Auswahlbuttons erstellen

  function chip(key, label) {

    const active = selectedDeck === key;

    return button(

      label,

      `data-deck="${escape(key)}"
       aria-pressed="${active}"`,

      active ? 'secondary' : 'quiet'

    );

  }


  return chip('', 'Alle Sets') +

    [...decks].map(([key, count]) => {

      const [subject, deck] = JSON.parse(key);

      return chip(

        key,

        subject +
        ' · ' +
        deck +
        ' (' +
        count +
        ')'

      );

    }).join('');

}


// =========================================
// KARTEIKARTEN AUFLISTEN
// =========================================
// =========================================
// STUDYPRO – PROFESSIONELLE STAPELVERWALTUNG
// SCHRITT 20.5
// =========================================

// =========================================
// 1. MENÜ DER STAPELVERWALTUNG
// =========================================

function deckTools() {

  // Einheitliche Verwaltungsbuttons

  const part = key => button(

    key,

    'data-pack="' + key + '"'

  );

  return `

    <details id="pack-tools">

      <summary>

        Stapel verwalten

      </summary>

      <p>

        Wähle oben ein Set.

        Umbenennen und Export betreffen das
        ganze Set, auch bei aktiver Suche.

      </p>

      <div class="row">

        ${part('Umbenennen')}

        ${part('Exportieren')}

        ${part('Teilen')}

        ${isVisible('share')

          ? part('JSON importieren')

          : ''}

      </div>

      <small>

        Export und Teilen enthalten die Karten
            mit Fach, Sprache und Bildern, ohne Lernfortschritt.
      </small>

    </details>

  `;

}
// =========================================
// 2. AKTIONEN DER STAPELVERWALTUNG
// =========================================

$('view').addEventListener('click', async e => {

  // Angeklickten Button ermitteln

  const btn = e.target.closest(

    'button[data-pack]'

  );

  if (!btn || page !== 'cards') return;

  const op = btn.dataset.pack;

  // =========================================
  // 3. STAPEL IMPORTIEREN
  // =========================================

  if (op === 'JSON importieren') {

    const f = $('entry-form').elements;

    // Offene Eingaben schützen

    if (

      (

        edit ||

        f.front.value ||

              f.back.value ||

        f.frontPhoto.value ||

        f.backPhoto.value
      ) &&

      !confirm(

        'Ungespeicherte Eingaben verwerfen und zum Import wechseln?'

      )

    ) {

      return;

    }

    // Bestehende geprüfte Importfunktion öffnen

    if (isVisible('share')) {

      navigate('share');

    }

    return;

  }

  // =========================================
  // 4. EINZELNE KARTE ERMITTELN
  // =========================================

  const one = data().cards.find(

    c => c.id === btn.dataset.cardId

  );

  // =========================================
  // 5. VOLLSTÄNDIGEN STAPEL ERMITTELN
  // =========================================

  const rows = one

    ? [one]

    : data().cards.filter(

        c => deckKey(c) === selectedDeck

      );

  // Prüfen, ob ein Stapel ausgewählt wurde

  if (

    !rows.length ||

    (

      btn.dataset.cardId &&

      !one

    )

  ) {

    return announce(

      'Bitte zuerst ein einzelnes Set auswählen.'

    );

  }

  const first = rows[0];

  const label =

    first.subject +

    ' · ' +

    (first.deck || 'Ohne Set');
    // =========================================
  // 6. STAPEL EXPORTIEREN UND TEILEN
  // =========================================

  if (

    op === 'Exportieren' ||

    op === 'Teilen'

  ) {

    // Sicherheitsabfrage

    if (!confirm(

      label +

      ' mit ' +

      rows.length +

      ' Karten weitergeben?'

    )) {

      return;

    }

    // Nur benötigte Lerninhalte übernehmen

    const entries = {

      notes: [],

      quizzes: [],

      cards: rows.map(

        c => cleanEntry('cards', c)

      )

    };

    // =========================================
    // 7. NATIVES TEILEN-MENÜ
    // =========================================

    if (op === 'Teilen') {

      try {

        // StudyPro-kompatible Datei erstellen

        const payload = {

          app: 'StudyPro',

          version: 2,

          kind: 'materials',

          createdAt: new Date().toISOString(),

          data: entries

        };

        // JSON-Datei vorbereiten

        const file = new File(

          [JSON.stringify(payload)],

          'studypro-set.json',

          {

            type: 'application/json'

          }

        );

        // Prüfen, ob das Gerät Dateien teilen kann

        if (

          navigator.canShare?.({

            files: [file]

          })

        ) {

          await navigator.share({

            files: [file],

            title: label

          });

          return;

        }

      } catch (error) {

        // Benutzer hat den Vorgang abgebrochen

        if (error.name === 'AbortError') {

          return;

        }

        return announce(

          'Teilen fehlgeschlagen. Nutze Exportieren.'

        );

      }

    }

    // =========================================
    // 8. BESTEHENDE DOWNLOADFUNKTION
    // =========================================

    return download(

      'materials',

      entries

    );

  }
    // =========================================
  // 9. LAUFENDE BEARBEITUNG SCHÜTZEN
  // =========================================

  if (edit?.type === 'cards') {

    return announce(

      'Bitte die Bearbeitung zuerst abschließen.'

    );

  }

  const copy = op === 'Duplizieren';

  const rename = op === 'Umbenennen';

  if (!rename && !one) return;

  // Aktuellen Speicherzustand merken

  const snapshot = state;

  // =========================================
  // 10. DIALOGFENSTER ERSTELLEN
  // =========================================

  const d = document.createElement('dialog');

  d.className = 'study-dialog';

  d.setAttribute(

    'aria-label',

    op

  );

  d.innerHTML = `

    <form class="stack">

      <h2>

        ${escape(op)}

      </h2>

      <p>

        ${escape(label)}

        ·

        ${rename

          ? rows.length + ' Karten'

          : escape(first.front)}

      </p>

      ${input(

        'Zielset im selben Fach',

        'targetDeck',

        first.deck || '',

        'list="deck-names" maxlength="80"'

      )}

      <small>

        Neuer Name erstellt ein Set.

        Leer bedeutet „Ohne Set“.

      </small>

      <small role="alert"></small>

      <div class="row">

        ${submit('Speichern')}

        ${button(

          'Abbrechen',

          'data-cancel-pack'

        )}

      </div>

    </form>

  `;

  // Dialog zur Oberfläche hinzufügen

  $('view').append(d);

  // Dialog nach dem Schließen entfernen

  d.onclose = () => d.remove();

  // Abbrechen

  d.querySelector(

    '[data-cancel-pack]'

  ).onclick = () => d.close();

  // =========================================
  // 11. EINGABEN VERARBEITEN
  // =========================================

  d.querySelector('form').onsubmit = event => {

    event.preventDefault();

    event.stopPropagation();

    // Prüfen, ob das Profil oder die Ansicht
    // zwischenzeitlich geändert wurde

    if (

      !d.isConnected ||

      snapshot !== state ||

      page !== 'cards'

    ) {

      return d.close();

    }

    // Neuen Stapelnamen auslesen

    const raw =

      event.target.elements.targetDeck.value.trim();

    const deck = raw === 'Ohne Set'

      ? ''

      : raw;

    // Eindeutigen Stapelschlüssel erstellen

    const key = deckKey({

      subject: first.subject,

      deck

    });

    const error = d.querySelector(

      '[role=alert]'

    );

    // =========================================
    // 12. UNVERÄNDERTE NAMEN ERKENNEN
    // =========================================

    if (

      !copy &&

      key === deckKey(first)

    ) {

      error.textContent =

        'Wähle einen anderen Namen.';

      return;

    }

    // =========================================
    // 13. UNBEABSICHTIGTES ZUSAMMENFÜHREN
    //     VON STAPELN VERHINDERN
    // =========================================

    if (

      rename &&

      data().cards.some(

        c => deckKey(c) === key

      )

    ) {

      error.textContent =

        'Dieses Set existiert bereits. Wähle einen freien Namen.';

      return;

    }

    // Betroffene Karten-IDs sammeln

    const ids = new Set(

      rows.map(c => c.id)

    );

    // =========================================
    // 14. ÄNDERUNGEN SPEICHERN
    // =========================================

    if (!save(

      (_, p) => {

        const cards = p.data.cards;

        // =====================================
        // KARTE DUPLIZIEREN
        // =====================================

        if (copy) {

          const clone = {

            ...first,

            id: id(),

            deck

          };

          // Kopie beginnt ohne Lernfortschritt

          delete clone.review;

          // Kopie hinzufügen

          cards.unshift(clone);

        } else {

          // ===================================
          // KARTE VERSCHIEBEN ODER
          // STAPEL UMBENENNEN
          // ===================================

          for (const c of cards) {

            if (ids.has(c.id)) {

              c.deck = deck;

            }

          }

        }

      },

      'Stapel aktualisiert.'

    )) {

      error.textContent =

        'Speichern fehlgeschlagen. Bitte Speicherhinweis beachten.';

      return;

    }

    // =========================================
    // 15. OBERFLÄCHE AKTUALISIEREN
    // =========================================

    d.close();

    // Zielstapel auswählen

    selectedDeck = key;

    // Alte Suche zurücksetzen

    cardQuery = $('card-query').value = '';

    // Stapelbuttons aktualisieren

    $('deck-list').innerHTML = deckButtons();

    // Stapelvorschläge aktualisieren

    $('deck-names').innerHTML = [

      ...new Set(

        data().cards

          .map(c => c.deck)

          .filter(Boolean)

      )

    ].map(

      n => option(n, n)

    ).join('');

    // Kartenansicht aktualisieren

    refreshCards();

  };

  // =========================================
  // 16. DIALOG ÖFFNEN
  // =========================================

  d.showModal();

});

function libraryList() {

  const cards = filteredCards();

  return `

    <h2>Deine Karten (${cards.length})</h2>

  ` +

  (

    cards.map(item => `

      <article class="item row between">

        <div>

          ${pill(item.subject)}

          ${pill(item.deck || 'Ohne Set')}

                   <h3 class="pre">

            ${cardFace(item, 'front')}

          </h3>

          <details>

            <summary>
              Antwort anzeigen
            </summary>

            <p class="pre">
                         ${cardFace(item, 'back')}
            </p>

          </details>

        </div>

        ${controls('cards', item)}
        <div class="row">

          ${button(

            'Duplizieren',

            `data-pack="Duplizieren"
             data-card-id="${escape(item.id)}"`

          )}

          ${button(

            'Verschieben',

            `data-pack="Verschieben"
             data-card-id="${escape(item.id)}"`

          )}

        </div>
      </article>

    `).join('')

    ||

    empty('Keine Karten für diese Auswahl.')

  );

}


// =========================================
// BIBLIOTHEK AKTUALISIEREN
// =========================================

function refreshCards() {

  const form = $('entry-form');

  if (

    !edit &&

    form?.elements &&

    !form.elements.front.value &&

    !form.elements.back.value

  ) {

    const [subject, deck] = selectedDeck

      ? JSON.parse(selectedDeck)

      : [subjectFilter, ''];

    form.elements.subject.value = subject;

    form.elements.deck.value = deck;

  }


  cardIndex = 0;

  flipped = false;

  $('card-stage').innerHTML = cardStage();

  $('library-list').innerHTML = libraryList();

}


// =========================================
// LIVE-SUCHE
// =========================================

$('view').addEventListener('input', event => {

  if (event.target.id !== 'card-query') return;

  cardQuery = event.target.value;

  refreshCards();

});


// =========================================
// KARTENSET AUSWÄHLEN
// =========================================

$('view').addEventListener('click', event => {

  const chip = event.target.closest(
    'button[data-deck]'
  );

  if (!chip) return;

  selectedDeck = chip.dataset.deck;

  $('deck-list').innerHTML = deckButtons();

  refreshCards();

  [...$('deck-list').querySelectorAll('button')]

    .find(
      b => b.dataset.deck === selectedDeck
    )

    ?.focus({
      preventScroll: true
    });

});


// =========================================
// HAUPTSEITE DER BIBLIOTHEK
// =========================================

function cardsScreen() {

  const card = editable('cards');

  const chips = deckButtons();

  const [subject, deck] = selectedDeck

    ? JSON.parse(selectedDeck)

    : [subjectFilter, ''];


  // Vorhandene Setnamen für Vorschläge

  const names = [

    ...new Set(

      data().cards
        .map(c => c.deck)
        .filter(Boolean)

    )

  ];


  return `

    <div class="stack">


      ${panel(`

        <h2>Kartenbibliothek</h2>

        <div class="columns">

          <label>

            Fach

            <select id="card-filter">

              ${option(
                '',
                'Alle Fächer',
                subjectFilter
              )}

              ${subjects(data().cards)

                .map(s =>

                  option(s, s, subjectFilter)

                ).join('')}

            </select>

          </label>


          <label>

            Karten suchen

            <input

              id="card-query"

              type="search"

              value="${escape(cardQuery)}"

              placeholder="Frage, Antwort, Fach oder Set"

            >

          </label>

        </div>


        <div class="row" id="deck-list">

          ${chips}

        </div>
        ${deckTools()}
      `)}


      <div class="columns">


        ${panel(`

          <h2>Auswahl üben</h2>
          ${button(

            'Kartenrunde starten',

            'id="start-round"',

            'secondary'

          )}
          <div
            class="stack"
            id="card-stage"
          >

            ${cardStage()}

          </div>

        `)}


        ${entryForm(

          'cards',

          'Karteikarte erstellen',

          input(

            'Fach',

            'subject',

            card.subject ?? subject,

            'maxlength="100"'

          ) +

          input(

            'Set',

            'deck',

            card.id ? card.deck : deck,

            'list="deck-names" maxlength="80" placeholder="z. B. Vokabeln 1"'

          ) +

          `

          <datalist id="deck-names">

            ${names.map(n =>
              option(n, n)
            ).join('')}

          </datalist>

          ` +

                  languageField(

            card,

            'front',

            'Frage'

          ) +

          languageField(

            card,

            'back',

            'Antwort'

          ),

          'Karte hinzufügen'

        )}

      </div>


      <div
        class="stack"
        id="library-list"
      >

        ${libraryList()}

      </div>


    </div>

  `;

}

// =========================================
// STUDYPRO – SCHRITT 22
// PROFESSIONELLE AUFGABENVERWALTUNG
// =========================================


// =========================================
// 1. AUFGABENDATEN VALIDIEREN
// =========================================

function taskFields(v) {

  return {

    detail: text(v.detail, 2000),

    topic: text(v.topic, 100),

    clock: /^([01]\d|2[0-3]):[0-5]\d$/.test(v.clock)
      ? v.clock
      : '',

    rank: taskRanks.includes(v.rank)
      ? v.rank
      : 'Normal',

    cycle: taskCycles.includes(v.cycle)
      ? v.cycle
      : 'Einmalig',

    minutes: Math.min(
      1440,
      Math.max(
        0,
        parseInt(v.minutes, 10) || 0
      )
    ),

    alarm: /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v.alarm)
      ? v.alarm
      : '',

    steps: text(v.steps, 6000),

    spawned: v.spawned === true

  };

}


// =========================================
// 2. DATUM BERECHNEN
// =========================================

function taskDay(day, n) {

  const d = new Date(day + 'T12:00');

  d.setDate(d.getDate() + n);

  return d.toLocaleDateString('sv-SE');

}


// =========================================
// 3. AUFGABEN DUPLIZIEREN UND WIEDERHOLEN
// =========================================

function taskCopy(t, days = 0) {

  const copy = {

    ...t,

    id: id(),

    done: false,

    spawned: false,

    steps: t.steps.replace(/^\[x\] /gm, '')

  };

  if (days) {

    copy.date = taskDay(t.date, days);

    // Erinnerung ebenfalls verschieben

    if (t.alarm) {

      copy.alarm =

        taskDay(t.alarm.slice(0, 10), days) +

        t.alarm.slice(10);

    }

  }

  return copy;

}


// =========================================
// 4. AUSWAHLFELDER ERSTELLEN
// =========================================

function taskSelect(label, name, list, selected) {

  return `

    <label>

      ${label}

      <select name="${name}">

        ${list.map(x =>

          option(
            x,
            x || 'Alle',
            selected
          )

        ).join('')}

      </select>

    </label>

  `;

}


// =========================================
// 5. ERINNERUNGEN ERMITTELN
// =========================================

function taskReminders() {

  const due = data().tasks.filter(t =>

    !t.done &&

    t.alarm &&

    Date.parse(t.alarm) <= Date.now()

  );

  return due.length

    ? 'Erinnerung · ' +

      due.map(t => t.title).join(' · ')

    : '';

}


// Erinnerungen alle 30 Sekunden aktualisieren

setInterval(() => {

  const box = $('task-alert');

  if (

    box &&

    box.textContent !== taskReminders()

  ) {

    box.textContent = taskReminders();

  }

}, 30000);


// =========================================
// 6. HAUPTOBERFLÄCHE
// =========================================

function plannerScreen() {

  const t = editable('tasks');

  const f = taskFilter;

  const subjects = [

    ...new Set(

      [

        ...data().tasks,

        ...(profile().taskTrash || [])

      ].map(x => x.subject)

    )

  ].sort();


  return `
    <section
      class="panel stack"
      id="school-cal"
    >

      ${SchoolCal.view()}

    </section>
    <div class="columns">

      ${entryForm(

        'tasks',

        'Neue Aufgabe',

        input(

          'Aufgabe',

          'title',

          t.title,

          'required maxlength="150"'

        ) +

        input(

          'Fach',

          'subject',

          t.subject,

          'maxlength="100"'

        ) +

        input(

          'Fällig am',

          'date',

          t.date,

          'type="date"'

        ) +

        `

        <details ${t.id ? 'open' : ''}>

          <summary>

            Details und Wiederholung

          </summary>

          ${input(

            'Thema',

            'topic',

            t.topic,

            'maxlength="100"'

          )}

          ${area(

            'Beschreibung',

            'detail',

            t.detail,

            'maxlength="2000"'

          )}

          ${input(

            'Uhrzeit',

            'clock',

            t.clock,

            'type="time"'

          )}

          ${taskSelect(

            'Priorität',

            'rank',

            taskRanks,

            t.rank || 'Normal'

          )}

          ${input(

            'Dauer in Minuten',

            'minutes',

            t.minutes || '',

            'type="number" min="1" max="1440"'

          )}

          ${taskSelect(

            'Wiederholung',

            'cycle',

            taskCycles,

            t.cycle

          )}

          ${input(

            'Erinnerung im geöffneten Planer',

            'alarm',

            t.alarm,

            'type="datetime-local"'

          )}

          ${area(

            'Unteraufgaben · eine pro Zeile, [x] für erledigt',

            'steps',

            t.steps,

            'maxlength="6000"'

          )}

        </details>

        `,

        'Aufgabe hinzufügen'

      )}


      ${panel(`

        <h2>Deine Aufgaben</h2>

        <div role="status" id="task-alert">

          ${escape(taskReminders())}

        </div>

        <form id="task-filters">

          ${taskSelect(

            'Ansicht',

            'view',

            [

              'Alle Aufgaben',

              'Offen',

              'Heute',

              'Morgen',

              'Diese Woche',

              'Demnächst',

              'Überfällig',

              'Erledigt',

              'Papierkorb'

            ],

            f.view

          )}

          ${input(

            'Kalendertag',

            'day',

            f.day,

            'type="date"'

          )}

          ${taskSelect(

            'Fach',

            'subject',

            ['', ...subjects],

            f.subject

          )}

          ${taskSelect(

            'Priorität',

            'rank',

            ['', ...taskRanks],

            f.rank

          )}

          ${taskSelect(

            'Sortieren nach',

            'sort',

            [

              'Termin',

              'Priorität',

              'Fach'

            ],

            f.sort

          )}

          ${button(

            'Filter zurücksetzen',

            'data-plan="reset"'

          )}

        </form>

        <div id="task-list" class="stack">

          ${taskList()}

        </div>

      `)}

    </div>

  `;

}


// =========================================
// 7. AUFGABEN FILTERN UND SORTIEREN
// =========================================

function taskList() {

  const f = taskFilter;

  const bin = f.view === 'Papierkorb';

  const day = today();

  // Sonntag der aktuellen Woche

  const end = taskDay(

    day,

    6 - (new Date().getDay() + 6) % 7

  );

  const list = bin

    ? profile().taskTrash || []

    : data().tasks;


  // Sortierbarer Zeitpunkt

  const stamp = t =>

    (t.date || '9999-12-31') +

    'T' +

    (t.clock || '23:59');


  // Überfällige Aufgaben erkennen

  const late = t =>

    !t.done &&

    t.date &&

    Date.parse(stamp(t) + ':59') < Date.now();


  return list.filter(t => {

    // Kombinierbare Filter

    if (

      (f.day && t.date !== f.day) ||

      (f.subject && t.subject !== f.subject) ||

      (f.rank && t.rank !== f.rank)

    ) {

      return false;

    }


    switch (f.view) {

      case 'Offen':

        return !t.done;


      case 'Erledigt':

        return t.done;


      case 'Heute':

        return !t.done && t.date === day;


      case 'Morgen':

        return !t.done &&

          t.date === taskDay(day, 1);


      case 'Diese Woche':

        return !t.done &&

          t.date >= taskDay(end, -6) &&

          t.date <= end;


      case 'Demnächst':

        return !t.done &&

          t.date > day &&

          t.date <= taskDay(day, 7);


      case 'Überfällig':

        return late(t);


      default:

        return true;

    }

  })


  // =====================================
  // SORTIERUNG
  // =====================================

  .sort((a, b) =>

    (

      f.sort === 'Priorität'

        ? taskRanks.indexOf(b.rank) -

          taskRanks.indexOf(a.rank)

        : f.sort === 'Fach'

          ? a.subject.localeCompare(b.subject)

          : 0

    )

    ||

    stamp(a).localeCompare(stamp(b))

  )


  // =====================================
  // AUFGABENKARTEN ERSTELLEN
  // =====================================

  .map(t => {

    const key = escape(t.id);

    const cmd = (name, label) =>

      button(

        label,

        `data-plan="${name}" data-id="${key}"`

      );


    // Papierkorb

    if (bin) {

      return `

        <article class="item">

          ${escape(t.title)}

          ${cmd(

            'restore',

            'Wiederherstellen'

          )}

          ${cmd(

            'purge',

            'Endgültig löschen'

          )}

        </article>

      `;

    }


    // Vorhandenen Lernzettel übernehmen

    const note =

      isVisible('notes') &&

      t.noteId &&

      getEntry('notes', t.noteId);


    return `

      <article class="item stack">

        <label class="check">

          <input

            type="checkbox"

            data-task="${key}"

            ${t.done ? 'checked' : ''}

          >

          ${escape(t.title)}

        </label>


        ${late(t)

          ? pill('Überfällig · neu planen')

          : ''

        }


        <small>

          ${escape([

            t.subject,

            t.topic,

            t.rank,

            dateLabel(t.date),

            t.clock,

            t.minutes && t.minutes + ' min',

            t.cycle

          ].filter(Boolean).join(' · '))}

        </small>


        ${t.detail

          ? `<p>${escape(t.detail)}</p>`

          : ''

        }


        ${t.steps.split('\n').map((s, i) =>

          s.trim()

            ? `

              <label class="check">

                <input

                  type="checkbox"

                  data-step="${i}"

                  data-id="${key}"

                  ${s.startsWith('[x] ')

                    ? 'checked'

                    : ''

                  }

                >

                ${escape(

                  s.replace(/^\[x\] /, '')

                )}

              </label>

            `

            : ''

        ).join('')}


        ${note

          ? `

            <details>

              <summary>

                Lernzettel lesen

              </summary>

              ${noteHTML(note)}

            </details>

          `

          : ''

        }


        <div class="row">

          ${button(

            'Bearbeiten',

            `data-action="edit"
             data-type="tasks"
             data-id="${key}"`

          )}

          ${cmd('move', '+1 Tag')}

          ${cmd('copy', 'Duplizieren')}

          ${cmd('trash', 'Papierkorb')}

        </div>

      </article>

    `;

  }).join('')

  ||

  empty('Keine passenden Aufgaben.');

}


// =========================================
// 8. FILTER UND UNTERAUFGABEN
// =========================================

$('view').addEventListener('change', e => {

  const el = e.target;


  // Filter aktualisieren

  if (el.form?.id === 'task-filters') {

    taskFilter = Object.fromEntries(

      new FormData(el.form)

    );

    $('task-list').innerHTML = taskList();

  }


  // Unteraufgabe erkennen

  if (el.dataset.step === undefined) {

    return;

  }


  if (!save((_, p) => {

    const t = p.data.tasks.find(

      x => x.id === el.dataset.id

    );

    const rows = t.steps.split('\n');

    const i = Number(el.dataset.step);


    rows[i] =

      (el.checked ? '[x] ' : '') +

      rows[i].replace(/^\[x\] /, '');


    if (rows.join('\n').length > 6000) {

      throw Error();

    }

    t.steps = rows.join('\n');

  }, 'Unteraufgabe aktualisiert.')) {

    // Bei Speicherfehler Zustand zurücksetzen

    el.checked = !el.checked;

  }

});


// =========================================
// 9. AUFGABENAKTIONEN UND PAPIERKORB
// =========================================

$('view').addEventListener('click', e => {

  const b = e.target.closest('[data-plan]');

  if (!b || page !== 'planner') {

    return;

  }


  const {

    plan,

    id: key

  } = b.dataset;


  // Filter zurücksetzen

  if (plan === 'reset') {

    taskFilter = {};

    return render();

  }


  // Endgültige Löschung bestätigen

  if (

    plan === 'purge' &&

    !confirm('Aufgabe endgültig löschen?')

  ) {

    return;

  }


  if (save((_, p) => {

    const tasks = p.data.tasks;

    const bin = p.taskTrash ??= [];


    // Passende Datenquelle bestimmen

    const source =

      ['restore', 'purge'].includes(plan)

        ? bin

        : tasks;


    const i = source.findIndex(

      t => t.id === key

    );

    if (i < 0) throw Error();


    const t = source[i];


    // Aufgabe in Papierkorb verschieben

    if (plan === 'trash') {

      bin.unshift(

        ...tasks.splice(i, 1)

      );

    }


    // Aufgabe wiederherstellen

    if (plan === 'restore') {

      tasks.unshift(

        ...bin.splice(i, 1)

      );

    }


    // Endgültig löschen

    if (plan === 'purge') {

      bin.splice(i, 1);

    }


    // Aufgabe duplizieren

    if (plan === 'copy') {

      tasks.unshift(

        taskCopy(t)

      );

    }


    // Aufgabe einen Tag verschieben

    if (plan === 'move') {

      t.date = taskDay(

        t.date || today(),

        1

      );

      // Erinnerung mitverschieben

      if (t.alarm) {

        t.alarm =

          taskDay(

            t.alarm.slice(0, 10),

            1

          ) +

          t.alarm.slice(10);

      }

    }

  }, 'Aufgaben aktualisiert.')) {

    if (edit?.id === key) {

      edit = null;

    }

    render();

  }

});

// =========================================
// STUDYPRO – PROFESSIONELLE NOTENVERWALTUNG
// =========================================

function gradesScreen() {

  return GradeBook.screen();

}

const examples = [
  ['Mathematik', 'Wie viel ist ¾ + ⅛?', ['⅞', '½', '⅝', '¼'], 0],
  ['Mathematik', 'Wie viel sind 15 % von 200?', ['15', '30', '25', '40'], 1],
  ['Biologie', 'Welches Gas wird bei der Photosynthese freigesetzt?', ['Stickstoff', 'Kohlenstoffdioxid', 'Sauerstoff', 'Wasserstoff'], 2],
  ['Biologie', 'Welches Organ pumpt Blut durch den Körper?', ['Lunge', 'Herz', 'Niere', 'Leber'], 1],
  ['Englisch', 'Welche Form passt zu „She ___ to school every day“?', ['go', 'going', 'gone', 'goes'], 3],
  ['Englisch', 'Was ist die Vergangenheitsform von „take“?', ['taked', 'taken', 'took', 'takes'], 2]
].map(([subject, question, options, correct]) => ({ subject, question, options, correct }));

function shuffle(entries) {
  const list = [...entries];
  for (let index = list.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [list[index], list[other]] = [list[other], list[index]];
  }
  return list;
}

// =========================================
// STUDYPRO – ERWEITERTES QUIZ-SYSTEM
// SCHRITT 21.1
// =========================================

// =========================================
// 1. UNTERSTÜTZTE FRAGETYPEN
// =========================================

function qTypes() {

  return {

    one: 'Single Choice',

    many: 'Multiple Choice',

    free: 'Freitext',

    bool: 'Wahr oder falsch',

    gap: 'Lückentext',

    pair: 'Zuordnung',

    order: 'Reihenfolge',

    num: 'Zahl',

    image: 'Bildfrage'

  };

}

// =========================================
// 2. TEXTANTWORTEN VEREINHEITLICHEN
// =========================================

function qNorm(s) {

  return s

    .normalize('NFC')

    .trim()

    .replace(/\s+/g, ' ')

    .toLowerCase();

}

// =========================================
// 3. NUMERISCHE ANTWORTEN ÜBERPRÜFEN
// =========================================

function qNumber(s) {

  return /^[+-]?\d+([.,]\d+)?$/.test(

    s.trim()

  )

    ? Number(s.replace(',', '.'))

    : NaN;

}

// =========================================
// 4. QUIZFRAGEN VALIDIEREN
// =========================================

function readQuestion(v, key, subject) {

  // Alte Fragen automatisch als
  // Single Choice behandeln

  const k = v.qType ?? 'one';

  const question = text(

    v.question,

    500

  );

  if (

    !question ||

    !Object.hasOwn(qTypes(), k)

  ) {

    return null;

  }

  // Antwortmöglichkeiten einlesen

  let a = Array.isArray(v.options)

    ? v.options.map(

        x => text(x, 500)

      )

    : [];

  // Wahr-oder-falsch-Fragen erzeugen

  if (k === 'bool') {

    a = [

      'Wahr',

      'Falsch'

    ];

  }

  // Doppelte und leere Antworten erkennen

  const unique = xs =>

    xs.every(Boolean) &&

    new Set(

      xs.map(qNorm)

    ).size === xs.length;

  if (

    !unique(a) ||

    !a.length ||

    a.length > 8

  ) {

    return null;

  }

  // Mindestanzahl von Antworten

  if (

    [

      'one',

      'many',

      'pair',

      'order',

      'image'

    ].includes(k) &&

    a.length < 2

  ) {

    return null;

  }

  // Lückentext überprüfen

  if (

    k === 'gap' &&

    !question.includes('___')

  ) {

    return null;

  }

  // Numerische Lösung überprüfen

  if (

    k === 'num' &&

    (

      a.length !== 1 ||

      !Number.isFinite(qNumber(a[0]))

    )

  ) {

    return null;

  }

  // =====================================
  // ZUORDNUNGSAUFGABEN ÜBERPRÜFEN
  // =====================================

  if (k === 'pair') {

    const pairs = a.map(

      x => x.split('|').map(

        y => y.trim()

      )

    );

    if (

      pairs.some(p => p.length !== 2) ||

      !unique(pairs.map(p => p[0])) ||

      !unique(pairs.map(p => p[1]))

    ) {

      return null;

    }

  }

  // =====================================
  // RICHTIGE ANTWORTEN BESTIMMEN
  // =====================================

  const keys = k === 'many'

    ? v.qKeys

    : ['one', 'image', 'bool'].includes(k)

      ? [v.correct]

      : [0];

  if (

    !Array.isArray(keys) ||

    !keys.length ||

    keys.some(

      i =>

        !Number.isInteger(i) ||

        i < 0 ||

        i >= a.length

    ) ||

    new Set(keys).size !== keys.length ||

    (k === 'many' && keys.length < 2)

  ) {

    return null;

  }

  // =====================================
  // PUNKTE VALIDIEREN
  // =====================================

  const points = Number(

    v.qPoints ?? 1

  );

  if (

    !Number.isInteger(points) ||

    points < 1 ||

    points > 20

  ) {

    return null;

  }

  // Bildfrage überprüfen

  const photo = k === 'image'

    ? notePhoto(v.qPic)

    : '';

  if (k === 'image' && !photo) {

    return null;

  }

  // =====================================
  // VOLLSTÄNDIGE FRAGE ZURÜCKGEBEN
  // =====================================

  return {

    id: key,

    subject,

    question,

    options: a,

    correct: keys[0],

    qType: k,

    qKeys: keys,

    qPoints: points,

    qTitle: text(v.qTitle, 80),

    qTopic: text(v.qTopic, 80),

    qWhy: text(v.qWhy, 800),

    qPic: photo,

    qAlt: text(v.qAlt, 150),

    qLevel: text(v.qLevel, 20) || 'Mittel'

  };

}

// =========================================
// 5. RICHTIGE LÖSUNG DARSTELLEN
// =========================================

function qSolution(q) {

  if (q.qType === 'order') {

    return q.options.join(' → ');

  }

  if (

    ['pair', 'gap', 'free'].includes(q.qType)

  ) {

    return q.options.join(' · ');

  }

  return (

    q.qKeys || [q.correct]

  ).map(

    i => q.options[i]

  ).join(' · ');

}

// =========================================
// 6. PROFESSIONELLER FRAGENEDITOR
// =========================================

function qEditor(q) {

  const k = q.qType || 'one';

  return `

    <label>

      Fragetyp

      <select name="qType">

        ${Object.entries(qTypes()).map(

          ([v, s]) => option(v, s, k)

        ).join('')}

      </select>

    </label>

    ${input(

      'Quiztitel',

      'qTitle',

      q.qTitle,

      'maxlength="80"'

    )}

    ${input(

      'Thema',

      'qTopic',

      q.qTopic,

      'maxlength="80"'

    )}

    <small id="q-help"></small>

    ${area(

      'Antworten, eine pro Zeile',

      'qLines',

      q.options?.join('\n'),

      'rows="5"'

    )}

    ${input(

      'Richtige Nummern',

      'qNums',

      (

        q.qKeys || [q.correct ?? 0]

      ).map(

        i => i + 1

      ).join(',')

    )}

    <div id="q-image">

      <label>

        Bild bis 5 MB

        <input

          type="file"

          id="q-file"

          accept="image/png,image/jpeg,image/webp"

        >

      </label>

      <input

        type="hidden"

        name="qPic"

        value="${notePhoto(q.qPic)}"

      >

      ${input(

        'Bildbeschreibung',

        'qAlt',

        q.qAlt,

        'maxlength="150"'

      )}

      <div id="q-preview"></div>

      <small role="status">

        Das Bild wird mit der Frage geteilt.

      </small>

    </div>

    ${area(

      'Erklärung',

      'qWhy',

      q.qWhy,

      'maxlength="800"'

    )}

    ${input(

      'Punkte',

      'qPoints',

      q.qPoints ?? 1,

      'type="number" min="1" max="20" required'

    )}

    <label>

      Schwierigkeit

      <select name="qLevel">

        ${[

          'Leicht',

          'Mittel',

          'Schwer'

        ].map(

          x => option(

            x,

            x,

            q.qLevel || 'Mittel'

          )

        ).join('')}

      </select>

    </label>

  `;

}
// =========================================
// 7. FRAGENEDITOR INITIALISIEREN
// =========================================

function initQEditor() {

  const form = $('entry-form');

  const f = form.elements;

  // =====================================
  // FELDER AN FRAGETYP ANPASSEN
  // =====================================

  function refresh() {

    const k = f.qType.value;

    $('q-help').textContent = {

      one:

        '2–8 Antworten. Eine richtige Nummer, z. B. 2.',

      many:

        '2–8 Antworten. Mindestens zwei richtige Nummern, z. B. 1,3.',

      free:

        'Eine bis acht akzeptierte Antworten.',

      bool:

        '1 für Wahr, 2 für Falsch.',

      gap:

        'Markiere die Lücke mit ___. Gib mögliche Lösungen unter Antworten ein.',

      pair:

        '2–8 Paare, pro Zeile z. B. Frankreich | Paris.',

      order:

        '2–8 Schritte in richtiger Reihenfolge.',

      num:

        'Eine Zahl ohne Einheit. Komma oder Punkt ist möglich.',

      image:

        'Bild und 2–8 Antworten. Eine richtige Nummer.'

    }[k];

    // Antwortfeld ein- oder ausblenden

    f.qLines.closest('label').hidden =

      k === 'bool';

    // Feld für richtige Nummern

    f.qNums.closest('label').hidden =

      ![

        'one',

        'many',

        'bool',

        'image'

      ].includes(k);

    // Bildbereich

    $('q-image').hidden =

      k !== 'image';

    // Bildvorschau aktualisieren

    $('q-preview').innerHTML =

      notePhoto(f.qPic.value)

        ? `<img

             class="note-photo"

             alt="Vorschau"

             src="${f.qPic.value}"

           >`

        : '';

  }

  f.qType.onchange = refresh;

  refresh();

  // =====================================
  // BILDVERARBEITUNG
  // =====================================

  const picker = $('q-file');

  const send = form.querySelector(

    '[type=submit]'

  );

  picker.onchange = async () => {

    const file = picker.files[0];

    picker.value = '';

    if (!file) return;

    // Dateigröße und Dateityp überprüfen

    if (

      file.size > 5242880 ||

      ![

        'image/png',

        'image/jpeg',

        'image/webp'

      ].includes(file.type)

    ) {

      return announce(

        'Bitte PNG, JPEG oder WebP bis 5 MB wählen.'

      );

    }

    let img;

    picker.disabled = true;

    send.disabled = true;

    try {

      img = await createImageBitmap(file);

      if (!form.isConnected) return;

      const canvas =

        document.createElement('canvas');

      const ctx = canvas.getContext('2d');

      // Bild automatisch verkleinern

      for (const size of [

        900,

        600,

        400,

        260

      ]) {

        const scale = Math.min(

          1,

          size / Math.max(

            img.width,

            img.height

          )

        );

        canvas.width = Math.max(

          1,

          Math.round(img.width * scale)

        );

        canvas.height = Math.max(

          1,

          Math.round(img.height * scale)

        );

        ctx.fillStyle = 'white';

        ctx.fillRect(

          0,

          0,

          canvas.width,

          canvas.height

        );

        ctx.drawImage(

          img,

          0,

          0,

          canvas.width,

          canvas.height

        );

        const pic = notePhoto(

          canvas.toDataURL(

            'image/jpeg',

            0.72

          )

        );

        if (pic) {

          f.qPic.value = pic;

          refresh();

          return;

        }

      }

      announce(

        'Bitte einen kleineren Bildausschnitt wählen.'

      );

    } catch {

      if (form.isConnected) {

        announce(

          'Bild konnte nicht geladen werden.'

        );

      }

    } finally {

      img?.close();

      picker.disabled = false;

      send.disabled = false;

    }

  };

}
// =========================================
// 8. ANTWORTFELDER ERZEUGEN
// =========================================

function qInputs(q) {

  const k = q.qType;

  // =====================================
  // FREITEXT, LÜCKENTEXT UND ZAHLEN
  // =====================================

  if (

    [

      'free',

      'gap',

      'num'

    ].includes(k)

  ) {

    return input(

      k === 'num'

        ? 'Zahl'

        : 'Antwort',

      'reply',

      '',

      'required maxlength="500"'

    );

  }

  // =====================================
  // ZUORDNUNG UND REIHENFOLGE
  // =====================================

  if (

    k === 'pair' ||

    k === 'order'

  ) {

    const labels = q.options.map(

      (x, i) =>

        k === 'pair'

          ? x.split('|')[0]

          : 'Platz ' + (i + 1)

    );

    return labels.map(

      label => `

        <label>

          ${escape(label)}

          <select required name="reply">

            <option value="">

              Bitte wählen

            </option>

            ${q.indices.map(

              i => option(

                String(i),

                k === 'pair'

                  ? q.options[i].split('|')[1].trim()

                  : q.options[i]

              )

            ).join('')}

          </select>

        </label>

      `

    ).join('');

  }

  // =====================================
  // SINGLE CHOICE, MULTIPLE CHOICE,
  // BILDFRAGEN UND WAHR ODER FALSCH
  // =====================================

  return q.indices.map(

    i => `

      <label class="check">

        <input

          type="${k === 'many'

            ? 'checkbox'

            : 'radio'}"

          name="reply"

          value="${i}"

        >

        ${escape(q.options[i])}

      </label>

    `

  ).join('');

}
// =========================================
// STUDYPRO – PROFESSIONELLER PRÜFUNGSMODUS
// SCHRITT 21.2
// =========================================

// =========================================
// 1. ANTWORTEN ÜBERPRÜFEN
// =========================================

function qCorrect(q, a) {

  // Leere und unvollständige Antworten

  if (

    !a.length ||

    a.some(x => !x.trim())

  ) {

    return false;

  }

  // Numerische Antworten

  if (q.qType === 'num') {

    return (

      qNumber(a[0]) ===

      qNumber(q.options[0])

    );

  }

  // Freitext und Lückentext

  if (

    [

      'free',

      'gap'

    ].includes(q.qType)

  ) {

    return q.options.some(

      x => qNorm(x) === qNorm(a[0])

    );

  }

  // Zuordnung und Reihenfolge

  if (

    [

      'pair',

      'order'

    ].includes(q.qType)

  ) {

    return (

      a.length === q.options.length &&

      a.every(

        (v, i) => Number(v) === i

      )

    );

  }

  // Single Choice, Multiple Choice,
  // Wahr oder falsch und Bildfragen

  return (

    a.length === q.qKeys.length &&

    a.every(

      x => q.qKeys.includes(Number(x))

    )

  );

}
// =========================================
// 2. AUSGEWÄHLTEN QUIZMODUS STARTEN
// =========================================

function startSelectedQuiz(fields) {

  const mode = fields.get('mode');

  // Normaler Lernmodus

  if (fields.get('run') !== 'exam') {

    return startQuiz(mode);

  }

  // =====================================
  // ZEITLIMIT AUSLESEN
  // =====================================

  const minutes = Number(

    fields.get('minutes')

  );

  // Notenschlüssel auslesen

  const raw = fields.get(

    'limits'

  ).trim();

  const limits = raw

    ? raw.split(/\s+/).map(Number)

    : [];

  // =====================================
  // ZEITLIMIT VALIDIEREN
  // =====================================

  if (

    !Number.isInteger(minutes) ||

    minutes < 0 ||

    minutes > 240

  ) {

    return announce(

      'Bitte 0 bis 240 ganze Minuten eingeben.'

    );

  }

  // =====================================
  // NOTENSCHLÜSSEL VALIDIEREN
  // =====================================

  if (

    raw &&

    (

      limits.length !== 5 ||

      limits.some(

        (n, i) =>

          !Number.isInteger(n) ||

          n < 1 ||

          n > 100 ||

          (

            i &&

            n >= limits[i - 1]

          )

      )

    )

  ) {

    return announce(

      'Fünf fallende Prozentgrenzen eingeben, z. B. 92 81 67 50 30.'

    );

  }

  // =====================================
  // SPEICHERSTATUS ÜBERPRÜFEN
  // =====================================

  if (lastSnapshot === undefined) {

    return announce(

      'Speichern ist gesperrt.'

    );

  }

  // Laufende Bildverarbeitung berücksichtigen

  if ($('q-file')?.disabled) {

    return announce(

      'Bild wird noch geladen.'

    );

  }

  // Ungespeicherte Eingaben schützen

  const form = $('entry-form');

  if (

    (

      edit ||

      form.dataset.dirty

    ) &&

    !confirm(

      'Ungespeicherte Eingaben im Frageneditor verwerfen?'

    )

  ) {

    return;

  }

  // =====================================
  // PRÜFUNG STARTEN
  // =====================================

  startQuiz(

    mode,

    null,

    {

      minutes,

      limits

    }

  );

}

// =========================================
// 3. PRÜFUNGSSTATUS ERMITTELN
// =========================================

function examRunning() {

  return quiz?.exam && !quiz.finished;

}
// =========================================
// 4. PRÜFUNGS-COUNTDOWN
// =========================================

function examTick(z) {

  // Veraltete Prüfungen ignorieren

  if (

    quiz !== z ||

    z.finished ||

    z.exam.result

  ) {

    return;

  }

  const end = z.exam.end;

  // =====================================
  // AUTOMATISCHE ABGABE
  // =====================================

  if (

    end &&

    Date.now() >= end

  ) {

    return submitExam(true);

  }

  const clock = $('exam-clock');

  // Nutzer befindet sich gerade
  // in einem anderen Lernbereich

  if (!clock) return;

  // Restzeit in Sekunden berechnen

  const s = Math.max(

    0,

    Math.ceil(

      (end - Date.now()) / 1000

    )

  );

  // Countdown anzeigen

  clock.textContent = end

    ? 'Restzeit ' +

      Math.floor(s / 60) +

      ':' +

      String(s % 60).padStart(2, '0')

    : 'Ohne Zeitlimit';

}

// =========================================
// 5. BEANTWORTETE FRAGEN ZÄHLEN
// =========================================

function examCount(x) {

  return x.answers.filter(

    a =>

      a.length &&

      a.every(

        v => v.trim()

      )

  ).length;

}
// =========================================
// 6. PRÜFUNGSFORTSCHRITT AKTUALISIEREN
// =========================================

function examStatus() {

  const x = quiz.exam;

  const n = examCount(x);

  // Fortschrittsbalken aktualisieren

  $('exam-progress').value = n;

  // Zusammenfassung der Fragen

  $('exam-info').textContent =

    n +

    ' beantwortet · ' +

    (x.answers.length - n) +

    ' offen · ' +

    x.flags.size +

    ' markiert';

  // =====================================
  // FRAGENÜBERSICHT ERSTELLEN
  // =====================================

  $('exam-nav').innerHTML =

    x.answers.map(

      (a, i) => {

        const done =

          a.length &&

          a.every(

            v => v.trim()

          );

        return button(

          (i + 1) +

          (

            done

              ? ' ✓'

              : ' ○'

          ) +

          (

            x.flags.has(i)

              ? ' ★'

              : ''

          ),

          `data-jump="${i}"

           aria-current="${

             i === quiz.index

               ? 'step'

               : 'false'

           }"`

        );

      }

    ).join('');

}
// =========================================
// 7. PRÜFUNG DARSTELLEN
// =========================================

function showExam() {

  const z = quiz;

  const x = z.exam;

  const i = z.index;

  const q = z.questions[i];

  const box = $('exam-box');

  // =====================================
  // SPEICHERFEHLER NACH DER ABGABE
  // =====================================

  if (x.result) {

    box.innerHTML = `

      <h2>

        Abgegeben, noch nicht gespeichert

      </h2>

      <p>

        ${z.points} / ${z.max} Punkte.

        Bitte Speicherhinweis beachten.

      </p>

      ${button(

        'Speichern erneut versuchen',

        'id="exam-retry"'

      )}

    `;

    $('exam-retry').onclick = () =>

      submitExam(false);

    return;

  }

  // =====================================
  // HAUPTANSICHT DER PRÜFUNG
  // =====================================

  box.innerHTML = `

    <h2>

      Prüfung · ${escape(

        q.qTitle || z.title

      )}

    </h2>

    <strong

      id="exam-clock"

      role="timer"

    ></strong>

    <small id="exam-info"></small>

    <progress

      id="exam-progress"

      max="${z.questions.length}"

    ></progress>

    <div

      class="row"

      id="exam-nav"

      aria-label="Fragenübersicht"

    ></div>

    <small>

      ○ offen · ✓ beantwortet · ★ markiert

    </small>

    <h3 tabindex="-1">

      ${i + 1}. ${escape(q.question)}

    </h3>

    <small>

      ${escape(qTypes()[q.qType])}

      ·

      ${q.qPoints} P.

    </small>

    ${q.qPic

      ? `<img

           class="note-photo"

           alt="${escape(q.qAlt)}"

           src="${notePhoto(q.qPic)}"

         >`

      : ''

    }

    <form

      id="exam-answer"

      class="stack"

      novalidate

    >

      ${qInputs(q)}

    </form>

    <div class="row">

      ${button(

        'Zurück',

        'data-step="-1" ' +

        (i ? '' : 'disabled')

      )}

      ${button(

        x.flags.has(i)

          ? 'Markierung entfernen'

          : 'Markieren',

        'id="exam-mark"'

      )}

      ${button(

        'Antwort löschen',

        'id="exam-clear"'

      )}

      ${button(

        i + 1 === z.questions.length

          ? 'Zur ersten Frage'

          : 'Weiter / überspringen',

        'data-step="1"'

      )}

    </div>

    ${button(

      'Prüfung abgeben',

      'id="exam-finish"',

      'secondary'

    )}

  `;
    // =====================================
  // 8. BISHERIGE ANTWORTEN WIEDERHERSTELLEN
  // =====================================

  const f = $('exam-answer');

  f.querySelectorAll(

    '[name=reply]'

  ).forEach(

    (el, j) => {

      // Auswahlfragen und Multiple Choice

      if (

        [

          'radio',

          'checkbox'

        ].includes(el.type)

      ) {

        el.checked =

          x.answers[i].includes(el.value);

      } else {

        // Freitext, Zahlen, Reihenfolge
        // und Zuordnungsaufgaben

        el.value =

          x.answers[i][j] ?? '';

      }

    }

  );

  // =====================================
  // 9. ANTWORTEN AUTOMATISCH MERKEN
  // =====================================

  f.oninput = () => {

    // Keine Änderungen nach dem Zeitablauf

    if (

      x.end &&

      Date.now() >= x.end

    ) {

      return submitExam(true);

    }

    x.answers[i] = new FormData(

      f

    ).getAll('reply');

    // Übersicht aktualisieren

    examStatus();

  };

  // Ungewolltes Absenden mit Enter verhindern

  f.onsubmit = e => {

    e.preventDefault();

  };
    // =====================================
  // 10. PRÜFUNGSBUTTONS VERARBEITEN
  // =====================================

  box.onclick = e => {

    const b = e.target.closest('button');

    if (

      !b ||

      z !== quiz ||

      z.finished ||

      x.result

    ) {

      return;

    }

    // Abgelaufene Prüfung abschließen

    if (

      x.end &&

      Date.now() >= x.end

    ) {

      return submitExam(true);

    }

    // ===================================
    // MANUELLE ABGABE
    // ===================================

    if (b.id === 'exam-finish') {

      const open =

        x.answers.length - examCount(x);

      if (confirm(

        open +

        ' Fragen offen, ' +

        x.flags.size +

        ' markiert. Jetzt endgültig abgeben?'

      )) {

        submitExam(

          Boolean(

            x.end &&

            Date.now() >= x.end

          )

        );

      }

      return;

    }

    // ===================================
    // FRAGE MARKIEREN
    // ===================================

    if (b.id === 'exam-mark') {

      if (x.flags.has(i)) {

        x.flags.delete(i);

      } else {

        x.flags.add(i);

      }

    }

    // ===================================
    // ANTWORT LÖSCHEN
    // ===================================

    else if (b.id === 'exam-clear') {

      x.answers[i] = [];

    }

    // ===================================
    // DIREKT ZU EINER FRAGE SPRINGEN
    // ===================================

    else if (

      b.dataset.jump !== undefined

    ) {

      z.index = Number(

        b.dataset.jump

      );

    }

    // ===================================
    // VORHERIGE ODER NÄCHSTE FRAGE
    // ===================================

    else if (b.dataset.step) {

      z.index = (

        i + Number(b.dataset.step)

      ) % z.questions.length;

    } else {

      return;

    }

    // Ansicht aktualisieren

    showExam();

    box.querySelector('h3')?.focus();

  };

  // Erste Anzeige aktualisieren

  examStatus();

  examTick(z);

}
// =========================================
// 11. PRÜFUNG ENDGÜLTIG ABGEBEN
// =========================================
// =========================================
// STUDYPRO – SCHRITT 21.3
// INTELLIGENTES FEHLERTRAINING
// =========================================


// =========================================
// 1. EINDEUTIGE FRAGENKENNUNG
// =========================================

function errorKey(q) {

  // Selbst erstellte Quizfragen

  if (q.id) {

    return 'own:' + q.id;

  }

  // Integrierte Beispielfragen

  return 'demo:' +
    q.subject +
    ':' +
    q.question;

}


// =========================================
// 2. PERSÖNLICHE FEHLERLISTE LADEN
// =========================================

function errorMap(p) {

  const rows = Array.isArray(p.quizErrors)

    ? p.quizErrors

    : [];

  return new Map(

    rows.filter(r =>

      Array.isArray(r) &&

      typeof r[0] === 'string' &&

      [0, 1].includes(r[1])

    )

  );

}


// =========================================
// 3. LERNFORTSCHRITT AKTUALISIEREN
// =========================================

function recordErrors(p, questions) {

  const errors = errorMap(p);

  for (const q of questions) {

    const key = errorKey(q);

    // Falsche Antwort oder offene Frage

    if (!q.ok) {

      errors.set(key, 0);

    }

    // Erste richtige Wiederholung

    else if (errors.get(key) === 0) {

      errors.set(key, 1);

    }

    // Zweite richtige Wiederholung

    else {

      errors.delete(key);

    }

  }

  // Fehlerliste im Profil speichern

  p.quizErrors = [...errors];

}


// =========================================
// 4. WISSENSLÜCKEN ERKENNEN
// =========================================

function errorGroups() {

  const errors = errorMap(profile());

  const groups = new Map();

  // Eigene Fragen und Beispielfragen

  for (const q of [

    ...examples,

    ...data().quizzes

  ]) {

    const hits = errors.get(

      errorKey(q)

    );

    // Bereits beherrschte Fragen überspringen

    if (hits === undefined) continue;

    // Fach und Thema kombinieren

    const topic = [

      q.subject,

      q.qTopic

    ].filter(Boolean).join(' · ');

    // Neue Themengruppe erstellen

    if (!groups.has(topic)) {

      groups.set(topic, []);

    }

    groups.get(topic).push({

      q,

      hits

    });

  }

  // Größte Wissenslücken zuerst anzeigen

  return [...groups].sort(

    (a, b) => b[1].length - a[1].length

  );

}


// =========================================
// 5. PERSÖNLICHES FEHLERTRAINING
// =========================================

function errorPanel() {

  // Während einer laufenden Runde ausblenden

  if (quiz && !quiz.finished) {

    return '';

  }

  const groups = errorGroups();

  // Keine offenen Fehler vorhanden

  if (!groups.length) {

    return panel(`

      <h2>Fehlertraining</h2>

      <p>

        Keine offenen Fragen.

      </p>

    `);

  }

  // Persönliche Lernempfehlung

  return panel(`

    <h2>Fehlertraining</h2>

    <p>

      Beginne mit

      <strong>

        ${escape(groups[0][0])}

      </strong>.

      Nach zwei richtigen Antworten in Folge
      verschwindet eine Frage.

    </p>

    ${button(

      'Alle Fehler üben',

      'data-train="all"'

    )}

    ${groups.map(([topic, rows], i) => `

      <details>

        <summary>

          ${escape(topic)}

          (${rows.length})

        </summary>

        <ul>

          ${rows.map(({ q, hits }) => `

            <li>

              ${escape(q.question)}

              ·

              ${hits}/2 richtig

            </li>

          `).join('')}

        </ul>

        ${button(

          'Dieses Thema üben',

          `data-train="${i}"`,

          'secondary'

        )}

      </details>

    `).join('')}

  `);

}


// =========================================
// 6. FEHLERTRAINING STARTEN
// =========================================

$('view').addEventListener('click', e => {

  const key = e.target

    .closest('[data-train]')

    ?.dataset.train;

  // Nur im Quizbereich zulassen

  if (

    key === undefined ||

    page !== 'quiz' ||

    (quiz && !quiz.finished)

  ) {

    return;

  }

  const groups = errorGroups();

  // Alle Fehler oder ausgewähltes Thema

  const rows = key === 'all'

    ? groups.flatMap(g => g[1])

    : groups[Number(key)]?.[1];

  // Vorhandenes Quiz-System verwenden

  if (rows?.length) {

    startQuiz(

      'Fehlertraining',

      rows.map(row => row.q)

    );

  }

});
function submitExam(expired) {

  if (!examRunning()) return;

  const z = quiz;

  const x = z.exam;

  // Countdown beenden

  clearInterval(x.timer);

  // =====================================
  // DOPPELTE AUSWERTUNG VERHINDERN
  // =====================================

  if (!x.result) {

    // Alle Fragen auswerten

    for (const [i, q] of z.questions.entries()) {

      q.ok = qCorrect(

        q,

        x.answers[i]

      );

      if (q.ok) {

        z.score++;

        z.points += q.qPoints;

      }

    }

    // ===================================
    // PROZENTZAHL BERECHNEN
    // ===================================

    const percent =

      100 * z.points / z.max;

    // ===================================
    // INDIVIDUELLEN NOTENSCHLÜSSEL
    // ANWENDEN
    // ===================================

    const grade = x.limits.length

      ? 1 + x.limits.filter(

          n => percent < n

        ).length

      : null;

    // ===================================
    // PRÜFUNGSERGEBNIS ERSTELLEN
    // ===================================

    x.result = {

      id: id(),

      title: z.title,

      date: today(),

      score: z.score,

      total: z.questions.length,

      qEarned: z.points,

      qMax: z.max,

      exam: true,

      grade,

      expired,

      seconds: Math.floor(

        (

          Math.min(

            Date.now(),

            x.end || Date.now()

          ) - x.start

        ) / 1000

      )

    };

  }

  const r = x.result;

  // =====================================
  // ERGEBNIS UND XP SPEICHERN
  // =====================================

  if (save(

    (_, p) => {

      // Prüfungsergebnis speichern
      // Fach und Thema der Prüfung speichern

      StudyStats.quizInfo(r, z);
      p.data.results.unshift(r);

      // Prüfungsfehler übernehmen

      recordErrors(
        p,
        z.questions
      );

    },
    expired

      ? 'Zeit abgelaufen. Prüfung gespeichert.'

      : 'Prüfung gespeichert.',

       'quiz:' + r.id,

    z

  )) {

    z.finished = true;

  }

  // Oberfläche nur im Quizbereich aktualisieren

  if (page === 'quiz') {

    render();

  }

}
// =========================================
// 12. DETAILLIERTE PRÜFUNGSAUSWERTUNG
// =========================================

function examSummary(z) {

  const x = z.exam;

  const r = x.result;

  return `

    <div class="stack">

      <strong>

        ${r.expired

          ? 'Zeit abgelaufen'

          : 'Prüfung abgegeben'}

        ·

        ${r.seconds} s

        ${r.grade

          ? ' · Note ' + r.grade

          : ''}

      </strong>

      <p>

        ${x.answers.length - examCount(x)}

        offen

        ·

        ${x.flags.size}

        markiert

      </p>

      ${z.questions.map(

        (q, i) => {

          const a = x.answers[i];

          // =================================
          // EIGENE ANTWORT LESBAR AUFBEREITEN
          // =================================

          const answer = a.map(

            (v, j) => {

              if (!v.trim()) {

                return '–';

              }

              // Freitext und Zahlen

              if (

                [

                  'free',

                  'gap',

                  'num'

                ].includes(q.qType)

              ) {

                return v;

              }

              // Zuordnungsaufgaben

              if (q.qType === 'pair') {

                return (

                  q.options[j].split('|')[0] +

                  ' → ' +

                  q.options[Number(v)].split('|')[1]

                );

              }

              // Auswahlfragen

              return q.options[Number(v)];

            }

          ).join(' · ');

          // =================================
          // EINZELNE FRAGE DARSTELLEN
          // =================================

          return `

            <details>

              <summary>

                ${i + 1}.

                ${x.flags.has(i)

                  ? '★ '

                  : ''}

                ${escape(q.question)}

                ·

                ${q.ok ? q.qPoints : 0}

                /

                ${q.qPoints} P.

              </summary>

              <p>

                Deine Antwort ·

                ${escape(

                  answer || 'Keine'

                )}

              </p>

              <p>

                Lösung ·

                ${escape(qSolution(q))}

              </p>

              <p>

                ${escape(q.qWhy)}

              </p>

            </details>

          `;

        }

      ).join('')}

    </div>

  `;

}
// =========================================
// 13. WARNUNG BEIM VERLASSEN DER PRÜFUNG
// =========================================

window.addEventListener(

  'beforeunload',

  e => {

    if (examRunning()) {

      e.preventDefault();

      e.returnValue = '';

    }

  }

);

// =========================================
// 14. ZEIT NACH TABWECHSEL ÜBERPRÜFEN
// =========================================

document.addEventListener(

  'visibilitychange',

  () => {

    if (

      !document.hidden &&

      examRunning()

    ) {

      examTick(quiz);

    }

  }

);

// =========================================
// 9. QUIZANSICHT
// =========================================

function quizStage() {

  if (!quiz) {

    return empty(

      'Wähle ein Quiz aus und starte eine Runde.'

    );

  }

  const z = quiz;

  // =====================================
  // ABGESCHLOSSENES QUIZ
  // =====================================

  if (z.finished) {

    const missed = z.questions.filter(

      q => !q.ok

    );

    return `

      <h3>

        ${z.score} von ${z.questions.length}
        richtig

      </h3>

      <p>

        ${z.points} / ${z.max} Punkte

        ·

        ${Math.round(

          100 * z.points / z.max

        )} %

      </p>
      ${z.exam

        ? examSummary(z)

        : ''

      }
      ${missed.length

        ? `

          <h3>

            Wiederhole diese Themen

          </h3>

          ${missed.map(

            q => `

              <details>

                <summary>

                  ${escape(

                    q.qTopic || q.subject

                  )}

                  ·

                  ${escape(q.question)}

                </summary>

                ${escape(qSolution(q))}

                <p>

                  ${escape(q.qWhy)}

                </p>

              </details>

            `

          ).join('')}

          ${button(

            'Fehler wiederholen',

            'id="q-repeat"'

          )}

        `

        : '<p>Alle Fragen richtig.</p>'

      }

    `;

  }

  // =====================================
  // AKTUELLE FRAGE
  // =====================================

  const q = z.questions[z.index];

  return `

    <small>

      Frage ${z.index + 1}

      von ${z.questions.length}

      ·

      ${escape(q.qLevel)}

      ·

      ${q.qPoints} P.

    </small>

    <progress

      max="${z.questions.length}"

      value="${

        z.index +

        Number(z.answer !== null)

      }"

    ></progress>

    <h3>

      ${escape(q.question)}

    </h3>

    ${q.qPic

      ? `<img

           class="note-photo"

           src="${notePhoto(q.qPic)}"

           alt="${escape(q.qAlt)}"

         >`

      : ''

    }

    ${z.answer === null

      ? `

        <form

          id="q-answer"

          class="stack"

        >

          ${qInputs(q)}

          <small role="alert"></small>

          ${submit('Prüfen')}

        </form>

      `

      : `

        <p role="status">

          ${q.ok

            ? 'Richtig!'

            : 'Noch nicht richtig.'}

        </p>

        <p>

          Lösung · ${escape(qSolution(q))}

        </p>

        <p>

          ${escape(q.qWhy)}

        </p>

        ${action(

          z.index + 1 === z.questions.length

            ? 'Ergebnis anzeigen'

            : 'Weiter',

          'next-question'

        )}

      `

    }

  `;

}
// =========================================
// 10. ANTWORTEN AUSWERTEN
// =========================================

$('view').addEventListener('submit', e => {

  // Nur das aktive Quizformular bearbeiten

  if (

    e.target.id !== 'q-answer' ||

    !quiz ||

    quiz.finished ||

    quiz.answer !== null

  ) {

    return;

  }

  e.preventDefault();

  const q = quiz.questions[quiz.index];

  const a = new FormData(

    e.target

  ).getAll('reply');

  // Leere Eingaben verhindern

  if (

    !a.length ||

    a.some(x => !x.trim())

  ) {

    e.target.querySelector(

      '[role=alert]'

    ).textContent =

      'Bitte antworte zuerst.';

    return;

  }

  // =====================================
  // NUMERISCHE ANTWORT
  // =====================================

   // =========================================
  // GEMEINSAME ANTWORTAUSWERTUNG
  // =========================================

  q.ok = qCorrect(q, a);
  // Antwort merken

  quiz.answer = a;

  // Punkte vergeben

  if (q.ok) {

    quiz.score++;

    quiz.points += q.qPoints;

  }

  // Rückmeldung anzeigen

  updateQuiz(

    '[data-action="next-question"]'

  );

});
// =========================================
// 11. QUIZ STARTEN
// =========================================

function startQuiz(mode, retry, config) {

  // Keine zweite Prüfung gleichzeitig starten

  if (examRunning()) return;
  // Individuelles Quiz erkennen

  const group = mode.startsWith('set:')

    ? JSON.parse(mode.slice(4))

    : null;

  const own =

    mode.startsWith('own:') || group;

  // Fach ermitteln

  const subject = group

    ? group[0]

    : own

      ? mode.slice(4)

      : mode;

  // =====================================
  // FRAGEN AUSWÄHLEN
  // =====================================

  const list = retry || (

    own

      ? data().quizzes

      : examples

  ).filter(

    q =>

      mode === 'mixed' ||

      (

        q.subject === subject &&

        (

          !group ||

          q.qTitle === group[1]

        )

      )

  );

  if (!list.length) {

    return announce(

      'Keine passenden Fragen.'

    );

  }

  // Einstellung für zufällige Reihenfolge

  const random =

    $('quiz-form')?.elements.random.checked ?? true;

  quizMode = mode;

  // =====================================
  // FRAGEN VORBEREITEN
  // =====================================

  const questions = (

    random

      ? shuffle(list)

      : list

  ).map(q => {

    const ids = q.options.map(

      (_, i) => i

    );

    return {

      ...q,

      ok: false,

      qType: q.qType || 'one',

      qPoints: q.qPoints || 1,

      qLevel: q.qLevel || 'Mittel',

      qKeys: q.qKeys || [q.correct],

      indices: q.qType === 'bool'

        ? ids

        : shuffle(ids)

    };

  });

  // =====================================
  // QUIZSTATUS INITIALISIEREN
  // =====================================

  quiz = {
    // Startzeit des Quizversuchs

    statStart: StudyStats.time('quiz'),
    title: mode === 'mixed'

      ? 'Gemischtes Beispielquiz'

      : subject,

    questions,

    index: 0,

    answer: null,

    finished: false,

    score: 0,

    points: 0,

    max: questions.reduce(

      (sum, q) => sum + q.qPoints,

      0

    )

  };
  // =========================================
  // STUDYPRO – PRÜFUNG INITIALISIEREN
  // =========================================

  if (config) {

    const z = quiz;

    const start = Date.now();

    z.exam = {

      // Übergebene Prüfungseinstellungen

      ...config,

      // Prüfungsbeginn

      start,

      // Absoluter Abgabezeitpunkt

      end: config.minutes

        ? start + config.minutes * 60000

        : 0,

      // Für jede Frage eine eigene Antwortliste

      answers: questions.map(

        () => []

      ),

      // Markierte Fragen

      flags: new Set()

    };

    // Countdown nur bei aktivem Zeitlimit

    if (z.exam.end) {

      z.exam.timer = setInterval(

        () => examTick(z),

        250

      );

    }

    // Prüfungsansicht öffnen

    render();

    return;

  }
  updateQuiz('input,select');

}

// =========================================
// 12. FEHLERWIEDERHOLUNG
// =========================================

$('view').addEventListener('click', e => {

  if (

    e.target.closest('#q-repeat') &&

    quiz?.finished

  ) {

    startQuiz(

      quizMode,

      quiz.questions.filter(

        q => !q.ok

      )

    );

  }

});
// =========================================
// 13. QUIZ-HAUPTSEITE
// =========================================

function quizScreen() {
  // =========================================
  // LAUFENDE PRÜFUNG ANZEIGEN
  // =========================================

  if (examRunning()) {

    return panel(

      '<div id="exam-box" class="stack"></div>'

    );

  }
  const q = editable('quizzes');

  const own = data().quizzes;

  // =====================================
  // INDIVIDUELLE QUIZGRUPPEN
  // =====================================

  const sets = new Set(

    own

      .filter(x => x.qTitle)

      .map(

        x => JSON.stringify([

          x.subject,

          x.qTitle

        ])

      )

  );

  // =====================================
  // VERFÜGBARE QUIZ AUSWÄHLEN
  // =====================================

  const choices =

    option(

      'mixed',

      'Gemischtes Beispielquiz',

      quizMode

    ) +

    subjects(examples).map(

      s => option(

        s,

        s,

        quizMode

      )

    ).join('') +

    subjects(own).map(

      s => option(

        'own:' + s,

        'Eigene Fragen · ' + s,

        quizMode

      )

    ).join('') +

    [...sets].map(

      s => option(

        'set:' + s,

        JSON.parse(s).join(' · '),

        quizMode

      )

    ).join('');

  // =====================================
  // QUIZ-OBERFLÄCHE
  // =====================================

  return `

    <div class="columns">

      ${panel(`

        <h2>Wissen testen</h2>

        <form id="quiz-form">

          <label>

            Quiz

            <select name="mode">

              ${choices}

            </select>

          </label>

          <label class="check">

            <input

              type="checkbox"

              name="random"

              checked

            >

            Fragen mischen

          </label>
          <label>

            Modus

            <select name="run">

              <option value="learn">

                Lernen

              </option>

              <option value="exam">

                Prüfung

              </option>

            </select>

          </label>

          <fieldset id="exam-settings" disabled>

            <legend>

              Prüfung

            </legend>

            <label>

              Minuten (0 = unbegrenzt)

              <input

                name="minutes"

                type="number"

                min="0"

                max="240"

                value="0"

                required

              >

            </label>

            <label>

              Prozentgrenzen für Noten 1 bis 5
              (leer = keine Note)

              <input

                name="limits"

                placeholder="92 81 67 50 30"

              >

            </label>

            <small>

              Offene Fragen zählen 0 Punkte.

              Die Zeit läuft beim Seitenwechsel weiter.

              Neuladen und Profilwechsel beenden
              den offenen Versuch.

            </small>

          </fieldset>
          ${submit('Quiz starten')}

        </form>

        <div

          id="quiz-stage"

          class="stack"

        >

          ${quizStage()}

        </div>

      `)}

      ${entryForm(

        'quizzes',

        'Eigene Frage erstellen',

        input(

          'Frage',

          'question',

          q.question,

          'required maxlength="500"'

        ) +

        input(

          'Fach',

          'subject',

          q.subject,

          'maxlength="100"'

        ) +

        qEditor(q),

        'Frage speichern'

      )}

    </div>

    <h2>Deine Fragen</h2>

    <div class="stack">

      ${own.map(

        x => `

          <article class="item row between">

            <div>

              ${pill(x.subject)}

              ${pill(

                qTypes()[x.qType] ||

                'Single Choice'

              )}

              <h3>

                ${escape(x.question)}

              </h3>

              ${escape(x.qTitle)}

            </div>

            ${controls('quizzes', x)}

          </article>

        `

      ).join('') ||

      empty('Noch keine eigenen Fragen.')}

    </div>
    <div id="error-training">

      ${errorPanel()}

    </div>
    <h2>Letzte Quizversuche</h2>

    <div

      class="stack"

      id="q-history"

    >

      ${qHistory()}

    </div>

  `;

}
// =========================================
// 14. QUIZVERLAUF
// =========================================

function qHistory() {

  return data().results

    .slice()

    .sort(

      (a, b) => b.date.localeCompare(a.date)

    )

    .slice(0, 8)

    .map(

      r => `

        <div class="item">

          ${escape(r.title)}

          ·

          ${dateLabel(r.date)}

          ·

          ${r.score}/${r.total} richtig

          ${

            Number.isInteger(r.qEarned) &&

            Number.isInteger(r.qMax)

              ? ' · ' +

                r.qEarned +

                '/' +

                r.qMax +

                ' Punkte'

              : ''

          }
          ${r.exam

            ? ' · Prüfung' +

              (

                r.grade

                  ? ' · Note ' +

                    escape(r.grade)

                  : ''

              )

            : ''

          }
        </div>

      `

    ).join('') ||

    empty('Noch keine Versuche.');

}

// =========================================
// 15. QUIZANZEIGE AKTUALISIEREN
// =========================================

function updateQuiz(focus) {

  $('quiz-stage').innerHTML = quizStage();
  // Persönliches Fehlertraining aktualisieren

  $('error-training').innerHTML = errorPanel();
  $('quiz-stage')

    .querySelector(focus)

    ?.focus();

}

// =========================================
// 16. NÄCHSTE FRAGE ODER ABSCHLUSS
// =========================================

function nextQuestion() {

  if (

    !quiz ||

    quiz.finished ||

    quiz.answer === null

  ) {

    return;

  }

  // Weitere Frage verfügbar

  if (

    quiz.index + 1 < quiz.questions.length

  ) {

    quiz.index++;

    quiz.answer = null;

    return updateQuiz('input,select');

  }

  // =====================================
  // ERGEBNIS ERSTELLEN
  // =====================================

  const result = {

    id: id(),

    title: quiz.title,

    date: today(),

    score: quiz.score,

    total: quiz.questions.length,

    qEarned: quiz.points,

    qMax: quiz.max

  };

  // =====================================
  // ERGEBNIS UND XP SPEICHERN
  // =====================================

  if (save(

     (_, p) => {

      // Quizversuch speichern
      // Fach, Thema und Lernzeit übernehmen

      StudyStats.quizInfo(result, quiz);
      p.data.results.unshift(result);

      // Persönliche Fehlerliste aktualisieren

      recordErrors(
        p,
        quiz.questions
      );

    },
    'Quizversuch gespeichert.',

        'quiz:' + result.id,

    quiz

  )) {

    quiz.finished = true;

    updateQuiz('button');

    $('q-history').innerHTML = qHistory();

  }

}

const prompts = [
  ['Lernzettel zusammenfassen', 'Fasse den Lernzettel in Stichpunkten zusammen.'],
  ['Lernfrage erstellen', 'Erstelle eine Lernfrage zum Lernzettel.'],
  ['Lerntipps', 'Welche Lerntipps helfen beim Auswendiglernen?']
];

const explanations = [
  [/photosynthese|fotosynthese|chloroplast/, 'Bei der Photosynthese nutzen Pflanzen Lichtenergie. Aus Wasser und Kohlenstoffdioxid bilden sie Glukose. Dabei geben sie Sauerstoff ab.'],
  [/bruch|brüc|nenner/, 'Der Nenner gibt die Anzahl gleich großer Teile an. Der Zähler sagt, wie viele Teile gemeint sind. Zum Addieren bringst du die Brüche auf denselben Nenner: ½ + ¼ = ²⁄₄ + ¼ = ¾.'],
  [/prozent/, 'Prozent bedeutet „von hundert“. 15 % von 200 sind 200 × 15 ÷ 100 = 30.'],
  [/simple past|englische vergangenheit/, 'Das Simple Past beschreibt abgeschlossene Handlungen in der Vergangenheit. Regelmäßige Verben enden meist auf -ed, zum Beispiel work → worked.'],
  [/lerntipp|lernmethode|auswendig|wiederhol/, 'Lies einen kurzen Abschnitt. Deck ihn ab und erkläre ihn aus dem Gedächtnis. Prüfe danach deine Antwort und wiederhole schwierige Stellen am nächsten Tag.']
];

function chatContent() {
  return '<p class="bubble">Wähle einen Lernzettel aus oder stell eine Frage.</p>' + chat.map((item, index) => `
    <div class="bubble ${item.user ? 'user' : ''}">
      <p class="pre">${escape(item.text)}</p>
      ${item.card ? `<details><summary>Lösung anzeigen</summary><p>${escape(item.card.back)}</p></details>
        ${isVisible('cards') ? button(item.saved ? 'Karte gespeichert' : 'Als Karteikarte speichern',
          `data-action="save-chat-card" data-index="${index}" ${item.saved ? 'disabled' : ''}`, 'secondary') : ''}` : ''}
    </div>
  `).join('');
}

function assistantScreen() {
  return panel(`
    <h2>Lernassistent</h2>
    <p class="muted">Der Assistent durchsucht Lernzettel und verwendet vorbereitete Erklärungen. Alles läuft regelbasiert im Browser, ohne externe KI-API.</p>
    <label>Quelle auswählen<select id="source-note">
      ${option('', 'Passenden Lernzettel suchen', sourceId)}
      ${data().notes.map(note => option(note.id, note.title, sourceId)).join('')}
    </select></label>
    <div class="row">${prompts.map(([label], index) => button(label, `data-prompt="${index}"`, 'secondary')).join('')}</div>
    <div class="stack" id="chat" role="log" aria-label="Chatverlauf">${chatContent()}</div>
    <form id="assistant-form">
      ${input('Deine Frage', 'question', '', 'required maxlength="600" placeholder="z. B. Erkläre Photosynthese"')}
      <div>${submit('Frage senden')}</div>
    </form>
  `);
}

function respond(question) {
  const lower = question.toLowerCase();
  const summary = /fasse|zusammenfass|stichpunkt/.test(lower);
  const practice = /lernfrage|quizfrage|karteikarte|abfragen/.test(lower);
  const ignore = new Set(['den', 'der', 'das', 'die', 'von', 'und', 'wie', 'was', 'zum', 'bitte',
    'erkläre', 'finde', 'fasse', 'zusammen', 'lernzettel', 'stichpunkten', 'erstelle', 'eine', 'lernfrage']);
  const words = [...new Set((lower.match(/[\p{L}\d]{3,}/gu) || []).filter(word => !ignore.has(word)))];
  const score = value => words.filter(word => value.toLowerCase().includes(word)).length;
  const matches = data().notes.map(note => ({
    note, score: 3 * score(note.title + ' ' + note.subject) + score(note.body)
  })).sort((a, b) => b.score - a.score);

  const first = matches[0];
  const source = getEntry('notes', sourceId) || (first?.score > 0 ? first.note : null)
    || ((summary || practice) && data().notes.length === 1 ? data().notes[0] : null);

  if (source) {
    const lines = source.body.split(/\n+|(?<=[.!?])\s+/).map(line => line.trim()).filter(Boolean);
    const ranked = lines.map((line, index) => ({ line, index, score: score(line) }))
      .sort((a, b) => b.score - a.score || a.index - b.index);

    if (practice) {
      for (const { line } of ranked) {
        if (line.length > 330) continue;
        const terms = [...line.matchAll(/[\p{L}]{5,}/gu)].sort((a, b) => b[0].length - a[0].length);
        const term = terms.find(item => words.includes(item[0].toLowerCase())) || terms[0];
        if (!term) continue;
        const front = line.slice(0, term.index) + '___' + line.slice(term.index + term[0].length);
        return { text: `Lückentext aus „${source.title}“\n\n${front}`, card: { subject: source.subject, front, back: term[0] } };
      }
      return { text: 'Ergänze einen kurzen Satz mit einem Fachbegriff, damit ich eine Lücke bilden kann.' };
    }

    const selected = (summary ? ranked : ranked.filter(item => item.score > 0)).slice(0, 4);
    if (selected.length) {
      selected.sort((a, b) => a.index - b.index);
      const points = selected.map(({ line }) => '• ' + (line.length > 350 ? line.slice(0, 349) + '…' : line));
      return { text: `${summary ? 'Stichpunkte' : 'Passende Textstellen'} aus „${source.title}“\n\n${points.join('\n')}` };
    }
  }

  if (summary || practice) return { text: 'Wähle zuerst einen Lernzettel aus oder lege einen neuen an.' };
  return {
    text: explanations.find(([pattern]) => pattern.test(lower))?.[1]
      || 'Dazu finde ich keine passende Textstelle. Lege einen Lernzettel an oder frage mich nach Photosynthese, Brüchen, Prozentrechnung, Simple Past oder Lerntipps.'
  };
}

function ask(question) {
  chat.push({ text: question, user: true }, respond(question));
  chat = chat.slice(-40);
  $('chat').innerHTML = chatContent();
  $('chat').scrollTop = $('chat').scrollHeight;
}

function shareScreen() {
  const entries = materials.flatMap(type => data()[type].map(item => [type, item]));
  return `<div class="columns">
    ${panel(`<h2>Lernmaterial teilen</h2><p class="muted">Wähle die Einträge aus, die du als Datei weitergeben willst.</p>
      ${entries.length ? `<form id="export-form">
        <div class="row">${action('Alle auswählen', 'select-all')}${action('Auswahl aufheben', 'select-none')}</div>
        ${entries.map(([type, item]) => `<label class="item check">
          <input type="checkbox" name="entry" value="${escape(JSON.stringify([type, item.id]))}" checked>
          <span>${escape(item.title || item.front || item.question)} <small>· ${labels[type]}</small></span>
        </label>`).join('')}
        <div>${submit('Auswahl herunterladen')}</div>
      </form>` : empty('Erstelle zuerst Lernmaterialien.')}`)}
       ${panel(`

      <h2>Private Sicherung</h2>

      <p>

        Aktives Profil:

        <strong>

          ${escape(profile().name)}

        </strong>

      </p>


      <p class="muted">

        Enthält Lerninhalte, Noten, Profilbild,
        Einstellungen, Fachziele und XP.

        Die JSON-Datei ist unverschlüsselt.

        Zum Weitergeben bitte
        „Lernmaterial teilen“ verwenden.

      </p>


      <div class="stack">

        ${action(
          'Aktives Profil sichern',
          'backup'
        )}

        ${action(
          'Alle Profile dieses Bereichs sichern',
          'backup-all'
        )}

      </div>


      <h3>Sicherung oder Lernmaterial öffnen</h3>


      <p>

        Neue Sicherungen werden als zusätzliche
        Profile geladen.

        Vor dem Speichern erscheint eine Vorschau.

      </p>


      <label>

        Datei auswählen

        <input

          id="import-file"

          type="file"

          accept=".json,application/json"

        >

      </label>

    `)}


    ${panel(`

      <h2>Lernfortschritt</h2>


      <p>

        ${pill(
          profile().progress.xp + ' XP insgesamt'
        )}

      </p>


      <p class="muted">

        Tagesübersicht mit Aufgaben, Quiz und XP.

      </p>


      <div>

        ${action(
          'Fortschritt als CSV herunterladen',
          'export-progress'
        )}

      </div>

    `)}

  </div>`;

}


// =========================================
// STUDYPRO – DATEIEN EXPORTIEREN
// =========================================

function download(kind, entries) {

  try {

    // =========================================
    // DATEITYP BESTIMMEN
    // =========================================

    const backup = kind === 'profile-backup';


    // =========================================
    // DATEIINHALT ERSTELLEN
    // =========================================

    const payload = {

      app: 'StudyPro',

      version: backup ? 3 : 2,

      kind,

      createdAt: new Date().toISOString(),


      // Private Sicherungen enthalten
      // die vollständigen Profildaten.
      //
      // Geteilte Lernmaterialien enthalten
      // ausschließlich ausgewählte Lerninhalte.

      data: backup

        ? entries

        : Object.fromEntries(

            materials.map(type => [

              type,

              entries[type].map(

                item => cleanEntry(type, item)

              )

            ])

          )

    };


    // =========================================
    // JSON-DATEI ERSTELLEN
    // =========================================

    const blob = new Blob(

      [JSON.stringify(payload)],

      {

        type: 'application/json'

      }

    );


    // =========================================
    // DOWNLOAD VORBEREITEN
    // =========================================

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;


    const prefix = backup

      ? 'sicherung'

      : 'lernmaterial';


    // Zeitstempel im Dateinamen verwenden.

    link.download =

      'studypro-' +

      prefix +

      '-' +

      Date.now() +

      '.json';


    // =========================================
    // DOWNLOAD AUSLÖSEN
    // =========================================

    try {

      document.body.append(link);

      link.click();


      announce(

        'Download angefordert. Prüfe deinen Downloadordner.'

      );


    } finally {

      // Temporäres Element entfernen.

      link.remove();


      // Temporäre Download-Adresse freigeben.

      setTimeout(

        () => URL.revokeObjectURL(url),

        30000

      );

    }


  } catch {

    announce(

      'Download fehlgeschlagen. Prüfe den Browserspeicher.'

    );

  }

}


// =========================================
// STUDYPRO – PROFILSICHERUNG ERSTELLEN
// =========================================

function exportBackup(all) {

  try {

    // =========================================
    // SPEICHERZUSTAND ÜBERPRÜFEN
    // =========================================

    if (

      lastSnapshot === undefined ||

      localStorage.getItem(storageKey)
        !== lastSnapshot

    ) {

      return announce(

        'Speicherstand unklar. Sichere offene Eingaben und lade neu.'

      );

    }


    // =========================================
    // ZU SICHERNDE PROFILE AUSWÄHLEN
    // =========================================

    const snapshot = {

      active: state.active,

      profiles: all

        ? state.profiles

        : [profile()]

    };


    // =========================================
    // BESTÄTIGUNG BEI ALLEN PROFILEN
    // =========================================

    if (

      all &&

      !window.confirm(

        'Alle ' +

        snapshot.profiles.length +

        ' Profile dieses Bereichs inklusive Noten und Bildern sichern? ' +

        'Die Datei ist unverschlüsselt.'

      )

    ) {

      return;

    }


    // =========================================
    // SICHERUNG HERUNTERLADEN
    // =========================================

    download(

      'profile-backup',

      snapshot

    );


  } catch {

    announce(

      'Auf den aktuellen Speicherstand konnte nicht zugegriffen werden.'

    );

  }

}


// =========================================
// STUDYPRO – IMPORTZUSAMMENFASSUNG
// =========================================

function backupSummary(entries) {

  return types.map(

    type =>

      labels[type] +

      ': ' +

      entries[type].length

  ).join(' · ');

}


// =========================================
// STUDYPRO – PROFILE WIEDERHERSTELLEN
// =========================================

function restoreProfiles(source) {

  // =========================================
  // GRUNDSTRUKTUR ÜBERPRÜFEN
  // =========================================

  checkStorage(

    isRecord(source) &&

    Array.isArray(source.profiles)

  );


  // =========================================
  // EINZELNE PROFILE ÜBERPRÜFEN
  // =========================================

  for (const p of source.profiles) {

    checkStorage(

      isRecord(p) &&

      isRecord(p.settings) &&

      isRecord(p.data)

    );


    // Alle unterstützten Datentypen
    // müssen vorhanden sein.

    checkStorage(

      types.every(

        type => Array.isArray(p.data[type])

      )

    );


    // =========================================
    // FORTSCHRITT ÜBERPRÜFEN
    // =========================================

    checkStorage(

      isRecord(p.progress) &&

      validXP(p.progress.xp)

    );


    checkStorage(

      isRecord(p.progress.days) &&

      isRecord(p.progress.subjects)

    );


    // =========================================
    // PROFILBILD ÜBERPRÜFEN
    // =========================================

    checkStorage(

      p.avatar === null ||

      (

        typeof p.avatar === 'string' &&

        p.avatar.startsWith(
          'data:image/jpeg;base64,'
        )

      )

    );


    // =========================================
    // AUSGEBLENDETE BEREICHE ÜBERPRÜFEN
    // =========================================

    checkStorage(

      p.settings.hiddenPages === undefined ||

      (

        Array.isArray(p.settings.hiddenPages) &&

        p.settings.hiddenPages.every(

          key => typeof key === 'string'

        )

      )

    );


    // =========================================
    // DESIGNEINSTELLUNGEN ÜBERPRÜFEN
    // =========================================

           for (const key of [

      'color',

      'shape',

      'modus',

      'size',

      'density',

      'motion',

           'contrast',

      'sidebar',

      'mascotName'
    ]) {
      checkStorage(

        p.settings[key] === undefined ||

        typeof p.settings[key] === 'string'

      );

    }


    // =========================================
    // EINTRAGS-IDs ÜBERPRÜFEN
    // =========================================

    for (const type of types) {

      checkStorage(

        p.data[type].every(

          item =>

            isRecord(item) &&

            text(item.id, 100)

        )

      );

    }

  }


  // =========================================
  // ZENTRALE PRÜFUNG AUS SCHRITT 2
  // =========================================

  const incoming = decodeState(source);


  // =========================================
  // VORHANDENE PROFILNAMEN SAMMELN
  // =========================================

  const names = new Set(

    state.profiles.map(

      p => p.name.toLowerCase()

    )

  );


  let selected;

  const totals = blank();


  // =========================================
  // UNABHÄNGIGE PROFILKOPIEN ERSTELLEN
  // =========================================

  const copies = incoming.profiles.map(p => {

    let n = 1;

    let name;


    // Eindeutigen Profilnamen erstellen.

    do {

      const suffix = n === 1

        ? ' (Kopie)'

        : ' (Kopie ' + n + ')';


      name =

        p.name.slice(

          0,

          50 - suffix.length

        ).trimEnd() +

        suffix;


      n++;


    } while (

      names.has(name.toLowerCase())

    );


    names.add(

      name.toLowerCase()

    );


    // Neue Profil-ID erzeugen.
    // Bestehende Profile bleiben erhalten.

    const copy = {

      ...p,

      id: id(),

      name

    };


    // Ursprünglich aktives Profil merken.

    if (p.id === incoming.active) {

      selected = copy;

    }


    // Anzahl der Lerninhalte erfassen.

    for (const type of types) {

      totals[type] = totals[type].concat(

        p.data[type]

      );

    }


    return copy;

  });


  // =========================================
  // IMPORTZIEL BESTIMMEN
  // =========================================

  const destination =

    storageKey === guestStorageKey

      ? 'Gastbereich'

      : 'angemeldetes Konto';


  // =========================================
  // IMPORTVORSCHAU ERSTELLEN
  // =========================================

  const preview = [

    'Ziel: ' + destination,

    'Neue Profile: ' + copies.length,


    ...copies.slice(0, 5).map(

      p =>

        p.name +

        ' · ' +

        p.progress.xp +

        ' XP'

    ),


    copies.length > 5

      ? 'Weitere Profile: ' + (copies.length - 5)

      : '',


    backupSummary(totals),


    'Einstellungen, Bilder und Fortschritt werden mitkopiert.',


    'Bestehende Profile bleiben erhalten. Keine XP werden addiert.',


    'Danach aktiv: ' + selected.name,


    'Jetzt als Kopie wiederherstellen?'

  ].filter(Boolean).join('\n');


  // =========================================
  // NUTZERBESTÄTIGUNG ABWARTEN
  // =========================================

  if (!window.confirm(preview)) {

    return;

  }


  // =========================================
  // GEPRÜFTE PROFILE SPEICHERN
  // =========================================

  if (

    save(

      draft => {

        draft.profiles.push(...copies);

        draft.active = selected.id;

      },

      'Sicherung als Kopie wiederhergestellt.'

    )

  ) {

    // Laufende Quiz, Suchfilter und
    // temporäre Profildaten zurücksetzen.

    resetProfileView();


    // Wiederhergestellte Profile anzeigen.

    navigate('profiles');

  }

}


// =========================================
// STUDYPRO – ÄLTERE DATEIEN IMPORTIEREN
// =========================================

function importEntries(payload) {

  let source;

  let keys;


  // =========================================
  // STUDYPRO-VERSION 2 ERKENNEN
  // =========================================

  if (

    payload.app === 'StudyPro' &&

    payload.version === 2 &&

    [

      'materials',

      'backup'

    ].includes(payload.kind)

  ) {

    source = payload.data;


    keys = payload.kind === 'backup'

      ? types

      : materials;


  } else if (

    // Ältere StudyPro-Dateien ohne
    // Versionsnummer unterstützen.

    !Object.hasOwn(payload, 'app') &&

    !Object.hasOwn(payload, 'version') &&

    [

      'notes',

      'cards',

      'tasks',

      'grades'

    ].every(

      key => Array.isArray(payload[key])

    )

  ) {

    source = payload;


    keys = types.filter(

      key => Object.hasOwn(source, key)

    );


  } else {

    throw new Error('format');

  }


  // =========================================
  // LERNINHALTE ÜBERPRÜFEN
  // =========================================

  checkStorage(

    isRecord(source) &&

    keys.every(

      key => Array.isArray(source[key])

    )

  );


  const subset = Object.fromEntries(

    keys.map(

      key => [key, source[key]]

    )

  );


  const incoming = prepareProfile({

    name: 'Import',

    data: subset

  }).data;


  // =========================================
  // DOPPELTE EINTRÄGE ERKENNEN
  // =========================================

  const additions = blank();

  let skipped = 0;


  for (const type of keys) {

    const known = new Set(

      data()[type].map(

        item => item.id

      )

    );


    for (const item of incoming[type]) {

      if (known.has(item.id)) {

        skipped++;

      } else {

        additions[type].push(

          cleanEntry(type, item)

        );

      }

    }

  }


  // =========================================
  // LEEREN IMPORT VERHINDERN
  // =========================================

  if (

    !types.some(

      key => additions[key].length

    )

  ) {

    return announce(

      'Keine neuen Einträge. Gleiche IDs werden übersprungen.'

    );

  }


  // =========================================
  // IMPORTVORSCHAU
  // =========================================

  const preview = [

    'Ergänzen in: ' + profile().name,

    backupSummary(additions),

    'Bereits vorhandene IDs übersprungen: ' + skipped,

    'Bestehende Einträge, XP und Einstellungen bleiben unverändert.',

    'Jetzt importieren?'

  ].join('\n');


  if (!window.confirm(preview)) {

    return;

  }


  // =========================================
  // NEUE EINTRÄGE SPEICHERN
  // =========================================

  if (

    save(

      (draft, active) => {

        for (const type of types) {

          active.data[type] =

            active.data[type].concat(

              additions[type]

            );

        }

      },

      'Lerninhalte importiert.'

    )

  ) {

    render();

  }

}


// =========================================
// STUDYPRO – DATEI EINLESEN
// =========================================

// =========================================
// STUDYPRO – IMPORTSTATUS
// =========================================

// Verhindert mehrere gleichzeitig laufende
// Dateiimporte.

let importRunning = false;


// =========================================
// STUDYPRO – SICHERER DATEIIMPORT
// =========================================

async function importFile(file) {

  // =========================================
  // DATEIAUSWAHL ÜBERPRÜFEN
  // =========================================

  if (!file || importRunning) {

    return;

  }


  // =========================================
  // SPEICHERSPERRE ÜBERPRÜFEN
  // =========================================

  if (lastSnapshot === undefined) {

    return announce(

      'Speichern ist gesperrt.',

      'error'

    );

  }


  // =========================================
  // AKTUELLEN SPEICHERZUSTAND MERKEN
  // =========================================

  const target = state;

  const key = storageKey;


  // =========================================
  // DATEIAUSWAHL ERMITTELN
  // =========================================

  const input = $('import-file');


  // =========================================
  // DOPPELTE IMPORTVORGÄNGE VERHINDERN
  // =========================================

  importRunning = true;


  if (input) {

    input.disabled = true;

  }


  // =========================================
  // LADEANZEIGE ERSTELLEN
  // =========================================

  const progress = document.createElement('p');


  progress.className = 'study-loading';


  progress.setAttribute(

    'role',

    'status'

  );


  progress.textContent =

    'Datei wird geprüft …';


  // Die Ladeanzeige unmittelbar vor dem
  // Dateiauswahlfeld einfügen.

  input?.before(progress);


  try {

    // =========================================
    // DATEI EINLESEN
    // =========================================

    const payload = JSON.parse(

      (await file.text()).replace(

        /^\uFEFF/,

        ''

      )

    );


    // =========================================
    // PROFIL- UND SEITENWECHSEL ERKENNEN
    // =========================================

    if (

      state !== target ||

      storageKey !== key ||

      page !== 'share'

    ) {

      return announce(

        'Profil oder Ansicht geändert. Wähle die Datei erneut.',

        'warning'

      );

    }


       // =========================================
    // STUDYPRO – DATEISTRUKTUR VALIDIEREN
    // =========================================

    checkStorage(

      isRecord(payload)

    );


    // =========================================
    // DATEITYP ERMITTELN
    // =========================================

    const fullBackup =

      payload.app === 'StudyPro' &&

      payload.version === 3 &&

      payload.kind === 'profile-backup';


    // =========================================
    // ECHTE KALENDERDATEN ÜBERPRÜFEN
    // =========================================

    function realDate(value) {

      // Das Datum muss ein Text im Format
      // JJJJ-MM-TT sein.

      if (

        typeof value !== 'string' ||

        !/^\d{4}-\d{2}-\d{2}$/.test(value) ||

        value.startsWith('0000-')

      ) {

        return false;

      }


      // =========================================
      // DATUM ZEITZONENUNABHÄNGIG EINLESEN
      // =========================================

      const parsed = new Date(

        value + 'T00:00:00Z'

      );


      // =========================================
      // KALENDERDATUM VERGLEICHEN
      // =========================================

      // JavaScript kann ein ungültiges Datum
      // automatisch auf einen anderen Tag
      // verschieben.
      //
      // Durch den Vergleich mit dem ursprünglichen
      // Datum werden solche Abweichungen erkannt.

      return (

        Number.isFinite(

          parsed.getTime()

        ) &&

        parsed.toISOString().slice(0, 10)

          === value

      );

    }


    // =========================================
    // DATUMSANGABEN DER LERNINHALTE PRÜFEN
    // =========================================

    function validDates(entries) {

      checkStorage(

        isRecord(entries)

      );


      // =========================================
      // AUFGABEN UND QUIZVERSUCHE ERMITTELN
      // =========================================

      const tasks = entries.tasks ?? [];

      const results = entries.results ?? [];


      checkStorage(

        Array.isArray(tasks) &&

        Array.isArray(results)

      );


      // =========================================
      // AUFGABENTERMINE ÜBERPRÜFEN
      // =========================================

      // Aufgaben dürfen weiterhin auch ohne
      // Termin gespeichert und importiert werden.

      return tasks.every(

        task =>

          isRecord(task) &&

          (

            task.date == null ||

            task.date === '' ||

            realDate(task.date)

          )

      )


      // =========================================
      // QUIZVERSUCHE ÜBERPRÜFEN
      // =========================================

      && results.every(

        result =>

          isRecord(result) &&

          realDate(result.date)

      );

    }


    // =========================================
    // VOLLSTÄNDIGE PROFILSICHERUNG
    // =========================================

    if (fullBackup) {

      // =========================================
      // PROFILLISTE ÜBERPRÜFEN
      // =========================================

      checkStorage(

        Array.isArray(payload.data?.profiles)

      );


      // =========================================
      // JEDES GESICHERTE PROFIL ÜBERPRÜFEN
      // =========================================

      for (const saved of payload.data.profiles) {

        checkStorage(

          isRecord(saved)

        );


        // =========================================
        // AUFGABEN, QUIZ UND TAGESFORTSCHRITTE
        // =========================================

        if (

          !validDates(saved.data) ||

          !Object.keys(

            saved.progress?.days ?? {}

          ).every(realDate)

        ) {

          // Der gesamte Import wird vor dem
          // Speichern abgebrochen.

          return announce(

            'Ungültiges Datum in der Sicherung. Kein Profil importiert.',

            'error'

          );

        }

      }


      // =========================================
      // PROFILSICHERUNG WIEDERHERSTELLEN
      // =========================================

      // Bestehende Wiederherstellungsfunktion
      // aus Schritt 3 weiterverwenden.

      restoreProfiles(

        payload.data

      );


    } else {

      // =========================================
      // LERNMATERIAL UND ÄLTERE SICHERUNGEN
      // =========================================

      const entries =

        payload.app === 'StudyPro'

          ? payload.data

          : payload;


      // =========================================
      // DATUMSANGABEN ÜBERPRÜFEN
      // =========================================

      if (!validDates(entries)) {

        return announce(

          'Ungültiges Aufgaben- oder Quizdatum. Import abgebrochen.',

          'error'

        );

      }


      // =========================================
      // GEPRÜFTE LERNINHALTE IMPORTIEREN
      // =========================================

      importEntries(payload);

    }


  } catch {

    // =========================================
    // FEHLERHAFTE DATEI
    // =========================================

    announce(

      'Import fehlgeschlagen. Prüfe Dateiformat und Version.',

      'error'

    );


  } finally {

    // =========================================
    // IMPORTSTATUS ZURÜCKSETZEN
    // =========================================

    // Dieser Abschnitt wird auch bei einem
    // Fehler oder Abbruch ausgeführt.

    importRunning = false;


    // Ladeanzeige entfernen.

    progress.remove();


    // Dateiauswahl wieder aktivieren.

    if (input) {

      input.disabled = false;

    }

  }

}
// =========================================
// STUDYPRO – LERNPROFILE LÖSCHEN
// =========================================

function canRemoveProfile() {
  return (
    storageKey !== guestStorageKey &&
    lastSnapshot !== undefined &&
    window.studyProOwnsStorage?.(storageKey) === true
  );
}

// =========================================
// PROFIL-LÖSCHBUTTON
// =========================================

$('view').addEventListener('click', event => {
  const pid = event.target
    .closest('button')
    ?.dataset.removeProfile;

  if (!pid) return;

  if (page !== 'profiles') return;

  if (!canRemoveProfile()) return;

  const key = storageKey;

  const item = state.profiles.find(
    p => p.id === pid
  );

  if (!item) return;

  const active = state.active === pid;

  // Anmeldung und Profil erneut überprüfen

  if (
    storageKey !== key ||
    !canRemoveProfile() ||
    !state.profiles.includes(item)
  ) {
    return;
  }

  // Profil entfernen

  if (!save(
    draft => {
      draft.profiles = draft.profiles.filter(
        p => p.id !== pid
      );

      // Falls das letzte Profil gelöscht wurde

      if (!draft.profiles.length) {
        draft.profiles.push(
          prepareProfile({
            id: id(),
            name: 'Mein Lernprofil'
          })
        );
      }

      // Aktives Profil wechseln

      if (active) {
        draft.active = draft.profiles[0].id;
      }
    },

    'Lernprofil lokal gelöscht. Für die Cloud jetzt synchronisieren.'

  )) return;

  // Zugehörige Lernzettel-Entwürfe entfernen

  try {
    const prefix = draftPrefix(key, pid);

    for (const k of Object.keys(sessionStorage)) {
      if (k.startsWith(prefix)) {
        sessionStorage.removeItem(k);
      }
    }
  } catch {}

  // Oberfläche aktualisieren

  if (active) {
    resetProfileView();
  }

  render();
});
function profilesScreen() {
  return `<div class="columns">
      ${StudyBadges.view()}
    ${panel(`<h2>Meine Profile</h2>
      <div>${go('Allgemeine Einstellungen', 'settings')}</div>
      <p class="muted">Design, Lernbereiche und Maskottchen für das aktive Profil.</p>
      ${state.profiles.map(item => `<article class="item row between">
              <div class="row">

          <span
            ${item.id === state.active
              ? 'id="active-avatar"'
              : ''}
          >

            ${avatar(item)}

          </span>

          <h3>${escape(item.name)}</h3>

        </div>


        ${item.id === state.active ? `

          <div class="stack avatar-controls">

            <label>

              Profilbild auswählen

              <input
                id="avatar-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
              >

            </label>


            <small>

              JPG, PNG oder WebP bis 10 MB.
              Das Bild wird automatisch
              mittig zugeschnitten.

            </small>


            <button
              type="button"
              class="button quiet"
              id="remove-avatar"
              ${item.avatar ? '' : 'disabled'}
            >

              Bild entfernen

            </button>

          </div>

        ` : ''}
        ${item.id === state.active ? pill('Aktiv') : button('Profil öffnen', `data-action="switch-profile" data-id="${escape(item.id)}"`, 'secondary')}
                ${canRemoveProfile()
          ? button(
       'Lernprofil löschen',
              `data-remove-profile="${escape(item.id)}"`,
              'danger'
            )
          : ''}
      </article>`).join('')}`)}
    ${panel(`<h2>Neues Profil</h2><form id="profile-create">
      ${input('Name', 'name', '', 'required maxlength="50"')}<div>${submit('Profil erstellen')}</div>
      </form><h2>Aktives Profil umbenennen</h2><form id="profile-rename">
      ${input('Profilname', 'name', profile().name, 'required maxlength="50"')}<div>${submit('Namen speichern')}</div>
      </form>`)}
  </div>`;
}

function resetProfileView() {
    // Aufgabenfilter beim Profilwechsel zurücksetzen

  taskFilter = {};
    // Kalendereinstellungen zurücksetzen

  SchoolCal.reset();
    // Laufenden Prüfungs-Timer beenden

  clearInterval(quiz?.exam?.timer);
  edit = null;
    selectedDeck = cardQuery = '';
  search = subjectFilter = sourceId = '';
  cardIndex = 0;
  flipped = false;
  quizMode = 'mixed';
  quiz = null;
  chat = [];
}

function changeProfile(value, create) {
  const name = text(value, 50);
  if (!name) return announce('Gib einen Profilnamen ein.');
  if (state.profiles.some(item =>
    (create || item.id !== state.active) && item.name.toLowerCase() === name.toLowerCase()
  )) return announce('Dieser Profilname ist bereits vergeben.');

  if (save((draft, active) => {
    if (create) {
      const key = id();
     draft.profiles.push(
  prepareProfile({
    id: key,
    name
  })
);
      draft.active = key;
    } else {
      active.name = name;
    }
  }, create ? 'Profil erstellt und geöffnet.' : 'Profilname gespeichert.')) {
    if (create) resetProfileView();
    render();
  }
}

const screens = {
  home: dashboard, assistant: assistantScreen, notes: notesScreen,
  cards: cardsScreen, quiz: quizScreen, planner: plannerScreen,
  grades: gradesScreen, share: shareScreen, profiles: profilesScreen
};

// =========================================
// STUDYPRO – ZENTRALE SEITENDARSTELLUNG
// =========================================

function render() {
  // Lernzeit beim Seitenwechsel aktualisieren

  StudyStats.switchPage();
  // =========================================
  // 1. DESIGN DES AKTIVEN PROFILS ANWENDEN
  // =========================================

  applyDesign();


  // =========================================
  // 2. SICHTBARKEIT DER SEITE ÜBERPRÜFEN
  // =========================================

  // Falls ein Lernbereich durch die persönlichen
  // Einstellungen ausgeblendet wurde, wird der
  // Benutzer zur Übersicht weitergeleitet.

  if (!isVisible(page)) {

    page = 'home';


    history.replaceState(

      null,

      '',

      '#home'

    );

  }


  // =========================================
  // 3. MIGRATIONSSTATUS AKTUALISIEREN
  // =========================================

  // Die tatsächlich sichtbare Seite wurde
  // bereits ermittelt.
  //
  // Dadurch erscheint die Versionsanzeige
  // ausschließlich im vorgesehenen Bereich
  // oder bei einer bestehenden Speichersperre.

  showMigrationStatus();


  // =========================================
  // 4. NAVIGATION AKTUALISIEREN
  // =========================================

  updateNavigation();


  // =========================================
  // 5. SEITENTITEL AKTUALISIEREN
  // =========================================

  $('page-title').textContent = pages[page];


  // =========================================
  // 6. AKTIVES BENUTZERPROFIL ANZEIGEN
  // =========================================

  showProfileLabel();


  // =========================================
  // 7. BARRIEREFREIHEIT DES PROFILBUTTONS
  // =========================================

  // Screenreader erhalten zusätzlich den
  // Namen des tatsächlich aktiven Profils.

  $('profile-label').setAttribute(

    'aria-label',

    'Aktives Profil: ' +

    profile().name +

    '. Profil öffnen oder wechseln'

  );


  // =========================================
  // 8. AKTIVEN NAVIGATIONSPUNKT MARKIEREN
  // =========================================

  for (

    const item of

    $('nav').querySelectorAll('button')

  ) {

        // Unterseiten ihrem Hauptbereich zuordnen.

    const section =

      page === 'settings'

        ? 'profiles'

        : page === 'goals'

          ? 'home'

          : page;


    if (item.dataset.page === section) {

      item.setAttribute(

        'aria-current',

        'page'

      );

    } else {

      item.removeAttribute(

        'aria-current'

      );

    }

  }


  // =========================================
  // 9. SEITENINHALT ERZEUGEN
  // =========================================

  const content = screens[page]();


  // =========================================
  // 10. FÄCHERVORSCHLÄGE ERZEUGEN
  // =========================================

  // Die Fächerbibliothek wird nur dann in
  // das HTML eingefügt, wenn die aktuelle
  // Seite tatsächlich ein Fachfeld besitzt.

  const hints = content.includes(

    'list="subject-hints"'

  )

    ? '<datalist id="subject-hints">' +

      subjectCatalog().map(

        item => option(

          item.name,

          item.name

        )

      ).join('') +

      '</datalist>'

    : '';


  // =========================================
  // 11. SEITENINHALT ANZEIGEN
  // =========================================

   $('view').innerHTML = content + hints;
    // =========================================
  // ERWEITERTEN QUIZ-EDITOR INITIALISIEREN
  // =========================================

  if (page === 'quiz') {

      // =========================================
    // STUDYPRO – PRÜFUNGSANSICHT INITIALISIEREN
    // =========================================

    if (examRunning()) {

      // Laufende Prüfung anzeigen

      showExam();

    } else {

      // Normalen Frageneditor initialisieren

      initQEditor();

      const f = $('entry-form');

      // Ungespeicherte Eingaben erkennen

      f.oninput = () => {

        f.dataset.dirty = '1';

      };

      // Modus-Auswahl ermitteln

      const run =

        $('quiz-form').elements.run;

      // Prüfungseinstellungen nur im
      // Prüfungsmodus anzeigen

      run.onchange = () => {

        $('exam-settings').disabled =

          run.value !== 'exam';

      };

      run.onchange();

    }

  }
    // =========================================
  // ERWEITERTEN KARTEIKARTEN-EDITOR STARTEN
  // =========================================

  if (page === 'cards') {
    initCardEditor();
  }
  // Lernzettel-Editor initialisieren

  if (page === 'notes') {
    initNotebook();
  }
   // Gespeicherte Farbe und Eckenform anzeigen.
  updateDesignPreview();


  // =========================================
  // 12. LERNASSISTENT AKTUALISIEREN
  // =========================================

  const chatBox = $('chat');


  if (chatBox) {

    chatBox.scrollTop = chatBox.scrollHeight;

  }

}

function route() {
  let hash = location.hash.slice(1);
  if (['design', 'options'].includes(hash) ||
      (hash === 'settings' && history.state?.section !== 'settings')) {
    hash = 'profiles';
    history.replaceState(null, '', '#profiles');
  }
  if (hash === 'goals' && history.state?.section !== 'goals') {
    hash = 'home';
    history.replaceState(null, '', '#home');
  }
  const next =
  Object.hasOwn(pages, hash) &&
  typeof screens[hash] === 'function'
    ? hash
    : 'home';
    // Tatsächlichen Seitenwechsel erkennen

  const changed = next !== page;

  if (changed) edit = null;

  page = next;

  render();

  // Sanfter Seitenwechsel

   if (

    changed &&

    document.documentElement.dataset.motion
      !== 'reduziert' &&

    matchMedia(
      '(prefers-reduced-motion: no-preference)'
    ).matches

  ) {

    $('view').animate?.(
      [
        {
          opacity: 0,
          transform: 'translateY(8px)'
        },
        {
          opacity: 1,
          transform: 'translateY(0)'
        }
      ],
      {
        duration: 180,
        easing: 'ease-out'
      }
    );

  }
  $('page-title').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function navigate(target) {
  if (target === 'goals' || target === 'settings') {
    const parent = target === 'goals' ? 'home' : 'profiles';
    if (page !== parent) return;
    history.pushState({ section: target }, '', '#' + target);
    route();
    return;
  }
  if (location.hash === '#' + target) route();
  else location.hash = target;
}

function saveEntry(type, values) {
  const previous = editable(type);
  // =========================================
  // STUDYPRO – ERWEITERTE AUFGABEN SPEICHERN
  // =========================================

  if (type === 'tasks') {

    // Bestehenden Aufgabenstatus erhalten

    values.done = previous.done ?? false;

    // Bereits erzeugte Wiederholung merken

    values.spawned = previous.spawned;

    // Uhrzeiten und Wiederholungen
    // benötigen ein Fälligkeitsdatum.

    if (

      !values.date &&

      (
        values.clock ||
        values.cycle !== 'Einmalig'
      )

    ) {

      return announce(

        'Bitte für Uhrzeit oder Wiederholung ein Datum wählen.'

      );

    }

  }
   // =========================================
  // STUDYPRO – ERWEITERTE QUIZFRAGEN SPEICHERN
  // =========================================

  if (type === 'quizzes') {

    // Laufende Bildverarbeitung berücksichtigen

    if ($('q-file')?.disabled) {

      return announce(

        'Bild wird noch geladen.'

      );

    }

    // Antworten aus dem mehrzeiligen Textfeld lesen

    values.options = values.qLines

      .split(/\r?\n/)

      .map(x => x.trim())

      .filter(Boolean);

    // Maximale Antwortlänge überprüfen

    if (

      values.options.some(

        x => x.length > 500

      )

    ) {

      return announce(

        'Maximal 500 Zeichen je Antwort.'

      );

    }

    // Richtige Antwortnummern übernehmen

    const keys = values.qNums

      .split(',')

      .map(

        x => Number(x.trim()) - 1

      );

    // Bei diesen Fragetypen ist nur
    // eine richtige Antwort erlaubt

    if (

      [

        'one',

        'bool',

        'image'

      ].includes(values.qType) &&

      keys.length !== 1

    ) {

      return announce(

        'Gib genau eine richtige Nummer an.'

      );

    }

    // Kompatibilität mit alten Quizfragen

    values.correct = keys[0];

    // Mehrere richtige Antworten ermöglichen

    values.qKeys = keys;

  }

   if (type === 'notes') {
    values.format = values.formatted === 'on'
      ? 'study1'
      : 'plain';
  }

  const item = cleanEntry(type, {
    ...values,
    id: previous.id || id()
  });
  if (!item) {
    const message = type === 'grades'

      ? 'Bitte Fach, Skala, Note, Datum und Gewicht prüfen.'
            : type === 'quizzes'

        ? 'Prüfe Fragetyp, Antworten und richtige Nummern.'
      : 'Fülle die Pflichtfelder aus.';
    return announce(message);
  }
  // =========================================
  // STUDYPRO – LERNZETTEL SPEICHERN
  // =========================================

  if (type === 'tasks' && previous.noteId) {
    item.noteId = previous.noteId;
  }

  if (type === 'notes') {
    const folder = profile().school.find(
      f =>
        subjectKey(f.name) ===
        subjectKey(item.subject)
    );

    const selected = folder?.topics.find(
      t => t.id === values.topicId
    );

    if (values.topicId && !selected) {
      return announce(
        'Bitte den Ordner neu auswählen.'
      );
    }

    // Ordnerzuordnung

    item.topicId = selected?.id || '';

    // Favoritenstatus

    item.star = values.star === 'on';

    // Erstellungsdatum

    item.created = previous.created || today();

    // Änderungsdatum

    item.updated = today();

    // Versionshistorie

    item.versions = Array.isArray(previous.versions)
      ? previous.versions.slice(0, 3)
      : [];

    if (
      previous.id &&
      (
        previous.body !== item.body ||
        previous.format !== item.format
      )
    ) {
      item.versions = [
        {
          body: previous.body,
          format: previous.format,
          updated: previous.updated || today()
        },

        ...item.versions

      ].slice(0, 3);
    }
  }
  if (save((draft, active) => {
    const list = active.data[type];
    const index = list.findIndex(entry => entry.id === item.id);
       if (index >= 0) {

      const old = list[index];
      // =========================================
      // KARTEIKARTEN-LERNFORTSCHRITT ERHALTEN
      // =========================================

      if (type === 'cards' && old.review) {
        item.review = old.review;
      }

      // Bestehende Ordnerzuordnung erhalten,
      // solange das Fach gleich bleibt.

      if (

        subjectKey(old.subject) ===
        subjectKey(item.subject)

      ) {

        Object.assign(item, {

          subjectId: old.subjectId,

                    topicId: type === 'notes'
            ? item.topicId
            : old.topicId,

          filed: old.filed

        });

      }


      list[index] = item;

    }
    else list.unshift(item);
  }, 'Eintrag gespeichert.')) {
    edit = null;
       if (type === 'notes') {

      // Entwurf nach erfolgreichem Speichern entfernen

      $('entry-form')?.clearNoteDraft?.();

      // Suche zurücksetzen

      search = '';
    }
    if (type === 'cards') {
        subjectFilter = item.subject;

      selectedDeck = deckKey(item);

      cardQuery = '';
      cardIndex = 0;
      flipped = false;
    }
    render();
    $('entry-form')?.querySelector('input, textarea')?.focus({ preventScroll: true });
  }
}

document.addEventListener('click', event => {
  const control = event.target.closest('button');
  if (!control || control.disabled) return;

  const target = control.dataset;
    // =========================================
  // STUDYPRO – DASHBOARD-SCHNELLZUGRIFFE
  // =========================================

  if (target.quick && page === 'home') {

    const key = target.quick;


    // =======================================
    // ERLAUBTE LERNBEREICHE ÜBERPRÜFEN
    // =======================================

    if (

      ![
        'notes',
        'cards',
        'planner',
        'grades',
        'quiz'
      ].includes(key) ||

      !isVisible(key)

    ) {

      return;

    }


    // =======================================
    // NACH DEM SEITENWECHSEL
    // =======================================

    window.addEventListener('hashchange', () => {

      if (page !== key) return;


      // =====================================
      // QUIZ STARTEN ODER FORTSETZEN
      // =====================================

      if (key === 'quiz') {

        if (!quiz || quiz.finished) {

          startQuiz('mixed');

        }


        $('quiz-stage')
          ?.querySelector('button:enabled')
          ?.focus();

      } else {


        // ===================================
        // ERSTES EINGABEFELD FOKUSSIEREN
        // ===================================

        $('entry-form')
          ?.querySelector('input, textarea')
          ?.focus();

      }

    }, { once: true });


    // Gewünschten Lernbereich öffnen.

    return navigate(key);

  }

  if (target.page) return navigate(target.page);
  if (target.prompt !== undefined) return ask(prompts[Number(target.prompt)][1]);

  switch (target.action) {
          case 'export-progress':

      exportProgress();

      break;
    case 'edit':
      edit = { type: target.type, id: target.id };
      render();
      $('entry-form')?.querySelector('input, textarea')?.focus();
      break;
    case 'cancel':
      edit = null;
      render();
      break;
    case 'delete':
          if (confirm(
        target.type === 'notes'
          ? 'Lernzettel in den Papierkorb verschieben?'
          : 'Diesen Eintrag löschen?'
      ) && save((draft, active) => {

        const list = active.data[target.type];

        // Lernzettel zunächst in den Papierkorb verschieben

        if (target.type === 'notes') {
          const note = list.find(
            n => n.id === target.id
          );

          if (!note) throw Error();

          (active.noteTrash ??= []).unshift(note);
        }

        // Eintrag aus der aktiven Liste entfernen

        active.data[target.type] = list.filter(
          item => item.id !== target.id
        );

      }, 'Eintrag entfernt.')) {

        // Zugehörigen Lernzettel-Entwurf entfernen

        if (target.type === 'notes') {
          try {
            sessionStorage.removeItem(
              draftPrefix(
                storageKey,
                state.active
              ) +
              'id:' +
              target.id
            );
          } catch {}
        }
        if (edit?.id === target.id && edit.type === target.type) edit = null;
        if (target.type === 'notes' && sourceId === target.id) sourceId = '';
        if (target.type === 'cards') {
          flipped = false;
          if (!subjects(data().cards).includes(subjectFilter)) subjectFilter = '';
        }
        render();
      }
      break;
    case 'use-note':
      sourceId = target.id;
      navigate('assistant');
      break;
    case 'flip':
      flipped = !flipped;
      $('card-stage').innerHTML = cardStage();
      $('card-stage').querySelector('.flash')?.focus({ preventScroll: true });
      break;
    case 'previous-card':
    case 'next-card': {
      const length = filteredCards().length;
      if (!length) break;
      cardIndex = (cardIndex + length + (target.action === 'next-card' ? 1 : -1)) % length;
      flipped = false;
      $('card-stage').innerHTML = cardStage();
      $('card-stage').querySelector(`[data-action="${target.action}"]`)?.focus({ preventScroll: true });
      break;
    }
    case 'next-question':
      nextQuestion();
      break;
    case 'save-chat-card': {
      const message = chat[Number(target.index)];
      if (message?.card && !message.saved && save((draft, active) => {
        active.data.cards.unshift({ id: id(), ...message.card });
      }, 'Karteikarte gespeichert.')) {
        message.saved = true;
        control.disabled = true;
        control.textContent = 'Karte gespeichert';
      }
      break;
    }
    // =========================================
    // STUDYPRO – AKTIVES PROFIL SICHERN
    // =========================================

    case 'backup':

      exportBackup(false);

      break;


    // =========================================
    // STUDYPRO – ALLE PROFILE SICHERN
    // =========================================

    case 'backup-all':

      exportBackup(true);

      break;
    case 'select-all':
    case 'select-none':
      $('export-form').querySelectorAll('[name="entry"]').forEach(item => {
        item.checked = target.action === 'select-all';
      });
      break;
    case 'switch-profile':
      if (state.profiles.some(item => item.id === target.id) && save(draft => {
        draft.active = target.id;
      }, 'Profil gewechselt.')) {
        resetProfileView();
        render();
      }
      break;
  }
});

$('view').addEventListener('input', event => {
  if (event.target.id === 'search') {
    search = event.target.value;
    $('notes-list').innerHTML = noteList();
  }
});

$('view').addEventListener('change', event => {
  const control = event.target;

   if (control.id === 'card-filter') {

    subjectFilter = control.value;

    selectedDeck = '';

    $('deck-list').innerHTML = deckButtons();

    refreshCards();

  }
  if (control.id === 'source-note') sourceId = control.value;

  if (control.id === 'import-file') {
    const file = control.files[0];
    control.value = '';
    importFile(file);
  }

  if (control.dataset.task) {
    const taskId = control.dataset.task;
    if (save((draft, active) => {
      const task = active.data.tasks.find(item => item.id === taskId);
           // Aufgabe überprüfen

      if (!task) throw Error();

      // Erledigungsstatus aktualisieren

      task.done = control.checked;

      // Wiederkehrende Aufgabe erzeugen

      if (
        task.done &&
        task.date &&
        !task.spawned &&
        task.cycle !== 'Einmalig'
      ) {

        active.data.tasks.unshift(

          taskCopy(

            task,

            task.cycle === 'Täglich'
              ? 1
              : 7

          )

        );

        // Doppelte Folgeaufgaben verhindern

        task.spawned = true;

      }
    }, control.checked
      ? 'Aufgabe erledigt.'
      : 'Aufgabe wieder geöffnet.',

      control.checked
        ? 'task:' + taskId
        : null
    )) {
      render();
      [...$('view').querySelectorAll('[data-task]')]
        .find(item => item.dataset.task === taskId)?.focus({ preventScroll: true });
    } else {
      control.checked = !control.checked;
    }
  }
});

$('view').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const fields = new FormData(form);

  switch (form.id) {
    case 'mascot-form':
      if (save((draft, active) => {
        active.settings.mascotName = text(fields.get('nickname'), 24) || 'Pico';
        active.settings.hideMascot = !fields.has('showOwl');
      }, 'Maskottchen gespeichert.')) {
        form.elements.nickname.value = mascotName();
      }
      break;
    case 'entry-form':
      saveEntry(form.dataset.type, Object.fromEntries(fields));
      break;
    case 'quiz-form':
        startSelectedQuiz(fields);
      break;
    case 'assistant-form': {
      const question = text(fields.get('question'), 600);
      if (question) {
        ask(question);
        form.reset();
      }
      break;
    }
    case 'profile-create':
      changeProfile(fields.get('name'), true);
      break;
    case 'profile-rename':
      changeProfile(fields.get('name'), false);
      break;
    case 'export-form': {
      const selected = new Set(fields.getAll('entry'));
      if (!selected.size) return announce('Wähle mindestens einen Eintrag.');
      const entries = Object.fromEntries(materials.map(type => [
        type,
        data()[type].filter(item => selected.has(JSON.stringify([type, item.id])))
      ]));
      download('materials', entries);
      break;
    }
  }
});

// =========================================
// STUDYPRO – RESPONSIVE NAVIGATION
// =========================================

const mobileNav = matchMedia(
  '(max-width: 1100px)'
);


// =========================================
// STUDYPRO – NAVIGATION ERSTELLEN
// =========================================

function buildNavigation() {

  // =========================================
  // EINHEITLICHE SVG-SYMBOLE
  // =========================================

  const icons = {
    // Meine Fächer und Schulordner

    folders:
      'M3 5H10L12 8H21V20H3ZM3 11H21',
    // Übersicht

    home:
      'M3 10 12 3 21 10V21H15V14H9V21H3Z',


    // Lernzettel

    notes:
      'M5 3H19V21H5ZM8 8H16M8 12H16M8 16H13',


    // Karteikarten

    cards:
      'M3 7H17V20H3ZM7 4H21V16',


    // Quiz

    quiz:
      'M8 8a4 4 0 1 1 6 3.5Q12 13 12 15M12 19v.2',


    // Lernassistent

    assistant:
      'M4 4H20V17H10L4 21ZM8 9H16M8 13H13',


    // Lernplaner

    planner:
      'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 15L11 18L16 13',


    // Notenübersicht

    grades:
      'M4 3V21H21M9 17V12M14 17V6M19 17V9',


    // Teilen und Sichern

    share:
      'M12 16V3M7 8L12 3L17 8M4 14V21H20V14',


    // Profile

    profiles:
      'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z'

  };


  // =========================================
  // NAVIGATIONSGRUPPEN
  // =========================================

  const groups = [

    [
      'Start',
      ['home']
    ],

    [
      'Lernen',
      [
                'folders',
        'notes',
        'cards',
        'quiz',
        'assistant'
      ]
    ],

    [
      'Organisation',
      [
        'planner',
        'grades'
      ]
    ],

    [
      'Verwaltung',
      [
        'share',
        'profiles'
      ]
    ],


    // Später registrierte Lernbereiche
    // automatisch berücksichtigen.

    [
      'Weitere',

      Object.keys(pages).filter(k =>

        !Object.hasOwn(icons, k) &&

        !['settings', 'goals'].includes(k)

      )

    ]

  ];


  // =========================================
  // BISHERIGE NAVIGATION LEEREN
  // =========================================

  const nav = $('nav');

  nav.replaceChildren();


  // =========================================
  // NAVIGATIONSGRUPPEN ERSTELLEN
  // =========================================

  for (const [title, keys] of groups) {

    const group = document.createElement('div');

    group.className = 'nav-group';

    group.setAttribute(
      'role',
      'group'
    );

    group.setAttribute(
      'aria-label',
      title
    );


    // Gruppenüberschrift

    group.innerHTML =
      '<strong>' + title + '</strong>';


    // =======================================
    // NAVIGATIONSBUTTONS ERSTELLEN
    // =======================================

    for (const key of keys) {

      // Nur tatsächlich vorhandene Seiten
      // in der Navigation anzeigen.

      if (typeof screens[key] !== 'function') {

        continue;

      }


      const link = document.createElement('button');

      link.type = 'button';

      link.className = 'nav-button';

      link.dataset.page = key;


      // SVG-Symbol und Beschriftung.

      link.innerHTML = `

        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
        >

          <path
            d="${icons[key] || 'M4 4H20V20H4Z'}"
          />

        </svg>

        <span></span>

      `;


      // Seitennamen sicher einsetzen.

      link.querySelector('span').textContent =
        pages[key];


      group.append(link);

    }


    nav.append(group);

  }

}

function registerPage(key, label, screen) {
  if (
    !/^[a-z][a-z0-9-]*$/.test(key) ||
    key in pages ||
    !text(label) ||
    typeof screen !== 'function'
  ) {
    throw new Error(
      'Ungültiger oder bereits belegter Lernbereich.'
    );
  }

  pages[key] = label;
  screens[key] = screen;

  buildNavigation();
  route();
}

// =========================================
// STUDYPRO – DESIGNSYSTEM
// =========================================
// =========================================
// STUDYPRO – HELL- UND DUNKELMODUS
// =========================================

// Aktuelle Systemeinstellung des Geräts lesen.

const darkSystem = matchMedia(
  '(prefers-color-scheme: dark)'
);


// =========================================
// DUNKELMODUS ERMITTELN
// =========================================

function isDark(mode) {

  return (

    mode === 'dunkel' ||

    (
      mode === 'system' &&
      darkSystem.matches
    )

  );

}


// =========================================
// ÄNDERUNGEN DER SYSTEMEINSTELLUNG
// =========================================

darkSystem.addEventListener('change', () => {

  // Nur automatisch wechseln, wenn der
  // Benutzer den Systemmodus ausgewählt hat.

  if (
    document.documentElement.dataset.modus
      === 'system'
  ) {

    // Darstellungsmodus aktualisieren.
    applyDesign();

    // Vorschautext aktualisieren.
    updateDesignPreview();

  }

});

// =========================================
// STUDYPRO – ERWEITERTE PERSONALISIERUNG
// =========================================

// Der jeweils erste Wert einer Gruppe
// ist gleichzeitig der Standardwert.

const accessOptions = [

  // =========================================
  // SCHRIFTGRÖSSE
  // =========================================

  [
    'size',
    'Schriftgröße',
    [
      'Standard',
      'Klein',
      'Groß',
      'Sehr groß'
    ]
  ],


  // =========================================
  // ANSICHTSDICHTE
  // =========================================

  [
    'density',
    'Ansicht',
    [
      'Standard',
      'Kompakt',
      'Komfortabel'
    ]
  ],


  // =========================================
  // ANIMATIONEN UND BEWEGUNG
  // =========================================

  [
    'motion',
    'Bewegung',
    [
      'System',
      'Reduziert'
    ]
  ],


  // =========================================
  // KONTRAST
  // =========================================

  [
    'contrast',
    'Kontrast',
    [
      'Standard',
      'Erhöht'
    ]
  ]

];


// =========================================
// ERLAUBTE DESIGNEINSTELLUNGEN
// =========================================

const designKeys = [

  'color',
  'shape',
  'modus',

  ...accessOptions.map(row => row[0])

];


// Gespeichertes Design anwenden

function applyDesign() {

  const settings = profile().settings;

  const root = document.documentElement;
  // =========================================
  // ERWEITERTE DESIGNEINSTELLUNGEN LADEN
  // =========================================

  for (const [key, , names] of accessOptions) {

    // Erlaubte Werte ermitteln.

    const values = names.map(
      name => name.toLowerCase()
    );


    // Gespeicherten Wert überprüfen.
    // Bei fehlenden oder ungültigen Werten
    // automatisch den Standardwert verwenden.

    root.dataset[key] =

      values.includes(settings[key])

        ? settings[key]

        : values[0];

  }

  root.dataset.color =
    settings.color || 'violett';

  root.dataset.shape =
    settings.shape || 'standard';
  // =========================================
  // GESPEICHERTEN DARSTELLUNGSMODUS LADEN
  // =========================================

  root.dataset.modus =
    ['hell', 'dunkel', 'system'].includes(settings.modus)
      ? settings.modus
      : 'hell';


  // =========================================
  // TATSÄCHLICHES FARBSCHEMA ANWENDEN
  // =========================================

  root.dataset.theme =
    isDark(root.dataset.modus)
      ? 'dark'
      : 'light';


  // =========================================
  // MOBILE BROWSERFARBE ANPASSEN
  // =========================================

  const meta = document.querySelector(
    'meta[name="theme-color"]'
  );

  if (meta) {

    meta.content =
      root.dataset.theme === 'dark'
        ? '#111522'
        : '#38235c';

  }

}


// =========================================
// DESIGN-EINSTELLUNGEN
// =========================================
// =========================================
// STUDYPRO – DESIGNVORSCHAU AKTUALISIEREN
// =========================================

function updateDesignPreview() {

  // Designbereich ermitteln.
  const options = $('design-options');

  // Nur auf der Einstellungsseite ausführen.
  if (!options) return;


  // =========================================
  // AKTIVE FARBE ERMITTELN
  // =========================================

  const color = options.querySelector(
    'input[name="color"]:checked'
  );


  // =========================================
  // AKTIVE ECKENFORM ERMITTELN
  // =========================================

  const shape = options.querySelector(
    'input[name="shape"]:checked'
  );


  // =========================================
  // FARBNAMEN ANZEIGEN
  // =========================================

  $('active-color-name').textContent =
    color
      ?.closest('label')
      ?.querySelector('.color-button-name')
      ?.textContent.trim() || 'Keine Auswahl';


  // =========================================
  // ECKENFORM ANZEIGEN
  // =========================================

  $('active-shape-name').textContent =
    shape
      ?.closest('label')
      ?.textContent.trim() || 'Keine Auswahl';
  // =========================================
  // AKTUELLEN DARSTELLUNGSMODUS ANZEIGEN
  // =========================================

  const mode = options.querySelector(
    'input[name="modus"]:checked'
  )?.value;

  $('active-mode-name').textContent =
    (mode === 'system' ? 'System · ' : '') +
    (isDark(mode) ? 'Dunkel' : 'Hell');
  // =========================================
  // ERWEITERTE DESIGNVORSCHAU
  // =========================================

  $('access-preview').textContent =

    accessOptions.map(([key, title]) => {

      // Aktuell ausgewählte Einstellung suchen.

      const field = options.querySelector(
        `input[name="${key}"]:checked`
      );


      // Sichtbare Bezeichnung übernehmen.

      return title + ': ' + (

        field
          ?.closest('label')
          ?.textContent.trim()

        || '–'

      );

    }).join(' · ');

}

function designScreen() {

  const current =
    document.documentElement.dataset;

  function choices(key, names) {

    return names.map(name => {

      const value = name.toLowerCase();

      return `

        <label
          class="design-choice"
          data-${key}="${value}"
        >

          <input
            type="radio"
            name="${key}"
            value="${value}"
            ${current[key] === value
              ? 'checked'
              : ''}
          >

          ${name}

        </label>

      `;

    }).join('');

  }

  return panel(`

    <h2>Dein Design</h2>

    <p>
      Änderungen werden sofort für dein
      Profil gespeichert.
    </p>

    <div id="design-options" class="stack">

      <strong id="color-title">
        Akzentfarbe
      </strong>

          <div
        class="color-button-grid"
        role="radiogroup"
        aria-labelledby="color-title"
      >

        ${[
          'Violett',
          'Blau',
          'Grün',
          'Rose',
          'Orange',
          'Türkis',
          'Rot',
          'Gold'
        ].map(name => {

          const value = name.toLowerCase();

          return `
            <label
              class="color-button"
              data-color="${value}"
            >

              <input
                type="radio"
                name="color"
                value="${value}"
                ${current.color === value
                  ? 'checked'
                  : ''}
              >

              <span
                class="color-button-dot"
                aria-hidden="true"
              ></span>

              <span class="color-button-name">
                ${name}
              </span>

              <span
                class="color-button-check"
                aria-hidden="true"
              >✓</span>

            </label>
          `;

        }).join('')}

      </div>
      <strong id="mode-title">
        Darstellung
      </strong>

      <div
        class="row"
        role="radiogroup"
        aria-labelledby="mode-title"
      >

        ${choices('modus', [
          'Hell',
          'Dunkel',
          'System'
        ])}

      </div>

      <small>
        System folgt automatisch der Einstellung
        deines Geräts.
      </small>

      <strong id="shape-title">
        Ecken
      </strong>

      <div
        class="row"
        role="group"
        aria-labelledby="shape-title"
      >

        ${choices('shape', [
          'Eckig',
          'Standard',
          'Rund'
        ])}

      </div>
      ${accessOptions.map(([key, title, names]) => `

        <fieldset class="access-group">

          <legend>
            ${title}
          </legend>

          <div class="row">

            ${choices(key, names)}

          </div>

        </fieldset>

      `).join('')}

    </div>


    <div class="hero design-preview">

      <h2>Vorschau</h2>

            <p>
        Aktive Farbe: <strong id="active-color-name"></strong>
        <br>
        Ecken: <strong id="active-shape-name"></strong>
                <br>
        Darstellung: <strong id="active-mode-name"></strong>
                <br>
        <span
          id="access-preview"
          aria-live="polite"
        ></span>
      </p>

      ${go('Zur Übersicht', 'home')}

    </div>

  `);

}

// =========================================
// STUDYPRO – DESIGNVORSCHAU IN ECHTZEIT
// =========================================

// Vorschautext unmittelbar bei der
// Auswahl einer Farbe oder Eckenform ändern.

$('view').addEventListener('input', event => {

  // Aktuell ausgewähltes Eingabefeld ermitteln.
  const input = event.target;


  // =========================================
  // DESIGNAUSWAHL ÜBERPRÜFEN
  // =========================================

  if (
    input.matches(
      '#design-options input[type="radio"]:checked'
    ) &&

       designKeys.includes(input.name)
  ) {

    // =========================================
    // VORSCHAU SOFORT AKTUALISIEREN
    // =========================================

    updateDesignPreview();

  }

});


// =========================================
// DESIGN AUTOMATISCH SPEICHERN
// =========================================

$('view').addEventListener('change', event => {

  const input = event.target;

  if (
    !input.matches(
      '#design-options input[type="radio"]'
    )
  ) {
    return;
  }

  if (
       !designKeys.includes(input.name)
  ) {
    return;
  }

  if (save((draft, active) => {

    active.settings[input.name] = input.value;

  }, 'Design gespeichert.')) {

    applyDesign();
    updateDesignPreview();

  } else {

    render();

  }

});


function optionalPages() {
   return [

    'folders',

    'assistant',

    'notes',

    'cards',

    'quiz',

    'planner',

    'grades',

    'share'

  ];
}

function isVisible(key) {
  const hidden = profile().settings.hiddenPages;
  return !optionalPages().includes(key) || !Array.isArray(hidden) || !hidden.includes(key);
}

// =========================================
// STUDYPRO – NAVIGATION AKTUALISIEREN
// =========================================

function updateNavigation() {

  const nav = $('nav');


  // =========================================
  // OFFENE AUFGABEN ERMITTELN
  // =========================================

  const count = data().tasks.filter(
    task => !task.done
  ).length;


  // =========================================
  // NAVIGATIONSPUNKTE AKTUALISIEREN
  // =========================================

  for (const link of nav.querySelectorAll('button')) {

    const key = link.dataset.page;


    // Individuell ausgeblendete Bereiche
    // weiterhin berücksichtigen.

    link.hidden = !isVisible(key);


    // Anzahl offener Aufgaben anzeigen.

    const label =

      key === 'planner' && count

        ? pages[key] + ' (' + count + ' offen)'

        : pages[key];


    // Sichtbare Beschriftung aktualisieren.

    link.querySelector('span').textContent = label;


    // Beschreibung für die Symbolansicht.

    link.title = label;


    // Barrierefreie Beschriftung.

    link.setAttribute(
      'aria-label',
      label
    );

  }


  // =========================================
  // LEERE NAVIGATIONSGRUPPEN AUSBLENDEN
  // =========================================

  for (const group of nav.children) {

    group.hidden = !group.querySelector(
      'button:not([hidden])'
    );

  }


  // Gespeicherten Sidebar-Zustand anwenden.

  syncSidebar();

}


// =========================================
// STUDYPRO – SIDEBAR SYNCHRONISIEREN
// =========================================

function syncSidebar() {

  const toggle = $('nav-toggle');

  if (!toggle) return;


  // =========================================
  // AKTUELLEN GERÄTETYP ERMITTELN
  // =========================================

  const mobile = mobileNav.matches;


  // =========================================
  // GESPEICHERTEN SIDEBAR-ZUSTAND LADEN
  // =========================================

  const small =

    !mobile &&

    profile().settings.sidebar === 'schmal';


  // =========================================
  // LAYOUT AKTUALISIEREN
  // =========================================

  document.querySelector('.shell')
    .classList.toggle('nav-small', small);


  // Auf dem Desktop bleibt die Navigation
  // auch in der Symbolansicht sichtbar.

  if (!mobile) {

    $('nav').hidden = false;

  }


  // =========================================
  // MENÜSTATUS ERMITTELN
  // =========================================

  const open = mobile

    ? !$('nav').hidden

    : !small;


  // =========================================
  // BUTTONBESCHRIFTUNG
  // =========================================

  toggle.textContent = mobile

    ? (open ? 'Schließen' : 'Menü')

    : (small ? '»' : '«');


  // =========================================
  // BESCHREIBUNG FÜR MAUS UND SCREENREADER
  // =========================================

  toggle.title = mobile

    ? (open ? 'Menü schließen' : 'Menü öffnen')

    : (

        small

          ? 'Seitenleiste ausklappen'

          : 'Seitenleiste einklappen'

      );


  toggle.setAttribute(
    'aria-label',
    toggle.title
  );


  toggle.setAttribute(
    'aria-expanded',
    String(open)
  );

}

function settingsScreen() {
  return `<div class="stack settings-page">
    <div class="row between">
      ${go('Zurück zum Profil', 'profiles')}
      ${pill('Profil · ' + profile().name)}
    </div>
    <div class="columns">
      ${panel(`<h2>Meine Lernbereiche</h2>
        <p class="muted">Deine Auswahl gilt sofort für Menü und Übersicht. Ausblenden behält deine Daten.</p>
        <div id="visibility-options" class="stack">
          ${optionalPages().map(key => `
            <label class="choice-row">
              <span>${escape(pages[key])}</span>
              <input type="checkbox" data-section="${key}" ${isVisible(key) ? 'checked' : ''}>
            </label>`).join('')}
        </div>
        <button type="button" class="button secondary" id="show-sections">Alle einblenden</button>
        <small role="status" id="section-status"></small>`)}
      ${designScreen()}
    </div>
    ${panel(`<h2>Mein Maskottchen</h2>
      <form id="mascot-form">
        ${owl(true)}
        ${input('Name', 'nickname', mascotName(), 'maxlength="24"')}
        <label class="check"><input type="checkbox" name="showOwl"
          ${profile().settings.hideMascot ? '' : 'checked'}>Auf der Übersicht anzeigen</label>
        ${submit('Maskottchen speichern')}
      </form>`)}
  </div>`;
}

function setSections(hidden) {
  const saved = save((draft, active) => {
    active.settings.hiddenPages = hidden;
  });
  for (const box of $('visibility-options').querySelectorAll('input')) {
    box.checked = isVisible(box.dataset.section);
  }
  updateNavigation();
  $('section-status').textContent = saved
    ? 'Gespeichert · ' + (optionalPages().length - hidden.length) + ' von ' + optionalPages().length + ' sichtbar'
    : 'Speichern fehlgeschlagen. Die bisherige Auswahl bleibt bestehen.';
}

$('view').addEventListener('change', event => {
  const key = event.target.dataset.section;
  if (!optionalPages().includes(key)) return;
  setSections(optionalPages().filter(k => k === key ? !event.target.checked : !isVisible(k)));
});

$('view').addEventListener('click', event => {
  if (event.target.id === 'show-sections') setSections([]);
});

function owl(happy) {
  return `<svg class="owl" viewBox="0 0 120 112" aria-hidden="true">
    <ellipse cx="60" cy="103" rx="43" ry="5" fill="#19203a" opacity=".12"/>
    <path fill="currentColor" d="M22 44Q14 24 20 9L42 20Q60 14 78 20L100 9Q106 24 98 44C115 110 5 110 22 44Z"/>
    <path fill="#fff6e2" d="M60 38C15 0 10 84 60 88C110 84 105 0 60 38Z"/>
    <g fill="#20213e">
      ${happy ? `<path d="M35 50q7-12 14 0M71 50q7-12 14 0" fill="none" stroke="#20213e" stroke-width="5" stroke-linecap="round"/>`
      : `<circle cx="42" cy="47" r="9"/><circle cx="78" cy="47" r="9"/>
         <circle cx="45" cy="44" r="3" fill="white"/><circle cx="81" cy="44" r="3" fill="white"/>`}
    </g>
    <path fill="#ed901d" d="M53 55Q60 50 67 55L60 64Z"/>
    <path fill="#ffb5a8" d="M29 60h12v4H29zM79 60h12v4H79z"/>
    <path fill="#fff" stroke="#242544" stroke-width="3" stroke-linejoin="round"
      d="M60 78Q41 67 17 70L23 96Q43 93 60 102Q77 93 97 96L103 70Q79 67 60 78V102"/>
    <path fill="currentColor" d="M20 65Q1 73 17 89Q34 89 20 65M100 65Q119 73 103 89Q86 89 100 65"/>
    <path fill="#ffc34c" d="M60 1L63 9L72 12L63 15L60 23L57 15L48 12L57 9Z"/>
  </svg>`;
}

function mascotName() {
  return text(profile().settings.mascotName, 24) || 'Pico';
}

function mascotPanel(count) {
  if (profile().settings.hideMascot) return '';
const left = StudyGoals.daily() - count;
  const message = left <= 0 ? 'Geschafft! Zeit für eine kleine Pause.'
    : count === 0 ? 'Womit möchtest du heute starten?'
    : left === 1 ? 'Nur noch eine Aktivität bis zum Tagesziel!'
    : 'Gut gemacht! Noch ' + left + ' Aktivitäten bis zum Ziel.';
  return `<div class="buddy">${owl(left <= 0)}
    <div><strong>${escape(mascotName())}</strong><br>${message}</div>
  </div>`;
}
window.addEventListener('studypro-account-changed', event => {
  const accountId = event.detail?.uid;

  const nextKey = accountId
    ? `${guestStorageKey}:konto:${accountId}`
    : guestStorageKey;

  if (storageKey === nextKey) return;

  storageKey = nextKey;
  resetProfileView();
  state = load();
  render();
});
// =========================================
// STUDYPRO – LERNFORTSCHRITT EXPORTIEREN
// =========================================

function exportProgress() {

  const { days } = profile().progress;
  const results = data().results;

  const dates = new Set([
    ...Object.keys(days),
    ...results.map(r => r.date)
  ]);

  const rows = [
 'Datum;Aufgabenabschlüsse;Quizversuche;Richtige Antworten;Fragen;Tagesziel erreicht;Tages-XP'
  ];

  for (const date of [...dates].sort()) {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      continue;
    }

    const actions = days[date]?.actions ?? [];

    const tasks = actions.filter(
      a => a.startsWith('task:')
    ).length;

    const quizzes = results.filter(
      r => r.date === date
    );

      // Tatsächlichen Tagesfortschritt ermitteln

    const reached =

     actions.length >= StudyGoals.limit(days[date]);


    // Tatsächlich vergebene Erfahrungspunkte

    const xp = StudyXP.daily(days[date]);
    rows.push([

      date,

      tasks,

      quizzes.length,

      quizzes.reduce(
        (sum, r) => sum + r.score, 0
      ),

      quizzes.reduce(
        (sum, r) => sum + r.total, 0
      ),

      reached ? 'Ja' : 'Nein',

      xp

    ].join(';'));

  }

  if (rows.length === 1) {

    return announce(
      'Noch keine Lernaktivitäten vorhanden.'
    );

  }

  const file = new Blob(
    ['\uFEFF', rows.join('\r\n')],
    {
      type: 'text/csv;charset=utf-8'
    }
  );

  const link = document.createElement('a');

  link.href = URL.createObjectURL(file);

  link.download =
    'StudyPro-Fortschritt-' + today() + '.csv';

  document.body.append(link);

  link.click();

  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 30000);

  announce('Download gestartet.');

}
// =========================================
// STUDYPRO – FACHPUNKTE UND LERNZIELE
// =========================================


// Einheitliche Fachbezeichnungen

function subjectKey(name) {

  return 'fach:' +
    text(name, 100).toLowerCase();

}


// =========================================
// FACHPUNKTE VERGEBEN
// =========================================

// =========================================
// STUDYPRO – FACHBEZOGENE ERFAHRUNGSPUNKTE
// =========================================

// Die zentrale Vergabe der Erfahrungspunkte
// erfolgt seit Version 27.0.0 über xp.js.


// =========================================
// FACHZIELE – BENUTZEROBERFLÄCHE
// =========================================

// Ergänzbarer Fächerkatalog. Die erste Angabe jeder Zeile ist die Kategorie.
const subjectGroups = [
  'Grundschule und fächerübergreifender Unterricht|Sachunterricht|Heimat- und Sachunterricht|Heimat- und Sachkunde|Heimat- und Weltkunde|Sachkunde|Anfangsunterricht|Grundlegender Unterricht|Gesamtunterricht|Deutsch als Zweitsprache|Deutsch als Fremdsprache|Sprachförderung|Lesen|Schreiben|Schriftspracherwerb|Rechnen|Förderunterricht|Lernen lernen|Methodentraining|Klassenrat|Projektunterricht|Projektarbeit|Seminarfach|Wissenschaftspropädeutisches Seminar|Projekt-Seminar zur beruflichen Orientierung|Studium und Beruf|Berufsorientierung|Berufliche Orientierung|Berufswahlvorbereitung|Praktikum|Soziales Lernen|Lebenspraxis|Lebenspraktischer Unterricht|Mobilität|Kommunikation|Unterstützte Kommunikation|Wahrnehmung und Bewegung',
  'Sprachen und Literatur|Deutsch|Englisch|Französisch|Spanisch|Latein|Griechisch|Altgriechisch|Neugriechisch|Italienisch|Russisch|Türkisch|Polnisch|Portugiesisch|Chinesisch|Japanisch|Arabisch|Hebräisch|Niederländisch|Dänisch|Schwedisch|Tschechisch|Ukrainisch|Ungarisch|Rumänisch|Bulgarisch|Kroatisch|Serbisch|Bosnisch|Albanisch|Persisch|Kurdisch|Koreanisch|Vietnamesisch|Farsi|Tamil|Mazedonisch|Slowenisch|Slowakisch|Finnisch|Norwegisch|Griechisch (modern)|Sorbisch|Wendisch|Sorbisch/Wendisch|Obersorbisch|Niedersorbisch|Friesisch|Niederdeutsch|Plattdeutsch|Deutsche Gebärdensprache|Herkunftssprachlicher Unterricht|Muttersprache|Literatur|Literatur und Theater|Rhetorik|Fremdsprachliche Kommunikation|Wirtschaftsenglisch|Berufsbezogenes Englisch',
  'Mathematik und Naturwissenschaften|Mathematik|Angewandte Mathematik|Statistik|Geometrie|Biologie|Chemie|Physik|Astronomie|Naturwissenschaften|Naturwissenschaft|Natur und Technik|Naturwissenschaft und Technik|Biologie, Naturphänomene und Technik|Natur und Umwelt|Naturwissenschaftliches Arbeiten|Naturwissenschaftliche Grundlagen|Naturwissenschaften und Technik|Mensch, Natur und Technik|Mensch und Natur|Physik/Chemie/Biologie|Biologie/Chemie|Physik/Chemie|Biotechnologie|Biochemie|Umweltwissenschaften|Umwelttechnik|Geologie|Ökologie|Ernährungslehre|Ernährungswissenschaft|Gesundheitslehre|Gesundheitswissenschaften|MINT',
  'Gesellschaft, Geschichte und Politik|Geschichte|Erdkunde|Geografie|Geographie|Gesellschaftslehre|Gesellschaftswissenschaften|Gesellschaftskunde|Gemeinschaftskunde|Gemeinschaftskunde/Rechtserziehung/Wirtschaft|Geschichte mit Gemeinschaftskunde|Geschichte/Politik/Geographie|Geschichte/Politik|Weltkunde|Welt-Umweltkunde|Politik|Politik und Gesellschaft|Politik und Wirtschaft|Politik-Wirtschaft|Wirtschaft-Politik|Wirtschaft und Politik|Politische Bildung|Politikwissenschaft|Sozialkunde|Sozialwissenschaften|Sozialwissenschaften/Wirtschaft|Sozialwesen|Soziologie|Psychologie|Pädagogik|Erziehungswissenschaft|Erziehungswissenschaften|Pädagogik und Psychologie|Recht|Rechtskunde|Rechtslehre|Rechtserziehung|Europakunde|Internationale Politik|Globales Lernen|Geowissenschaften|Wirtschaftsgeographie|Wirtschaftsgeografie',
  'Ethik und Religion|Ethik|Philosophie|Praktische Philosophie|Werte und Normen|Lebensgestaltung-Ethik-Religionskunde|Lebenskunde|Humanistische Lebenskunde|Religion|Religionslehre|Evangelische Religion|Evangelische Religionslehre|Katholische Religion|Katholische Religionslehre|Christliche Religion|Orthodoxe Religionslehre|Jüdische Religionslehre|Jüdische Religion|Islamische Religion|Islamische Religionslehre|Islamischer Unterricht|Islamkunde|Alevitische Religionslehre|Buddhistische Religion|Religionskunde|Religionsunterricht für alle',
  'Kunst, Musik und Sport|Kunst|Bildende Kunst|Kunsterziehung|Kunst und Gestaltung|Kunstgeschichte|Gestalten|Gestaltung|Gestaltung und Medien|Gestaltungstechnik|Gestaltungs- und Medientechnik|Musik|Musikerziehung|Musiktheorie|Chor|Orchester|Instrumentalunterricht|Musikpraxis|Theater|Darstellendes Spiel|Darstellen und Gestalten|Film|Fotografie|Tanz|Sport|Bewegung, Spiel und Sport|Sporttheorie|Sportpraxis|Sportwissenschaft|Sport und Gesundheit|Schwimmen|Bewegungserziehung',
  'Informatik, Medien und Technik|Informatik|Angewandte Informatik|Informationstechnologie|Informationstechnik|Informationstechnische Grundbildung|Informationsverarbeitung|Information und Kommunikation|Digitale Bildung|Medienbildung|Medienkunde|Medienkompetenz|Medien und Informatik|Informatik und Medienbildung|Informatik, Mathematik, Physik|Informatik, Algorithmik und künstliche Intelligenz|Programmieren|Robotik|Datenverarbeitung|Wirtschaftsinformatik|Technische Informatik|Softwareentwicklung|Netzwerktechnik|Systemtechnik|Technik|Technik und Computer|Technik und Naturwissenschaft|Technisches Zeichnen|Technisches Werken|Werken|Werken und Gestalten|Werken und Textiles Gestalten|Werken und Technik|Technisches Gestalten|CAD|Konstruktion|Digitaltechnik|Elektrotechnik|Elektronik|Elektro- und Informationstechnik|Mechatronik|Maschinenbau|Maschinenbautechnik|Metalltechnik|Bautechnik|Holztechnik|Fahrzeugtechnik|Fertigungstechnik|Automatisierungstechnik|Verfahrenstechnik|Technische Mechanik|Werkstoffkunde|Energietechnik|Medientechnik|Drucktechnik|Prozesstechnik|Technologie|Technische Kommunikation|Technik und Management',
  'Wirtschaft und Arbeitswelt|Wirtschaft|Wirtschaftslehre|Wirtschaft und Recht|Wirtschaft und Beruf|Wirtschaft und Verwaltung|Wirtschaft und Kommunikation|Wirtschaft und Gesellschaft|Wirtschaft und Arbeitswelt|Wirtschafts- und Sozialkunde|Wirtschafts- und Rechtslehre|Wirtschaftswissenschaften|Wirtschaft/Arbeit/Technik|Wirtschaft, Arbeit, Technik|Wirtschaft/Berufs- und Studienorientierung|Wirtschaft und Berufsorientierung|Arbeitslehre|Arbeit-Wirtschaft-Technik|Arbeit-Wirtschaft|Arbeit und Beruf|Berufs- und Studienorientierung|Verbraucherbildung|Betriebswirtschaftslehre|Betriebswirtschaft|Betriebswirtschaftslehre mit Rechnungswesen|Betriebswirtschaftslehre/Rechnungswesen|Betriebswirtschaftliche Steuerung und Kontrolle|Volkswirtschaftslehre|Volkswirtschaft|Rechnungswesen|Buchführung|Kosten- und Leistungsrechnung|Wirtschaftsmathematik|Wirtschaftsrecht|Steuerlehre|Bankbetriebslehre|Marketing|Management|Personalwirtschaft|Finanzwirtschaft|Internationale Wirtschaft|Büromanagement|Bürokommunikation|Organisation|Textverarbeitung|Tastschreiben|Logistik|Lagerlogistik|Geschäftsprozesse|Kaufmännische Steuerung und Kontrolle',
  'Alltag, Gesundheit und berufliche Praxis|Hauswirtschaft|Hauswirtschaft und Ernährung|Ernährung und Soziales|Ernährung und Gesundheit|Ernährung und Hauswirtschaft|Alltagskultur, Ernährung, Soziales|Haushalt und Ernährung|Haushalt und Soziales|Alltagskompetenz|Textiles Gestalten|Textilgestaltung|Textillehre|Textiltechnik|Mode und Design|Handarbeit|Handwerk|Gesundheit|Gesundheit und Soziales|Gesundheit und Pflege|Pflege|Pflegewissenschaft|Pflegepraxis|Pflegelehre|Anatomie|Physiologie|Krankheitslehre|Hygiene|Medizin|Medizinische Fachkunde|Sozialpädagogik|Sozialpflege|Heilpädagogik|Erziehung und Soziales|Entwicklungspsychologie|Didaktik und Methodik|Pädagogik/Psychologie|Agrarwirtschaft|Agrartechnik|Agrarbiologie|Agrarwissenschaft|Landwirtschaft|Gartenbau|Pflanzenproduktion|Tierproduktion|Forstwirtschaft|Lebensmitteltechnik|Gastronomie|Hotellerie|Tourismus|Körperpflege|Farbtechnik und Raumgestaltung|Chemietechnik|Labortechnik|Biologietechnik|Pharmazie|Fachkunde|Fachtheorie|Fachpraxis|Berufstheorie|Berufspraxis|Fachrechnen|Fachzeichnen|Berufsbezogener Unterricht|Berufsübergreifender Unterricht|Werkstattunterricht|Laborunterricht|Lernfeld 1|Lernfeld 2|Lernfeld 3|Lernfeld 4|Lernfeld 5|Lernfeld 6|Lernfeld 7|Lernfeld 8|Lernfeld 9|Lernfeld 10|Lernfeld 11|Lernfeld 12|Lernfeld 13|Lernfeld 14|Lernfeld 15|Lernfeld 16',
].map(line => line.split('|'));

function subjectCatalog() {
  const entries = new Map();
  function add(name, group) {
    name = text(name, 100);
    if (!name) return;
    const key = subjectKey(name);
    if (!entries.has(key)) entries.set(key, { name, group });
  }
  for (const [group, ...names] of subjectGroups) {
    for (const name of names) add(name, group);
  }
    // Persönliche Schulfächer berücksichtigen.

  for (const f of profile().school) {

    if (!f.archived) {

      add(f.name, 'Eigene Fächer');

    }

  }
  for (const type of ['notes','cards','tasks','quizzes','grades']) {
    for (const item of data()[type]) add(item.subject, 'Eigene Fächer');
  }
  for (const item of Object.values(profile().progress.subjects ?? {})) {
    add(item.name, 'Eigene Fächer');
  }
  return [...entries.values()].sort((a,b) => a.name.localeCompare(b.name, 'de'));
}

function goalCards(query = '', category = '', limit = 12) {
  const scores = profile().progress.subjects ?? {};
  const name = text(query, 100);
  const search = name.toLocaleLowerCase('de');
  const catalog = subjectCatalog();
  const matches = catalog.filter(item => {
    const score = scores[subjectKey(item.name)];
    const fits = category === '*' ? Boolean(score?.goal || score?.xp)
      : !category || category === item.group;
    return fits && item.name.toLocaleLowerCase('de').includes(search);
  });
  const rank = item => {
    if (subjectKey(item.name) === subjectKey(name)) return 0;
    const score = scores[subjectKey(item.name)];
    return score?.goal ? 1 : score?.xp ? 2 : 3;
  };
  matches.sort((a,b) => rank(a) - rank(b));
  const custom = name && !catalog.some(item => subjectKey(item.name) === subjectKey(name));
  const cards = matches.slice(0, limit).map(item => {
    const score = scores[subjectKey(item.name)] ?? {};
    const goal = Number(score.goal) || 0;
    const xp = Number(score.xp) || 0;
    return `<article class="item stack subject-card">
      <small>${escape(item.group)}</small>
      <div class="row between"><h3>${escape(item.name)}</h3>${pill(xp + ' XP')}</div>
      ${goal ? `<progress aria-label="Fortschritt in ${escape(item.name)}"
          max="${goal}" value="${Math.min(xp,goal)}"></progress>
        <strong>${xp >= goal ? 'Ziel erreicht!' : 'Noch ' + (goal-xp) + ' XP'}</strong>`
        : '<small>Kein Ziel festgelegt</small>'}
      <form data-goal="${escape(item.name)}">
        ${input('Ziel in XP', 'goal', goal || '', 'type="number" min="10" max="1000000" step="10" placeholder="z. B. 100"')}
        ${submit('Speichern')}
      </form>
    </article>`;
  }).join('');
  return `<div class="row between"><strong role="status">${matches.length} Fächer</strong>
    ${custom ? button('„' + name + '“ als eigenes Fach hinzufügen', 'id="add-subject"', 'secondary') : ''}
    </div>
    ${cards ? `<div class="subject-grid">${cards}</div>
      ${matches.length > limit ? button('Weitere Fächer anzeigen', 'id="more-subjects"') : ''}`
      : empty('Keine Treffer. Prüfe den Filter oder gib den Namen eines eigenen Fachs ein.')}`;
}

function goalsScreen() {
  const categories = [...subjectGroups.map(group => group[0]), 'Eigene Fächer'];
  return `<div class="stack">
    <div>${go('Zur Übersicht','home')}</div>
    ${StudyGoals.view()}
    ${panel(`<h2>Meine Fachziele</h2>
     <p>

  Basispunkte zählen auch für das zugehörige Fach.

  Boni zählen nur insgesamt.

  Zum Entfernen Ziel leeren und speichern.

</p>
      <div class="columns">
        <label>Fach suchen oder hinzufügen
          <input type="search" maxlength="100" id="subject-search" placeholder="z. B. Mathematik">
        </label>
        <label>Bereich<select id="subject-group">
          <option value="">Alle Fächer</option>
          <option value="*">Mit Ziel oder XP</option>
          ${categories.map(c => option(c,c)).join('')}
        </select></label>
      </div>`)}
    <div id="subject-results" class="stack">${goalCards()}</div>
  </div>`;
}

function refreshGoals(limit = 12) {
  $('subject-results').innerHTML = goalCards($('subject-search').value, $('subject-group').value, limit);
}

$('view').addEventListener('input', event => {
  if (event.target.id === 'subject-search') refreshGoals();
});
$('view').addEventListener('change', event => {
  if (event.target.id === 'subject-group') refreshGoals();
});
$('view').addEventListener('click', event => {
  if (event.target.id === 'more-subjects') {
    const count = $('subject-results').querySelectorAll('.subject-card').length;
    refreshGoals(count + 12);
    $('subject-results').querySelectorAll('input')[count]?.focus();
    return;
  }
  if (event.target.id !== 'add-subject') return;
  const name = text($('subject-search').value, 100);
  if (!name) return;
  if (save((draft, active) => {
    const scores = active.progress.subjects ??= {};
    scores[subjectKey(name)] ??= { name, xp: 0 };
  }, 'Fach hinzugefügt.')) {
    $('subject-group').value = '';
    refreshGoals();
    $('subject-results').querySelector('input')?.focus();
  }
});


// =========================================
// FACHZIELE SPEICHERN
// =========================================

$('view').addEventListener('submit', event => {

  const form = event.target;

  const name = form.dataset.goal;

  if (!name) return;

  event.preventDefault();


  const raw = form.elements.goal.value;

  const goal = Number(raw);


  // Eingaben überprüfen

  if (

    raw && (

      !Number.isInteger(goal) ||

      goal < 10 ||

      goal > 1000000 ||

      goal % 10 !== 0

    )

  ) {

    return announce(
      'Bitte gib ein Vielfaches von 10 bis 1.000.000 ein.'
    );

  }


  // Änderungen speichern

  if (save((draft, active) => {

    const scores =
      active.progress.subjects ??= {};

    const entry =
      scores[subjectKey(name)] ??= {

        name: name,
        xp: 0

      };


    if (raw) {

      entry.goal = goal;

    } else {

      delete entry.goal;

    }

  },

  raw
    ? 'Fachziel gespeichert.'
    : 'Fachziel entfernt.'

  )) {
    if (page === 'folders') {

      openSchool(
        form.closest('[data-current-school]')
          .dataset.currentSchool
      );

      return;

    }
    const results = $('subject-results');
    const template = document.createElement('template');
    template.innerHTML = goalCards(name, '');
    const replacement = template.content.querySelector('.subject-card');
    if (replacement && form.closest('.subject-card')) {
      form.closest('.subject-card').replaceWith(replacement);
      replacement.querySelector('input').focus({ preventScroll: true });
    } else refreshGoals();

  }

});

// =========================================
// STUDYPRO – FACHBEREICHE UND SCHULORDNER
// =========================================

function schoolIndex(stored, entries, scores) {
  const list = Array.isArray(stored)
    ? [...stored]
    : stored === undefined ? [] : stored;

  checkStorage(Array.isArray(list));

  const names = new Map();
  const ids = new Map();

  const validId = v =>
    typeof v === 'string' &&
    /^[a-z0-9-]{1,100}$/i.test(v);

  for (const f of list) {
    checkStorage(
      isRecord(f) &&
      validId(f.id) &&
      !ids.has(f.id) &&
      text(f.name, 100) &&
      text(f.name, 100) === f.name &&
      !names.has(subjectKey(f.name)) &&
      Array.isArray(f.topics)
    );

    for (const k of [
      'teacher',
      'year',
      'description',
      'created',
      'color',
      'icon'
    ]) {
      checkStorage(
        f[k] === undefined ||
        typeof f[k] === 'string'
      );
    }

    const seen = new Set(['']);

    for (const t of f.topics) {
      checkStorage(
        isRecord(t) &&
        validId(t.id) &&
        !seen.has(t.id) &&
        text(t.name, 80) &&
        seen.has(t.parent)
      );

      seen.add(t.id);
    }

    names.set(subjectKey(f.name), f);
    ids.set(f.id, f);
  }

  function ensure(name) {
    const key = subjectKey(name);

    if (!names.has(key)) {
      const f = {
        id: id(),
        name: text(name, 100),
        topics: []
      };

      names.set(key, f);
      ids.set(f.id, f);
    }

    return names.get(key);
  }

  for (const s of Object.values(scores)) {
    s.subjectId = ensure(s.name).id;
  }

  for (const type of [
    'notes',
    'cards',
    'quizzes',
    'tasks',
    'grades'
  ]) {
    for (const row of entries[type]) {
      const f = ids.get(row.subjectId) ||
        ensure(row.subject);

      row.subjectId = f.id;
      row.subject = f.name;

      if (
        row.topicId &&
        !f.topics.some(t => t.id === row.topicId)
      ) {
        delete row.topicId;
      }
    }
  }

  return [...names.values()];
}

// =========================================
// 1. FÄCHER REGISTRIEREN
// =========================================

pages.folders = 'Meine Fächer';
screens.folders = schoolScreen;

const schoolColors = [
  'Violett',
  'Blau',
  'Grün',
  'Rose',
  'Orange',
  'Türkis',
  'Rot',
  'Gold'
];

const schoolIcons = [
  '📚',
  '📐',
  '🧪',
  '🌍',
  '🎨',
  '🎵',
  '💻',
  '⚽'
];

const schoolPages = {
  notes: 'notes',
  cards: 'cards',
  quizzes: 'quiz',
  tasks: 'planner',
  grades: 'grades'
};

// =========================================
// 2. FÄCHER SORTIEREN
// =========================================

function schoolList() {
  return [...profile().school].sort((a, b) =>
    Number(!!b.star) - Number(!!a.star) ||
    a.name.localeCompare(b.name, 'de')
  );
}

function schoolHeading(f) {
  const color = schoolColors.includes(f.color)
    ? f.color
    : 'Violett';

  const icon = schoolIcons.includes(f.icon)
    ? f.icon
    : '📚';

  return `
    <span
      class="school-mark"
      data-color="${color.toLowerCase()}"
      aria-hidden="true"
    >
      ${icon}
    </span>

    ${escape(f.name)}
    ${f.star ? ' ★' : ''}
  `;
}

// =========================================
// 3. FÄCHER AUF DEM DASHBOARD
// =========================================

function schoolHome() {
  if (!isVisible('folders')) return '';

  const stars = schoolList().filter(
    f => f.star && !f.archived
  );

  return `
    <div class="row">
      ${stars.slice(0, 4).map(f =>
        button(
          '★ ' + f.name,
          `data-open-school="${f.id}"`,
          'secondary'
        )
      ).join('')}

      ${go('Meine Fächer', 'folders')}
    </div>
  `;
}

// =========================================
// 4. FACH ERSTELLEN UND BEARBEITEN
// =========================================

function schoolForm(f = {}) {
  const select = (label, key, values) => `
    <label>
      ${label}

      <select name="${key}">
        ${values.map(v =>
          option(v, v, f[key])
        ).join('')}
      </select>
    </label>
  `;

  return `
    <form data-school-edit="${f.id || ''}">

      ${input(
        'Fachname',
        'name',
        f.name,
        'required maxlength="100"'
      )}

      <div class="columns">

        ${select('Farbe', 'color', schoolColors)}

        ${select('Symbol', 'icon', schoolIcons)}

        ${input(
          'Lehrkraft (optional)',
          'teacher',
          f.teacher,
          'maxlength="100"'
        )}

        ${input(
          'Schuljahr',
          'year',
          f.year,
          'maxlength="24"'
        )}

      </div>

      ${area(
        'Beschreibung',
        'description',
        f.description,
        'maxlength="500"'
      )}

      <div>
        ${submit(
          f.id
            ? 'Änderungen speichern'
            : 'Fach anlegen'
        )}
      </div>

    </form>
  `;
}

// =========================================
// 5. FÄCHERÜBERSICHT
// =========================================

function schoolScreen() {
  const list = schoolList();

  function group(archived) {
    return list
      .filter(f => !!f.archived === archived)
      .map(f => `
        <article
          class="item stack school-tile"
          data-school="${f.id}"
        >

          <h3>${schoolHeading(f)}</h3>

          <small>
            ${escape(
              [f.year, f.teacher]
                .filter(Boolean)
                .join(' · ')
            )}
          </small>

          <div class="row">

            ${button(
              'Ordner öffnen',
              `data-open-school="${f.id}"`,
              'secondary'
            )}

            ${button(
              f.star
                ? 'Favorit entfernen'
                : 'Favorisieren',
              `data-star="${f.id}"`
            )}

            ${button(
              archived
                ? 'Wiederherstellen'
                : 'Archivieren',
              `data-archive="${f.id}"`
            )}

          </div>

        </article>
      `).join('');
  }

  const archive = group(true);

  const count = list.length === 1
    ? '1 Fach'
    : list.length + ' Fächer';

  return `
    <div class="stack">

      ${panel(`
        <details>
          <summary>Neues Fach anlegen</summary>
          ${schoolForm()}
        </details>

        <label>
          Fächer und Inhalte durchsuchen

          <input
            type="search"
            id="school-search"
            placeholder="Fach, Lehrkraft oder Suchbegriff"
          >
        </label>

        <small id="school-count" role="status">
          ${count} insgesamt
        </small>
      `)}

      <div class="school-grid">
        ${group(false) ||
          empty('Noch keine aktiven Fächer.')}
      </div>

      ${archive ? `
        <details id="school-archive">

          <summary>Archiv</summary>

          <div class="school-grid">
            ${archive}
          </div>

        </details>
      ` : ''}

      <div id="school-detail"></div>

    </div>
  `;
}

// =========================================
// 6. FACHINHALTE
// =========================================

function schoolRows(f, type) {
  return data()[type].filter(
    r => r.subjectId === f.id
  );
}

function schoolDetail(f) {
  const score =
    profile().progress.subjects[subjectKey(f.name)];

  const xp = score?.xp || 0;
  const goal = score?.goal || 0;

  const paths = new Map([
    ['', 'Hauptordner']
  ]);

  for (const t of f.topics) {
    paths.set(
      t.id,
      paths.get(t.parent) + ' / ' + t.name
    );
  }

  const choices = current =>
    [...paths].map(([key, name]) =>
      option(key, name, current || '')
    ).join('');

  const grades = schoolRows(f, 'grades');

   // =========================================
  // STUDYPRO – GEWICHTETER FACHSCHNITT
  // =========================================

  const mean = GradeBook.summary(grades);
  const targets = schoolList()
    .filter(x => x.id !== f.id && !x.archived)
    .map(x =>
      option('to:' + x.id, 'Fach: ' + x.name)
    ).join('');

  const parts = Object.entries(schoolPages)
    .map(([type, target]) => {
      if (!isVisible(target)) return '';

      const rows = schoolRows(f, type);

      const items = rows.map(r => {
        const title =
          r.title ||
          r.front ||
          r.question ||
          r.work;

        const info = type === 'grades'
               ? number(r.value) +

            ' · ' +

            r.gScale +

            ' · Gewicht ' +

            r.gWeight
          : type === 'tasks'
            ? (r.done ? 'Erledigt' : 'Offen') +
              ' · ' + dateLabel(r.date)
            : type === 'cards'
              ? r.deck || 'Ohne Set'
              : '';

        const body =
          r.body ||
          r.back ||
                  (

            type === 'quizzes'

              ? qSolution(r)

              : ''

          ) ||
          '';

        return `
          <details
            class="item school-entry"
            data-topic="${escape(r.topicId || '')}"
            data-filed="${!!r.filed}"
          >

            <summary>
                         ${
                type === 'cards'
                  ? cardFace(r, 'front')
                  : escape(title)
              }

              ${escape(info)}
            </summary>

            <small>
              ${escape(paths.get(r.topicId || ''))}
            </small>

            ${
              type === 'notes' &&
              typeof noteHTML === 'function'
                ? noteHTML(r)
                             : `<p class="pre">${
                    type === 'cards'
                      ? cardFace(r, 'back')
                      : escape(body)
                  }</p>`
            }

            <form
              data-school-row="${type}"
              data-row="${escape(r.id)}"
            >

              <label>
                Ablage

                <select name="destination">
                  ${choices(r.topicId)}
                  ${targets}
                </select>
              </label>

              <div class="row">

                <button
                  type="submit"
                  class="button secondary"
                  value="move"
                >
                  Verschieben
                </button>

                ${materials.includes(type) ? `
                  <button
                    type="submit"
                    class="button quiet"
                    value="copy"
                  >
                    Kopieren
                  </button>
                ` : ''}

                <button
                  type="submit"
                  class="button quiet"
                  value="file"
                >
                  ${r.filed
                    ? 'Zurückholen'
                    : 'Im Ordner archivieren'}
                </button>

              </div>

            </form>

          </details>
        `;
      }).join('');

      return panel(`
        <div class="row between">

          <h3>
            ${labels[type]} (${rows.length})
          </h3>

          ${go(pages[target] + ' öffnen', target)}

        </div>

        ${type === 'grades'
               ? '<p>Gewichteter Schnitt · ' +
            mean + '</p>'
          : ''}

        ${items || empty('Noch keine Einträge.')}
      `);
    }).join('');

  return `
    <div
      class="stack"
      data-current-school="${f.id}"
    >

      ${panel(`
        <h2 tabindex="-1">
          ${schoolHeading(f)}
        </h2>

        <p>${escape(f.description)}</p>

        <small>
          ${f.created
            ? 'Erstellt am ' + escape(dateLabel(f.created))
            : 'Aus vorhandenen Daten übernommen'}
        </small>

        <details>
          <summary>Fach bearbeiten</summary>
          ${schoolForm(f)}
        </details>

        <form data-goal="${escape(f.name)}">

          <label>
            Fachziel in XP · bisher ${xp} XP

            <input
              type="number"
              name="goal"
              min="10"
              max="1000000"
              step="10"
              value="${goal || ''}"
            >
          </label>

          ${goal ? `
            <progress
              aria-label="Fachziel"
              max="${goal}"
              value="${Math.min(xp, goal)}"
            ></progress>
          ` : ''}

          <div>
            ${submit('Fachziel speichern')}
          </div>

        </form>

        ${button(
          'Leeres Fach löschen',
          `data-remove-school="${f.id}"`,
          'danger'
        )}
      `)}

      ${panel(`
        <h3>Themenordner</h3>

        <form data-school-topic>

          <label>
            Übergeordneter Ordner

            <select name="parent">
              ${choices('')}
            </select>
          </label>

          ${input(
            'Neuer Ordner',
            'topic',
            '',
            'required maxlength="80"'
          )}

          <div>
            ${submit('Ordner anlegen')}
          </div>

        </form>

        <label>
          Inhalte anzeigen

          <select id="topic-filter">

            <option value="*">
              Alle aktiven Einträge
            </option>

            ${choices('*')}

            <option value="archive">
              Ordnerarchiv
            </option>

          </select>
        </label>

        <small>
          Das Ordnerarchiv ändert nur diese Ansicht.
          Aufgaben und Noten bleiben gültig.
        </small>
      `)}

      ${parts}

    </div>
  `;
}

// =========================================
// 7. ORDNER ÖFFNEN UND FILTERN
// =========================================

function openSchool(key) {
  const box = $('school-detail');

  const f = profile().school.find(
    x => x.id === key
  );

  if (!box || !f) return;

  box.innerHTML = schoolDetail(f);

  filterSchool();

  box.querySelector('h2').focus();
}

function filterSchool() {
  const filter = $('topic-filter').value;

  for (const row of $('school-detail')
    .querySelectorAll('.school-entry')) {

    row.hidden = filter === 'archive'
      ? row.dataset.filed !== 'true'
      : row.dataset.filed === 'true' ||
        (
          filter !== '*' &&
          row.dataset.topic !== filter
        );
  }
}

$('view').addEventListener('change', e => {
  if (e.target.id === 'topic-filter') {
    filterSchool();
  }
});

// =========================================
// 8. FÄCHERSUCHE
// =========================================

$('view').addEventListener('input', e => {
  if (e.target.id !== 'school-search') return;

  const q = e.target.value.trim().toLowerCase();

  let n = 0;

  for (const tile of $('view')
    .querySelectorAll('[data-school]')) {

    const f = profile().school.find(
      x => x.id === tile.dataset.school
    );

    const match = [
      f.name,
      f.teacher,
      f.year,
      f.description,
      ...f.topics.map(t => t.name)
    ].some(v =>
      (v || '').toLowerCase().includes(q)
    ) ||

    Object.entries(schoolPages).some(
      ([type, target]) =>
        isVisible(target) &&
        schoolRows(f, type).some(r =>
          [
            r.title,
            r.body,
            r.deck,
            r.front,
            r.back,
            r.question,
            r.work
          ].some(v =>
            typeof v === 'string' &&
            v.toLowerCase().includes(q)
          )
        )
    );

    tile.hidden = !match;

    if (match) n++;
  }

  if ($('school-archive')) {
    $('school-archive').open = !!q;
  }

  $('school-count').textContent =
    n + ' Treffer';
});

// =========================================
// 9. FACH SPEICHERN
// =========================================

function schoolSave(key, change, reopen = true) {
  if (!save(
    (draft, p) =>
      change(
        p,
        p.school.find(f => f.id === key)
      ),
    'Fachverwaltung gespeichert.'
  )) return;

  render();

  if (reopen) openSchool(key);

  return true;
}

// =========================================
// 10. BUTTONS DER FACHVERWALTUNG
// =========================================

$('view').addEventListener('click', e => {
  const d = e.target.closest('button')?.dataset;

  if (!d) return;

  if (d.openSchool) {
    if (
      page === 'home' &&
      isVisible('folders')
    ) {
      window.addEventListener(
        'hashchange',
        () => openSchool(d.openSchool),
        { once: true }
      );

      navigate('folders');
    } else {
      openSchool(d.openSchool);
    }

    return;
  }

  if (page !== 'folders') return;

  const key =
    d.star ||
    d.archive ||
    d.removeSchool;

  const f = profile().school.find(
    x => x.id === key
  );

  if (!f) return;

  if (d.star || d.archive) {
    const prop = d.star ? 'star' : 'archived';

    return schoolSave(
      key,
      (_, item) => {
        item[prop] = !item[prop];
      },
      false
    );
  }

  const score =
    profile().progress.subjects[subjectKey(f.name)];

  if (
    f.topics.length ||
    score?.xp ||
    score?.goal ||
    Object.keys(schoolPages).some(
      type => schoolRows(f, type).length
    )
  ) {
    return announce(
      'Dieses Fach enthält noch Ordner, Inhalte, XP oder Ziele. Nutze das Archiv.'
    );
  }

  if (confirm(
    'Leeres Fach „' +
    f.name +
    '“ samt Fachangaben löschen?'
  )) {
    schoolSave(key, p => {
      p.school = p.school.filter(
        x => x.id !== key
      );

      delete p.progress.subjects[
        subjectKey(f.name)
      ];
    }, false);
  }
});

// =========================================
// 11. FORMULARE DER FACHVERWALTUNG
// =========================================

$('view').addEventListener('submit', e => {
  const form = e.target;

  if (
    page !== 'folders' ||
    !form.matches(
      '[data-school-edit],[data-school-topic],[data-school-row]'
    )
  ) return;

  e.preventDefault();

  const values = Object.fromEntries(
    new FormData(form)
  );

  const key =
    form.dataset.schoolEdit ??
    form.closest('[data-current-school]')
      ?.dataset.currentSchool;

  const f = profile().school.find(
    x => x.id === key
  );

  if (form.hasAttribute('data-school-edit')) {
    const name = text(values.name, 100);
    const next = subjectKey(name);

    if (
      !name ||
      profile().school.some(
        x =>
          x.id !== key &&
          subjectKey(x.name) === next
      )
    ) {
      return announce(
        'Bitte einen eindeutigen Fachnamen eingeben.'
      );
    }

    const old = f && subjectKey(f.name);

    if (
      old !== next &&
      Object.hasOwn(
        profile().progress.subjects,
        next
      )
    ) {
      return announce(
        'Für diesen Namen existiert schon ein Fachziel.'
      );
    }

    const newId = key || id();

    const saved = schoolSave(
      newId,
      (p, item) => {
        if (!item) {
          item = {
            id: newId,
            created: today(),
            topics: []
          };

          p.school.push(item);
        } else if (item.name !== name) {
          const scores = p.progress.subjects;

          if (scores[old]) {
            scores[next] = {
              ...scores[old],
              name
            };

            if (old !== next) {
              delete scores[old];
            }
          }

          for (const type of Object.keys(schoolPages)) {
            for (const r of p.data[type]) {
              if (r.subjectId === key) {
                r.subject = name;
              }
            }
          }
        }

        Object.assign(item, {
          name,
          teacher: text(values.teacher, 100),
          year: text(values.year, 24),
          description: text(values.description, 500),
          icon: values.icon,
          color: values.color
        });
      }
    );

    if (saved && f && f.name !== name) {
      if (subjectKey(subjectFilter) === old) {
        subjectFilter = name;
      }

      selectedDeck = '';

      if (
        quizMode.startsWith('own:') &&
        subjectKey(quizMode.slice(4)) === old
      ) {
        quizMode = 'own:' + name;

        if (quiz && !quiz.finished) {
          quiz.title = name;
        }
      }
    }

    return;
  }

  if (!f) return;

  if (form.hasAttribute('data-school-topic')) {
    const name = text(values.topic, 80);
    const parent = values.parent;

    if (
      !name ||
      f.topics.some(
        t =>
          t.parent === parent &&
          t.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      return announce(
        'Bitte einen eindeutigen Ordnernamen eingeben.'
      );
    }

    return schoolSave(
      key,
      (_, item) => item.topics.push({
        id: id(),
        name,
        parent
      })
    );
  }

  const type = form.dataset.schoolRow;
  const op = e.submitter?.value;

  if (
    !Object.hasOwn(schoolPages, type) ||
    !isVisible(schoolPages[type]) ||
    !['move', 'copy', 'file'].includes(op) ||
    (op === 'copy' && !materials.includes(type))
  ) return;

  const dest = values.destination;
  const other = dest.startsWith('to:');

  const target = other
    ? profile().school.find(
        x =>
          x.id === dest.slice(3) &&
          !x.archived
      )
    : f;

  if (
    !target ||
    (
      !other &&
      dest &&
      !f.topics.some(t => t.id === dest)
    )
  ) return;

  schoolSave(key, p => {
    const list = p.data[type];

    let row = list.find(
      r =>
        r.id === form.dataset.row &&
        r.subjectId === key
    );

    if (!row) return;

    if (op === 'file') {
      row.filed = !row.filed;
      return;
    }

    if (op === 'copy') {
      row = {
        ...row,
        id: id()
      };

      list.unshift(row);
    }

    Object.assign(row, {
      subject: target.name,
      subjectId: target.id,
      topicId: other ? '' : dest,
      filed: false
    });
  });
});
// Diese Unterseiten haben keinen eigenen Navigationspunkt.
pages.settings = 'Allgemeine Einstellungen';
screens.settings = settingsScreen;
pages.goals = 'Lernziele';
screens.goals = goalsScreen;
window.addEventListener('hashchange', route);
buildNavigation();
route();
// =========================================
// STUDYPRO – RESPONSIVE NAVIGATION
// =========================================

(() => {

  // =========================================
  // NAVIGATION UND MENÜBUTTON
  // =========================================

  const nav = $('nav');

  const toggle = document.createElement('button');

  toggle.id = 'nav-toggle';

  toggle.type = 'button';

  toggle.className =
    'button secondary menu-toggle';

  toggle.setAttribute(
    'aria-controls',
    'nav'
  );

  document.querySelector('.brand').append(toggle);


  // =========================================
  // MOBILES MENÜ SCHLIESSEN
  // =========================================

  function closeMenu() {

    nav.hidden = mobileNav.matches;

    syncSidebar();

  }


  // =========================================
  // MENÜBUTTON BEDIENEN
  // =========================================

  toggle.addEventListener('click', () => {

    // Smartphone und Tablet

    if (mobileNav.matches) {

      nav.hidden = !nav.hidden;

    } else {

      // Desktop-Sidebar im Profil speichern.

      save((draft, active) => {

        active.settings.sidebar =

          active.settings.sidebar === 'schmal'

            ? 'breit'

            : 'schmal';

      });

    }

    syncSidebar();

  });


  // =========================================
  // NACH AUSWAHL AUTOMATISCH SCHLIESSEN
  // =========================================

  nav.addEventListener('click', event => {

    if (event.target.closest('button')) {

      closeMenu();

    }

  });


  // =========================================
  // STUDYPRO-LOGO
  // =========================================

  $('brand-home').addEventListener(
    'click',
    closeMenu
  );


  // =========================================
  // TASTATURBEDIENUNG
  // =========================================

  document.addEventListener('keydown', event => {

    if (

      event.key === 'Escape' &&

      mobileNav.matches &&

      !nav.hidden

    ) {

      closeMenu();

      toggle.focus();

    }

  });


  // =========================================
  // SEITENWECHSEL
  // =========================================

  window.addEventListener(
    'hashchange',
    closeMenu
  );


  // =========================================
  // BILDSCHIRMGRÖSSE UND DREHUNG
  // =========================================

  mobileNav.addEventListener(
    'change',
    closeMenu
  );


  // =========================================
  // NAVIGATION INITIALISIEREN
  // =========================================

  closeMenu();

})();
// =========================================
// STUDYPRO – PROFILBILDER
// =========================================


// Profilbild oder Anfangsbuchstaben anzeigen

function avatar(item) {

  const src = item.avatar;

  if (
    typeof src === 'string' &&
    src.startsWith('data:image/jpeg;base64,')
  ) {

    return `
      <img
        class="avatar"
        alt=""
        src="${escape(src)}"
      >
    `;

  }

  const initial =
    Array.from(item.name)[0] || '?';

  return `

    <span
      class="avatar"
      aria-hidden="true"
    >

      ${escape(initial.toUpperCase())}

    </span>

  `;

}


// =========================================
// PROFILNAME UND BILD AKTUALISIEREN
// =========================================

function showProfileLabel() {

  $('profile-label').innerHTML =

    avatar(profile()) +

    escape(profile().name);

}


// =========================================
// PROFILBILD SPEICHERN
// =========================================

function saveAvatar(photo) {

  // Speichergröße überprüfen

  if (photo) {

    const copy = JSON.parse(
      JSON.stringify(state)
    );

    profile(copy).avatar = photo;

    if (
      new Blob([
        JSON.stringify(copy)
      ]).size > 900000
    ) {

      return announce(
        'Das Bild würde die Grenze von 900 KB für den Kontostand überschreiten.'
      );

    }

  }


  // Bild im aktiven Profil speichern

  if (save((draft, active) => {

    active.avatar = photo;

  },

  photo
    ? 'Profilbild gespeichert.'
    : 'Profilbild entfernt.'

  )) {

    showProfileLabel();

    $('active-avatar').innerHTML =
      avatar(profile());

    $('remove-avatar').disabled = !photo;

  }

}


// =========================================
// BILD AUSWÄHLEN UND VERARBEITEN
// =========================================

$('view').addEventListener(
  'change',

  async event => {

    const picker = event.target;

    if (picker.id !== 'avatar-file') return;

    const file = picker.files[0];

    picker.value = '';

    if (!file) return;


    // Dateiformat und Größe überprüfen

    if (

      ![
        'image/jpeg',
        'image/png',
        'image/webp'
      ].includes(file.type)

      || file.size > 10 * 1024 * 1024

    ) {

      return announce(
        'Bitte JPG, PNG oder WebP mit höchstens 10 MB wählen.'
      );

    }


    const key = storageKey;

    const activeId = state.active;

    const url = URL.createObjectURL(file);

    picker.disabled = true;

    $('remove-avatar').disabled = true;


    try {

      const img = new Image();

      img.src = url;

      await img.decode();


      // Profilwechsel berücksichtigen

      if (

        !picker.isConnected ||

        key !== storageKey ||

        activeId !== state.active

      ) {

        return;

      }


      // Bild auf 192 × 192 Pixel verkleinern

      const canvas =
        document.createElement('canvas');

      canvas.width = 192;

      canvas.height = 192;

      const ctx = canvas.getContext('2d');


      // Hintergrund für transparente Bilder

      ctx.fillStyle = '#ffffff';

      ctx.fillRect(0, 0, 192, 192);


      // Automatischer mittiger Bildzuschnitt

      const w = img.naturalWidth;

      const h = img.naturalHeight;

      const side = Math.min(w, h);

      ctx.drawImage(

        img,

        (w - side) / 2,

        (h - side) / 2,

        side,

        side,

        0,

        0,

        192,

        192

      );


      // Bild komprimieren und speichern

      saveAvatar(

        canvas.toDataURL(
          'image/jpeg',
          0.8
        )

      );

    } catch {

      if (picker.isConnected) {

        announce(
          'Bild konnte nicht verarbeitet werden.'
        );

      }

    } finally {

      URL.revokeObjectURL(url);

      if (picker.isConnected) {

        picker.disabled = false;

        $('remove-avatar').disabled =
          !profile().avatar;

      }

    }

  }

);


// =========================================
// PROFILBILD ENTFERNEN
// =========================================

$('view').addEventListener('click', event => {

  if (event.target.id === 'remove-avatar') {

    saveAvatar(null);

  }

});
// =========================================
// STUDYPRO – SPRACHSYSTEM
// =========================================


// Sonderzeichen erstellen

function specialKeys(side, code) {

  return Array.from(

    cardLanguages[code][1],

    char => button(

      char,

      `data-side="${side}"
       data-letter="${escape(char)}"`

    )

  ).join('');

}


// =========================================
// SPRACHAUSWAHL UND EINGABEFELDER
// =========================================

function languageField(card, side, label) {

  const name = side + 'Lang';

  const code = cardLanguage(card[name]);

  return `

    <label>

      Sprache der ${label}

      <select
        name="${name}"
        data-language="${side}"
      >

        ${Object.entries(cardLanguages)

          .map(([key, info]) =>

            option(
              key,
              info[0],
              code
            )

          ).join('')}

      </select>

    </label>


    ${area(

      label,

      side,

      card[side],

      `required
       maxlength="1000"
       lang="${code}"
       dir="auto"`

    )}


    <div
      class="row"
      id="keys-${side}"
    >

      ${specialKeys(side, code)}

    </div>

  `;

}


// =========================================
// SPRACHE AUTOMATISCH AKTUALISIEREN
// =========================================

$('view').addEventListener('change', event => {

  const select = event.target;

  const side = select.dataset.language;

  if (!side) return;

  const code = cardLanguage(select.value);

  select.form.elements[side].lang = code;

  $('keys-' + side).innerHTML =
    specialKeys(side, code);

});


// =========================================
// SONDERZEICHEN EINFÜGEN
// =========================================

$('view').addEventListener('click', event => {

  const key = event.target.closest('button');

  if (!key) return;

  const {
    side,
    letter,
    action
  } = key.dataset;


  if (letter) {

    const field = key.form.elements[side];

    if (

      field.value.length -

      (
        field.selectionEnd -
        field.selectionStart
      )

      + letter.length > field.maxLength

    ) {

      return;

    }


    field.focus({

      preventScroll: true

    });


    field.setRangeText(

      letter,

      field.selectionStart,

      field.selectionEnd,

      'end'

    );


    field.dispatchEvent(

      new Event('input', {

        bubbles: true

      })

    );

  }


  // =========================================
  // SPRACHAUSGABE STOPPEN
  // =========================================

  if ([

    'flip',

    'previous-card',

    'next-card',

    'stop-card'

  ].includes(action)) {

    window.speechSynthesis?.cancel();

  }


  // =========================================
  // KARTE VORLESEN
  // =========================================

  if (action !== 'read-card') return;

  const speech = window.speechSynthesis;

  if (

    !speech ||

    !window.SpeechSynthesisUtterance

  ) {

    return announce(
      'Vorlesen ist in diesem Browser nicht verfügbar.'
    );

  }


  const card = filteredCards()[cardIndex];

  if (!card) return;


  const face = flipped

    ? 'back'

    : 'front';


  const voice =
    new SpeechSynthesisUtterance(
         faceText(card, face)
    );


  // Passende Sprache auswählen

  voice.lang = cardLanguage(

    card[face + 'Lang']

  );


  // Sprechgeschwindigkeit

  voice.rate = 0.9;


  // Fehlerbehandlung

  voice.onerror = error => {

    if (![

      'canceled',

      'interrupted'

    ].includes(error.error)) {

      announce(
        'Vorlesen fehlgeschlagen. Prüfe die installierten Stimmen.'
      );

    }

  };


  speech.cancel();

  speech.speak(voice);

});


// =========================================
// VORLESEN BEI SEITENWECHSEL STOPPEN
// =========================================

window.addEventListener(

  'hashchange',

  () => window.speechSynthesis?.cancel()

);


window.addEventListener(

  'studypro-account-changed',

  () => window.speechSynthesis?.cancel()

);
