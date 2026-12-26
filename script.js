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

let lastSnapshot;

function read(key) {
  try {
    const raw = localStorage.getItem(key);

    if (key === storageKey) {
      lastSnapshot = raw;
    }

    return JSON.parse(raw ?? 'null');

  } catch {
    if (key === storageKey) {
      lastSnapshot = undefined;
    }

    return null;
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
      return title && body ? { id: key, title, subject, body } : null;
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
      return title ? { id: key, title, subject, date, done: value.done === true } : null;
    case 'grades': {
      const grade = typeof value.value === 'number' ? value.value : Number(text(value.value).replace(',', '.'));
      return text(value.subject) && Number.isFinite(grade) && grade >= 1 && grade <= 6
        ? { id: key, subject, work: text(value.work, 150) || 'Leistung', value: grade } : null;
    }
    case 'quizzes': {
      const question = text(value.question, 500);
      const options = Array.isArray(value.options) ? value.options.map(item => text(item, 500)) : [];
      const correct = value.correct;
      if (!question || options.length !== 4 || options.some(option => !option)
        || new Set(options.map(option => option.toLowerCase())).size !== 4
        || !Number.isInteger(correct) || correct < 0 || correct > 3) return null;
      return { id: key, subject, question, options, correct };
    }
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
function prepareProfile(item) {
  return {
    ...item,

    name: text(item.name, 50),

    data: normalize(item.data),

    settings: item.settings ?? {},

    avatar: item.avatar ?? null,

    progress: item.progress ?? {
      xp: 0,
      days: {},
      subjects: {}
    }
  };
}
function load() {
  const saved = read(storageKey);
  const profiles = Array.isArray(saved?.profiles)
    ? saved.profiles.filter(item => text(item?.id) && text(item?.name))
     .map(prepareProfile)
    : [];

  if (profiles.length) {
    const active = profiles.some(item => item.id === saved.active) ? saved.active : profiles[0].id;
    return { profiles, active };
  }

  const old = storageKey === guestStorageKey ? read('studypro-data') : null;
  const defaultName = storageKey === guestStorageKey ? 'Gast' : 'Mein Lernprofil';

const first = {
  id: id(),
  name: text(old?.name, 50) || defaultName,
 data: old
};
 return {
  profiles: [prepareProfile(first)],
  active: first.id
};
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

function announce(message) {
  $('notice').textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => { $('notice').textContent = ''; }, 5000);
}

// Tägliches Lernziel

const dailyGoal = 3;

function dailyPanel() {

  const { xp, days } = profile().progress;

  const count = days[today()]?.actions.length ?? 0;

  return panel(`

    <div class="row between">

      <h2>Dein Tagesziel</h2>

      ${pill(xp + ' XP insgesamt')}

    </div>

    <progress
      aria-label="Tagesziel"
      max="${dailyGoal}"
      value="${Math.min(count, dailyGoal)}">
    </progress>

    <strong>
      ${count >= dailyGoal
        ? 'Ziel erreicht! 30 Bonus-XP erhalten.'
        : count + ' von ' + dailyGoal + ' Lernaktivitäten'}
    </strong>
    ${mascotPanel(count)}
    <p>
      Jede erledigte Aufgabe und jedes abgeschlossene
      Quiz bringen 10 XP. Jede Aufgabe zählt einmal am Tag.
    </p>

    <div class="row">

      ${go('Aufgaben öffnen', 'planner')}

      ${go('Quiz starten', 'quiz')}

    </div>

  `);
}

// Speichersystem

function save(change, message, activity = null) {
  const draft = JSON.parse(JSON.stringify(state));
  change(draft, profile(draft));
    // =========================================
  // STUDYPRO – XP UND BELOHNUNGEN
  // =========================================

  if (activity) {

    const progress = profile(draft).progress;

    const day = progress.days[today()] ??= {
      actions: []
    };

    // Doppelte Belohnungen verhindern

    if (!day.actions.includes(activity)) {

      day.actions.push(activity);

      const bonus = day.actions.length === dailyGoal;

      progress.xp += bonus ? 40 : 10;
      addSubjectXP(profile(draft), activity);
      message += bonus
        ? ' Tagesziel erreicht! +40 XP'
        : ' +10 XP';

    }

  }

  try {
   if (
  lastSnapshot === undefined ||
  localStorage.getItem(storageKey) !== lastSnapshot
) {
  announce(
    'Speicherstand unlesbar oder geändert. Kopiere offene Eingaben und lade die Seite neu.'
  );

  return false;
}

const raw = JSON.stringify(draft);

localStorage.setItem(storageKey, raw);

lastSnapshot = raw;
  } catch {
    announce('Speichern fehlgeschlagen. Prüfe den lokalen Speicher deines Browsers.');
    return false;
  }

  state = draft;
  if (message) announce(message);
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
  return `<label>${label}<input name="${name}" value="${escape(value)}" ${attributes}></label>`;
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

function dashboard() {
  const { notes, cards, tasks, grades } = data();
  const done = tasks.filter(task => task.done).length;
  const stats = [
    ['notes', notes.length, 'Lernzettel'],
    ['cards', cards.length, 'Karteikarten'],
    ['planner', tasks.length - done, 'Offene Aufgaben'],
    ['grades', grades.length, 'Noten']
  ];

   // Sichtbare Übersichtskarten

  const tiles = stats.filter(
    ([key]) => isVisible(key)
  );


  // Sichtbare Lernwerkzeuge

  const tools = [

    go('Lernassistent', 'assistant'),

    go('Quiz', 'quiz'),

    go('Material teilen', 'share')

  ].join('');


   // =========================================
  // STUDYPRO – MODERNE STARTSEITE
  // =========================================


  // Nächste offene Aufgabe ermitteln

  const nextTask = isVisible('planner') && tasks

    .filter(task => !task.done)

    .sort((a, b) =>

      (a.date || '9999').localeCompare(
        b.date || '9999'
      )

    )[0];


  return `

    <div class="home-top">

      <section class="hero">


        <small>

          ${new Date().toLocaleDateString(
            'de-DE',
            {
              weekday: 'long',
              day: 'numeric',
              month: 'long'
            }
          )}

        </small>


        <h2>

          ${profile().name === 'Gast'

            ? 'Willkommen bei StudyPro'

            : 'Hallo, ' + escape(profile().name)}

        </h2>


        ${nextTask ? `

          <p>

            <strong>
              ${escape(nextTask.title)}
            </strong>

            <br>

            ${escape(nextTask.subject)}

            ·

            ${escape(dateLabel(nextTask.date))}

            ${nextTask.date &&
              nextTask.date < today()

              ? ' · Überfällig'

              : ''}

          </p>

        ` : `

          <p>
            Was möchtest du heute lernen?
          </p>

        `}


        <div class="row">

          ${go(
            nextTask
              ? 'Zum Lernplaner'
              : 'Aufgabe planen',
            'planner'
          )}

          ${go(
            'Fachziele',
            'goals'
          )}

        </div>

      </section>


      ${dailyPanel()}

    </div>

    ${tiles.length ? `

      <div class="tiles">

        ${tiles.map(([target, count, label]) => `

          <button
            class="tile"
            type="button"
            data-page="${target}"
          >

            <strong>${count}</strong>

            <small>${label}</small>

          </button>

        `).join('')}

      </div>

    ` : ''}


    ${tools || isVisible('planner') ? `

      <div class="columns">

        ${tools ? panel(`

          <h2>Lernwerkzeuge</h2>

          <div class="row">

            ${tools}

          </div>

        `) : ''}


        ${isVisible('planner') ? panel(`

          <h2>Lernfortschritt</h2>

          <p>
            ${done} von ${tasks.length}
            Aufgaben erledigt
          </p>

          <progress
            aria-label="Erledigte Aufgaben"
            value="${done}"
            max="${Math.max(tasks.length, 1)}"
          ></progress>

        `) : ''}

      </div>

    ` : ''}

  `;
}

function noteList() {
  const query = search.trim().toLowerCase();
  return data().notes.filter(note =>
    [note.title, note.subject, note.body].join(' ').toLowerCase().includes(query)
  ).map(note => `
    <article class="item stack">
      <div>${pill(note.subject)}<h3>${escape(note.title)}</h3></div>
      <p class="pre">${escape(note.body)}</p>
      <div class="row">${controls('notes', note)}
      ${isVisible('assistant')

  ? button(
      'Im Assistenten nutzen',
      `data-action="use-note" data-id="${escape(note.id)}"`,
      'secondary'
    )

  : ''

}
      </div>
    </article>
  `).join('') || empty(query ? 'Kein Lernzettel gefunden.' : 'Noch keine Lernzettel vorhanden.');
}

function notesScreen() {
  const note = editable('notes');
  return `<div class="columns">
    ${entryForm('notes', 'Lernzettel erstellen',
      input('Titel', 'title', note.title, 'required maxlength="150"') +
      input('Fach', 'subject', note.subject, 'maxlength="100"') +
      area('Inhalt', 'body', note.body, 'required maxlength="20000"'),
      'Lernzettel speichern')}
    ${panel(`<h2>Deine Lernzettel</h2>
      <label>Lernzettel suchen<input id="search" type="search" value="${escape(search)}"></label>
      <div class="stack" id="notes-list">${noteList()}</div>`)}
  </div>`;
}

// =========================================
// STUDYPRO – KARTENFILTER
// =========================================

let selectedDeck = '';

let cardQuery = '';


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
function cardStage() {
  const cards = filteredCards();
  if (!cards.length) return empty('Für diese Auswahl gibt es keine Karten.');
  cardIndex = Math.min(cardIndex, cards.length - 1);
  const card = cards[cardIndex];
  const disabled = cards.length < 2 ? 'disabled' : '';

  return `
    <button class="flash" type="button" data-action="flip">
          <small>

        ${flipped ? 'Antwort' : 'Frage'}

        ·

        ${cardIndex + 1} von ${cards.length}

      </small>


      <span

        dir="auto"

        lang="${cardLanguage(

          flipped

            ? card.backLang

            : card.frontLang

        )}"

      >

        ${escape(

          flipped

            ? card.back

            : card.front

        )}

      </span>

    </button>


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
      ${button('Zurück', `data-action="previous-card" ${disabled}`)}
      ${action('Umdrehen', 'flip')}
      ${button('Weiter', `data-action="next-card" ${disabled}`)}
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

          <h3>${escape(item.front)}</h3>

          <details>

            <summary>
              Antwort anzeigen
            </summary>

            <p class="pre">
              ${escape(item.back)}
            </p>

          </details>

        </div>

        ${controls('cards', item)}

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

      `)}


      <div class="columns">


        ${panel(`

          <h2>Auswahl üben</h2>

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

function plannerScreen() {
  const task = editable('tasks');
  const tasks = [...data().tasks].sort((a, b) =>
    Number(a.done) - Number(b.done) || (a.date || '9999').localeCompare(b.date || '9999')
  );

  return `<div class="columns">
    ${entryForm('tasks', 'Lernaufgabe planen',
      input('Aufgabe', 'title', task.title, 'required maxlength="150"') +
      input('Fach', 'subject', task.subject, 'maxlength="100"') +
      input('Termin', 'date', task.date, 'type="date"'),
      'Aufgabe hinzufügen')}
    ${panel(`<h2>Deine Aufgaben</h2>${tasks.map(item => `
      <article class="item row between">
        <div>
          <label class="check">
            <input type="checkbox" data-task="${escape(item.id)}" ${item.done ? 'checked' : ''}>
            ${escape(item.title)}
          </label>
          <small>${escape(item.subject)} · ${dateLabel(item.date)}${!item.done && item.date && item.date < today() ? ' · Überfällig' : ''}</small>
        </div>
        ${controls('tasks', item)}
      </article>`).join('') || empty('Noch keine Aufgaben geplant.')}`)}
  </div>`;
}

function gradesScreen() {
  const grade = editable('grades');
  const grades = data().grades;
  const mean = entries => number(entries.reduce((sum, item) => sum + item.value, 0) / entries.length);

  return `<div class="columns">
    ${entryForm('grades', 'Note eintragen',
      input('Fach', 'subject', grade.subject, 'required maxlength="100"') +
      input('Leistung', 'work', grade.work, 'maxlength="150"') +
      input('Note von 1 bis 6', 'value', grade.value === undefined ? '' : String(grade.value).replace('.', ','), 'required inputmode="decimal"'),
      'Note speichern')}
    ${panel(`<h2>Deine Noten</h2>${grades.length ? `
      <p><strong>Durchschnitt ${mean(grades)}</strong> <small>ungewichtet</small></p>
      <div class="row">${subjects(grades).map(subject => pill(subject + ' ' + mean(grades.filter(item => item.subject === subject)))).join('')}</div>
      ${grades.map(item => `<article class="item row between">
        <div><h3>${escape(item.subject)} · ${number(item.value)}</h3><small>${escape(item.work)}</small></div>
        ${controls('grades', item)}
      </article>`).join('')}
    ` : empty('Noch keine Noten eingetragen.')}`)}
  </div>`;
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

function quizStage() {
  if (!quiz) return empty('Wähle ein Quiz aus und starte eine Runde.');
  if (quiz.finished) return `<h3>${quiz.score} von ${quiz.questions.length} Fragen richtig beantwortet.</h3>`;

  const question = quiz.questions[quiz.index];
  const answered = quiz.answer !== null;
  return `
    <small>Frage ${quiz.index + 1} von ${quiz.questions.length}</small>
    <h3>${escape(question.question)}</h3>
    <div class="answers stack">${question.options.map((label, index) => {
      const style = answered && index === question.correct ? 'right' :
        answered && index === quiz.answer ? 'wrong' : 'quiet';
      return button(label, `data-answer="${index}" ${answered ? 'disabled' : ''}`, style);
    }).join('')}</div>
    ${answered ? `<p role="status">${quiz.answer === question.correct ? 'Richtig!' : 'Richtige Antwort: ' + escape(question.options[question.correct])}</p>
      <div>${action(quiz.index + 1 === quiz.questions.length ? 'Ergebnis anzeigen' : 'Nächste Frage', 'next-question')}</div>` : ''}
  `;
}

function quizScreen() {
  const question = editable('quizzes');
  const own = data().quizzes;
  const options = option('mixed', 'Gemischtes Beispielquiz', quizMode) +
    subjects(examples).map(subject => option(subject, subject, quizMode)).join('') +
    subjects(own).map(subject => option('own:' + subject, 'Eigene Fragen · ' + subject, quizMode)).join('');

  return `
    <div class="columns">
      ${panel(`<h2>Wissen testen</h2><form id="quiz-form">
        <label>Quiz auswählen<select name="mode">${options}</select></label><div>${submit('Quiz starten')}</div>
        </form><div class="stack" id="quiz-stage">${quizStage()}</div>`)}
      ${entryForm('quizzes', 'Eigene Frage erstellen',
        input('Frage', 'question', question.question, 'required maxlength="500"') +
        input('Fach', 'subject', question.subject, 'maxlength="100"') +
        [0, 1, 2, 3].map(index => input('Antwort ' + (index + 1), 'choice' + index, question.options?.[index], 'required maxlength="500"')).join('') +
        `<label>Richtige Antwort<select name="correct">
          ${[0, 1, 2, 3].map(index => option(String(index), 'Antwort ' + (index + 1), String(question.correct ?? 0))).join('')}
        </select></label>`,
        'Frage speichern')}
    </div>
    <h2 class="section-title">Deine Fragen</h2>
    <div class="stack">${own.map(item => `<article class="item row between">
      <div>${pill(item.subject)}<h3>${escape(item.question)}</h3></div>${controls('quizzes', item)}
    </article>`).join('') || empty('Noch keine eigenen Fragen.')}</div>
    <h2 class="section-title">Letzte Quizversuche</h2>
    <div class="stack">${data().results.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map(item =>
      `<div class="item row between"><span>${escape(item.title)} · ${dateLabel(item.date)}</span><strong>${item.score} / ${item.total}</strong></div>`
    ).join('') || empty('Noch keine abgeschlossenen Versuche.')}</div>
  `;
}

function startQuiz(mode) {
  const own = mode.startsWith('own:');
  const subject = own ? mode.slice(4) : mode;
  const questions = (own ? data().quizzes : examples).filter(item => mode === 'mixed' || item.subject === subject);
  if (!questions.length) return announce('Für diese Auswahl gibt es keine Fragen.');

  quizMode = mode;
  quiz = {
    title: mode === 'mixed' ? 'Gemischtes Beispielquiz' : subject,
    index: 0,
    score: 0,
    answer: null,
    finished: false,
    questions: shuffle(questions).map(item => {
      const options = shuffle(item.options);
      return { ...item, options, correct: options.indexOf(item.options[item.correct]) };
    })
  };
  updateQuiz('[data-answer]');
}

function updateQuiz(focus) {
  $('quiz-stage').innerHTML = quizStage();
  if (focus) $('quiz-stage').querySelector(focus)?.focus();
}

function nextQuestion() {
  if (!quiz || quiz.finished || quiz.answer === null) return;

  if (quiz.index + 1 < quiz.questions.length) {
    quiz.index++;
    quiz.answer = null;
    updateQuiz('[data-answer]');
    return;
  }

  const result = {
    id: id(), title: quiz.title, date: today(),
    score: quiz.score, total: quiz.questions.length
  };

   if (save(
    (draft, active) => active.data.results.unshift(result),
    'Quizversuch gespeichert.',
    'quiz:' + result.id
  )) {
    quiz.finished = true;
    render();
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
        ${button(item.saved ? 'Karte gespeichert' : 'Als Karteikarte speichern',
          `data-action="save-chat-card" data-index="${index}" ${item.saved ? 'disabled' : ''}`, 'secondary')}` : ''}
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
    ${panel(`<h2>Profil sichern und importieren</h2>
      <p class="muted">Die Sicherung enthält auch Aufgaben, Noten und Quizversuche. Ein Import ergänzt das aktive Profil um neue Einträge.</p>
      <div>${action('Profilsicherung herunterladen', 'backup')}</div>
      <label>StudyPro-Datei auswählen<input id="import-file" type="file" accept=".json,application/json"></label>`)}    ${panel(`

      <h2>Lernfortschritt</h2>

      <p>
        ${pill(profile().progress.xp + ' XP insgesamt')}
      </p>

      <p class="muted">
        Tagesübersicht für das aktive Profil
        mit Aufgaben, Quiz und XP.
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

function download(kind, entries) {
  const payload = JSON.stringify({ app: 'StudyPro', version: 2, kind, data: entries }, null, 2);
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = kind === 'backup' ? 'studypro-profilsicherung.json' : 'studypro-lernmaterial.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  announce('Download gestartet.');
}

async function importFile(file) {
  if (!file) return;
  const target = state.active;
  let incoming;
  try {
    const payload = JSON.parse(await file.text());
    if (payload?.app === 'StudyPro' && payload.version === 2 && ['materials', 'backup'].includes(payload.kind)) {
      const keys = payload.kind === 'backup' ? types : materials;
      if (!keys.every(type => Array.isArray(payload.data?.[type]))) throw new Error();
      incoming = normalize(Object.fromEntries(keys.map(type => [type, payload.data[type]])));
    } else if (['notes', 'cards', 'tasks', 'grades'].every(type => Array.isArray(payload?.[type]))) {
      incoming = normalize(payload);
    } else {
      throw new Error();
    }
  } catch {
    return announce('Diese Datei ist keine gültige StudyPro-Datei.');
  }

  if (target !== state.active) return announce('Wähle die Datei im gewünschten Profil erneut aus.');

  const additions = types.flatMap(type => {
    const existing = new Set(data()[type].map(item => item.id));
    return incoming[type].filter(item => !existing.has(item.id)).map(item => [type, item]);
  });

  if (!additions.length) return announce('Keine neuen Einträge in dieser Datei.');
  const message = additions.length === 1 ? '1 neuer Eintrag importiert.' : `${additions.length} neue Einträge importiert.`;
  if (save((draft, active) => {
    for (const [type, item] of additions) active.data[type].push(item);
  }, message)) render();
}

function profilesScreen() {
  return `<div class="columns">
    ${panel(`<h2>Lokale Profile</h2><p class="muted">Jedes Profil hat eigene Daten in diesem Browser.</p>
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
      </article>`).join('')}`)}
    ${panel(`<h2>Neues Profil</h2><form id="profile-create">
      ${input('Name', 'name', '', 'required maxlength="50"')}<div>${submit('Profil erstellen')}</div>
      </form><h2>Aktives Profil umbenennen</h2><form id="profile-rename">
      ${input('Profilname', 'name', profile().name, 'required maxlength="50"')}<div>${submit('Namen speichern')}</div>
      </form>`)}
  </div>`;
}

function resetProfileView() {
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

function render() {
    applyDesign();
    // Ausgeblendete Seiten berücksichtigen

  if (!isVisible(page)) {

    page = 'home';

    history.replaceState(
      null,
      '',
      '#home'
    );

  }


  // Navigation aktualisieren

  for (
    const link of $('nav').querySelectorAll('button')
  ) {

    link.hidden = !isVisible(
      link.dataset.page
    );

  }
  $('page-title').textContent = pages[page];
 showProfileLabel();
  for (const item of $('nav').querySelectorAll('button')) {
    if (item.dataset.page === page) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  $('view').innerHTML = screens[page]();
  if ($('chat')) $('chat').scrollTop = $('chat').scrollHeight;
}

function route() {
  const hash = location.hash.slice(1);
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
  if (location.hash === '#' + target) route();
  else location.hash = target;
}

function saveEntry(type, values) {
  const previous = editable(type);
  if (type === 'tasks') values.done = previous.done ?? false;
  if (type === 'quizzes') {
    values.options = [0, 1, 2, 3].map(index => values['choice' + index]);
    values.correct = Number(values.correct);
  }

  const item = cleanEntry(type, { ...values, id: previous.id || id() });
  if (!item) {
    const message = type === 'grades' ? 'Gib ein Fach und eine Note zwischen 1 und 6 ein.'
      : type === 'quizzes' ? 'Gib eine Frage und vier unterschiedliche Antworten ein.'
      : 'Fülle die Pflichtfelder aus.';
    return announce(message);
  }

  if (save((draft, active) => {
    const list = active.data[type];
    const index = list.findIndex(entry => entry.id === item.id);
    if (index >= 0) list[index] = item;
    else list.unshift(item);
  }, 'Eintrag gespeichert.')) {
    edit = null;
    if (type === 'notes') search = '';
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
  if (target.page) return navigate(target.page);
  if (target.prompt !== undefined) return ask(prompts[Number(target.prompt)][1]);

  if (target.answer !== undefined && quiz && quiz.answer === null && !quiz.finished) {
    quiz.answer = Number(target.answer);
    if (quiz.answer === quiz.questions[quiz.index].correct) quiz.score++;
    return updateQuiz('[data-action="next-question"]');
  }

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
      if (confirm('Diesen Eintrag löschen?') && save((draft, active) => {
        active.data[target.type] = active.data[target.type].filter(item => item.id !== target.id);
      }, 'Eintrag gelöscht.')) {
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
    case 'backup':
      download('backup', data());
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
           if (task) task.done = control.checked;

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
          case 'visibility-form': {

      const shown = fields.getAll('visible');

      const hidden =
        event.submitter?.value === 'all'

          ? []

          : optionalPages().filter(
              key => !shown.includes(key)
            );

      if (save((draft, active) => {

        active.settings.hiddenPages = hidden;

      }, 'Auswahl gespeichert.')) {

        render();

      }

      break;

    }
    case 'entry-form':
      saveEntry(form.dataset.type, Object.fromEntries(fields));
      break;
    case 'quiz-form':
      startQuiz(fields.get('mode'));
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

function buildNavigation() {
  const navigation = $('nav');

  navigation.replaceChildren();

  for (const [key, label] of Object.entries(pages)) {
    if (typeof screens[key] !== 'function') {
      continue;
    }

    const link = document.createElement('button');

    link.type = 'button';
    link.className = 'nav-button';
    link.dataset.page = key;
    link.textContent = label;

    navigation.append(link);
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

// Gespeichertes Design anwenden

function applyDesign() {

  const settings = profile().settings;

  const root = document.documentElement;

  root.dataset.color =
    settings.color || 'violett';

  root.dataset.shape =
    settings.shape || 'standard';

}


// =========================================
// DESIGN-EINSTELLUNGEN
// =========================================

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
        class="row"
        role="group"
        aria-labelledby="color-title"
      >

        ${choices('color', [
          'Violett',
          'Blau',
          'Grün',
          'Rose',
          'Orange'
        ])}

      </div>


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

    </div>


    <div class="hero">

      <h2>Vorschau</h2>

      <p>
        So sieht dein Lernbereich aus.
      </p>

      ${go('Zur Übersicht', 'home')}

    </div>

  `);

}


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
    !['color', 'shape'].includes(input.name)
  ) {
    return;
  }

  if (save((draft, active) => {

    active.settings[input.name] = input.value;

  }, 'Design gespeichert.')) {

    applyDesign();

  } else {

    render();

  }

});


// =========================================
// DESIGNSEITE REGISTRIEREN
// =========================================

window.addEventListener('hashchange', route);

registerPage(
  'design',
  'Design',
  designScreen
);
// =========================================
// STUDYPRO – OPTIONENMENÜ
// =========================================

// Einstellbare Lernbereiche ermitteln

function optionalPages() {

  return Object.keys(pages).filter(key =>

    ![
      'home',
      'profiles',
      'options'
    ].includes(key)

  );

}


// Sichtbarkeit überprüfen

function isVisible(key) {

  const hidden = profile().settings.hiddenPages;

  return !optionalPages().includes(key) ||
    !Array.isArray(hidden) ||
    !hidden.includes(key);

}


// Optionenmenü erstellen

function optionsScreen() {

  return panel(`

    <h2>Meine Lernbereiche</h2>

    <p>
      Wähle, was du sehen möchtest.
      Deine Daten bleiben erhalten.
    </p>

    <form id="visibility-form">

      ${optionalPages().map(key => `

        <label class="item check">

          <input
            type="checkbox"
            name="visible"
            value="${key}"
            ${isVisible(key) ? 'checked' : ''}
          >

          ${escape(pages[key])}

        </label>

      `).join('')}

      <div class="row">

        ${submit('Auswahl speichern')}

        <button
          class="button secondary"
          type="submit"
          value="all"
        >
          Alle einblenden
        </button>

      </div>

    </form>
    <h2>Mein Maskottchen</h2>

    <form id="mascot-form">


      ${owl(true)}


      ${input(

        'Name',

        'nickname',

        mascotName(),

        'maxlength="24"'

      )}


      <label class="check">

        <input

          type="checkbox"

          name="showOwl"

          ${profile().settings.hideMascot
            ? ''
            : 'checked'}

        >

        Auf der Übersicht anzeigen

      </label>


      ${submit('Maskottchen speichern')}


    </form>
  `);

}


// Optionen zur Navigation hinzufügen

registerPage(
  'options',
  'Optionen',
  optionsScreen
);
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
    'Datum;Aufgaben mit XP;Quizversuche;Richtige Antworten;Fragen;Tagesziel erreicht;Tages-XP'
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

    const reached = actions.length >= dailyGoal;

    const xp = actions.length * 10
      + (reached ? 30 : 0);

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

function addSubjectXP(active, activity) {

  let name;

  // Aufgaben auswerten

  if (activity.startsWith('task:')) {

    name = active.data.tasks.find(
      task => task.id === activity.slice(5)
    )?.subject;

  }

  // Fachquiz auswerten

  else if (
    activity.startsWith('quiz:') &&
    quizMode !== 'mixed'
  ) {

    name = active.data.results.find(
      result => result.id === activity.slice(5)
    )?.title;

  }

  if (!name) return;


  // Fachspeicher vorbereiten

  const scores =
    active.progress.subjects ??= {};

  const key = subjectKey(name);

  const entry = scores[key] ??= {

    name: name,
    xp: 0

  };


  // Punkte hinzufügen

  entry.xp += 10;

}


// =========================================
// FACHZIELE – BENUTZEROBERFLÄCHE
// =========================================

function goalsScreen() {

  const scores =
    profile().progress.subjects ?? {};

  const names = new Map();


  // Vorhandene Schulfächer erkennen

  for (const item of [

    ...examples,
    ...data().tasks,
    ...data().quizzes

  ]) {

    names.set(
      subjectKey(item.subject),
      item.subject
    );

  }


  // Bereits gespeicherte Fächer laden

  for (const entry of Object.values(scores)) {

    names.set(
      subjectKey(entry.name),
      entry.name
    );

  }


  // Alphabetisch sortieren

  const cards = [...names.values()]

    .sort((a, b) => a.localeCompare(b, 'de'))

    .map(name => {

      const {
        xp = 0,
        goal
      } = scores[subjectKey(name)] ?? {};


      // Fachkarte erstellen

      return panel(`

        <div class="row between">

          <h2>${escape(name)}</h2>

          ${pill(xp + ' XP')}

        </div>


        ${goal ? `

          <progress
            aria-label="Fortschritt in ${escape(name)}"
            max="${escape(goal)}"
            value="${Math.min(xp, goal)}">
          </progress>


          <strong>

            ${xp >= goal

              ? 'Ziel erreicht!'

              : 'Noch ' + (goal - xp) + ' XP'}

          </strong>

        ` : `

          <p>
            Noch kein Ziel festgelegt.
          </p>

        `}


        <form data-goal="${escape(name)}">

          ${input(
            'Ziel in XP',
            'goal',
            goal ?? '',
            'type="number" min="10" max="1000000" step="10" placeholder="z. B. 100"'
          )}

          ${submit('Ziel speichern')}

        </form>

      `);

    }).join('');


  // Gesamte Seite erstellen

  return `

    <div class="stack">

      ${panel(`

        <h2>Meine Fachziele</h2>

        <p>
          Aufgaben und Fachquiz bringen
          jeweils 10 Fach-XP.
        </p>

        <p>
          Tagesboni und gemischte Quiz zählen
          nur für die Gesamt-XP.
        </p>

        <p class="muted">
          Zum Entfernen eines Ziels das
          Eingabefeld leeren und speichern.
        </p>

      `)}


      <div class="columns">

        ${cards}

      </div>

    </div>

  `;

}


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

    render();

  }

});


// =========================================
// FACHZIELE ZUR NAVIGATION HINZUFÜGEN
// =========================================

registerPage(
  'goals',
  'Fachziele',
  goalsScreen
);
// =========================================
// STUDYPRO – RESPONSIVE NAVIGATION
// =========================================

(() => {

  const nav = $('nav');

  const compact = matchMedia(
    '(max-width: 1100px)'
  );


  // Menübutton erstellen

  const toggle = document.createElement('button');

  toggle.type = 'button';

  toggle.className =
    'button secondary menu-toggle';

  toggle.setAttribute(
    'aria-controls',
    'nav'
  );

  document.querySelector('.brand').append(toggle);


  // Menü öffnen und schließen

  function menu(open) {

    nav.hidden = compact.matches && !open;

    toggle.hidden = !compact.matches;

    toggle.textContent = nav.hidden
      ? 'Menü'
      : 'Schließen';

    toggle.setAttribute(
      'aria-expanded',
      String(!nav.hidden)
    );

  }


  // Menübutton bedienen

  toggle.addEventListener('click', () => {

    menu(nav.hidden);

  });


  // Nach Auswahl automatisch schließen

  nav.addEventListener('click', event => {

    if (event.target.closest('button')) {

      menu(false);

    }

  });


  // Mit Escape schließen

  document.addEventListener('keydown', event => {

    if (
      event.key === 'Escape' &&
      compact.matches &&
      !nav.hidden
    ) {

      menu(false);

      toggle.focus();

    }

  });


  // Bei Seitenwechsel aktualisieren

  window.addEventListener(
    'hashchange',
    () => menu(false)
  );


  // Bildschirmgröße und Drehung erkennen

  compact.addEventListener(
    'change',
    () => menu(false)
  );


  // Navigation initialisieren

  menu(false);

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
      card[face]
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
// =========================================
// STUDYPRO – MASKOTTCHEN PICO
// =========================================


// Eule zeichnen

function owl(happy) {

  return `

    <svg
      class="owl"
      viewBox="0 0 120 112"
      aria-hidden="true"
    >

      <!-- Schatten -->

      <ellipse
        cx="60"
        cy="103"
        rx="43"
        ry="5"
        fill="#19203a"
        opacity=".12"
      />


      <!-- Körper und Ohren -->

      <path

        fill="currentColor"

        d="
          M22 44
          Q14 24 20 9
          L42 20
          Q60 14 78 20
          L100 9
          Q106 24 98 44
          C115 110 5 110 22 44
          Z
        "

      />


      <!-- Gesicht -->

      <path

        fill="#fff6e2"

        d="
          M60 38
          C15 0 10 84 60 88
          C110 84 105 0 60 38
          Z
        "

      />


      <!-- Augen -->

      <g fill="#20213e">

        ${happy ? `

          <path

            d="
              M35 50
              q7-12 14 0
              M71 50
              q7-12 14 0
            "

            fill="none"
            stroke="#20213e"
            stroke-width="5"
            stroke-linecap="round"

          />

        ` : `

          <circle
            cx="42"
            cy="47"
            r="9"
          />

          <circle
            cx="78"
            cy="47"
            r="9"
          />

          <circle
            cx="45"
            cy="44"
            r="3"
            fill="white"
          />

          <circle
            cx="81"
            cy="44"
            r="3"
            fill="white"
          />

        `}

      </g>


      <!-- Schnabel -->

      <path

        fill="#ed901d"

        d="
          M53 55
          Q60 50 67 55
          L60 64
          Z
        "

      />


      <!-- Wangen -->

      <path

        fill="#ffb5a8"

        d="
          M29 60h12v4H29z
          M79 60h12v4H79z
        "

      />


      <!-- Aufgeschlagenes Buch -->

      <path

        fill="#ffffff"

        stroke="#242544"

        stroke-width="3"

        stroke-linejoin="round"

        d="
          M60 78
          Q41 67 17 70
          L23 96
          Q43 93 60 102
          Q77 93 97 96
          L103 70
          Q79 67 60 78
          V102
        "

      />


      <!-- Flügel -->

      <path

        fill="currentColor"

        d="
          M20 65
          Q1 73 17 89
          Q34 89 20 65
          M100 65
          Q119 73 103 89
          Q86 89 100 65
        "

      />


      <!-- Goldener Stern -->

      <path

        fill="#ffc34c"

        d="
          M60 1
          L63 9
          L72 12
          L63 15
          L60 23
          L57 15
          L48 12
          L57 9
          Z
        "

      />

    </svg>

  `;

}


// =========================================
// NAME DES MASKOTTCHENS
// =========================================

function mascotName() {

  return text(

    profile().settings.mascotName,

    24

  ) || 'Pico';

}


// =========================================
// MOTIVATIONSSYSTEM
// =========================================

function mascotPanel(count) {

  // Sichtbarkeit überprüfen

  if (profile().settings.hideMascot) {

    return '';

  }


  // Verbleibende Aktivitäten

  const left = dailyGoal - count;


  // Passende Nachricht auswählen

  const message =

    left <= 0

      ? 'Geschafft! Zeit für eine kleine Pause.'

      : count === 0

        ? 'Womit möchtest du heute starten?'

        : left === 1

          ? 'Nur noch eine Aktivität bis zum Tagesziel!'

          : 'Gut gemacht! Noch ' +
            left +
            ' Aktivitäten bis zum Ziel.';


  // Maskottchen darstellen

  return `

    <div class="buddy">

      ${owl(left <= 0)}

      <div>

        <strong>

          ${escape(mascotName())}

        </strong>

        <br>

        ${message}

      </div>

    </div>

  `;

}


// =========================================
// MASKOTTCHEN-EINSTELLUNGEN SPEICHERN
// =========================================

$('view').addEventListener('submit', event => {

  const form = event.target;

  if (form.id !== 'mascot-form') return;

  event.preventDefault();

  const fields = new FormData(form);


  if (save((draft, active) => {

    active.settings.mascotName =

      text(
        fields.get('nickname'),
        24
      ) || 'Pico';


    active.settings.hideMascot =

      !fields.has('showOwl');


  }, 'Maskottchen gespeichert.')) {

    form.elements.nickname.value =
      mascotName();

  }

});
