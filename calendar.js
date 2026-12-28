// =========================================
// STUDYPRO – SCHRITT 23
// PROFESSIONELLER SCHULKALENDER
// VERSION 23.0.0
// =========================================

const SchoolCal = (() => {


  // =========================================
  // 1. TERMINARTEN
  // =========================================

  const kinds = [

    'Klassenarbeit',

    'Test',

    'Klausur',

    'Referat',

    'Hausaufgabe',

    'Abgabetermin',

    'Lerneinheit',

    'Persönlicher Termin'

  ];


  // Prüfungsarten erkennen

  const exams = e =>

    kinds.slice(0, 4).includes(e.kind);


  // =========================================
  // 2. DATUM UND KALENDERSTATUS
  // =========================================

  const local = d =>

    new Date(d + 'T12:00');


  // Differenz zwischen Kalendertagen

  const diff = (a, b) =>

    (Date.parse(a) - Date.parse(b)) /

    86400000;


  // Termine des aktiven Profils

  const events = () =>

    profile().events || [];


  // Aktuelle Kalendereinstellungen

  let day = '';

  let mode = 'Monat';

  let editing = '';


  // Kalender bei Profilwechsel zurücksetzen

  function reset() {

    day = '';

    editing = '';

    mode = 'Monat';

  }


  // =========================================
  // 3. KALENDERDATEN VALIDIEREN
  // =========================================

  function valid(list) {

    return Array.isArray(list) &&

      list.every(e =>

        e &&

        kinds.includes(e.kind) &&

        [

          'id',

          'title',

          'subject',

          'date',

          'clock',

          'note',

          'task',

          'goal',

          'alarm'

        ].every(k =>

          typeof e[k] === 'string'

        ) &&

        e.id &&

        e.title &&

        /^\d{4}-\d\d-\d\d$/.test(e.date) &&

        local(e.date).toLocaleDateString('sv-SE')

          === e.date &&

        (

          !e.clock ||

          /^([01]\d|2[0-3]):[0-5]\d$/.test(e.clock)

        ) &&

        [

          '',

          '0',

          '15',

          '60',

          '1440'

        ].includes(e.alarm)

      ) &&

      new Set(

        list.map(e => e.id)

      ).size === list.length;

  }


  // =========================================
  // 4. BEVORSTEHENDE PRÜFUNGEN
  // =========================================

  function upcoming() {

    return events()

      .filter(e =>

        exams(e) &&

        e.date >= today()

      )

      .sort((a, b) =>

        (a.date + a.clock).localeCompare(

          b.date + b.clock

        )

      );

  }


  // =========================================
  // 5. PRÜFUNGS-COUNTDOWN
  // =========================================

  function countdown(e) {

    const n = diff(

      e.date,

      today()

    );

    return n === 0

      ? 'heute'

      : n === 1

        ? 'morgen'

        : 'in ' + n + ' Tagen';

  }


  // =========================================
  // 6. DASHBOARD-INTEGRATION
  // =========================================

  function home() {

    const e = upcoming()[0];

    return e && isVisible('planner')

      ? panel(`

          <h2>Nächste Prüfung</h2>

          <strong>

            ${escape(e.title)}

            ·

            ${countdown(e)}

          </strong>

          ${dateLabel(e.date)}

          ${e.clock}

          ${go('Zum Planer', 'planner')}

        `)

      : '';

  }


  // =========================================
  // 7. TERMINERINNERUNGEN
  // =========================================

  function reminders() {

    const now = Date.now();

    return events()

      .filter(e => {

        const t = Date.parse(

          e.date +

          'T' +

          (e.clock || '09:00')

        );

        return e.alarm &&

          now >= t - Number(e.alarm) * 60000 &&

          now < t + 3600000;

      })

      .map(e =>

        e.title +

        ' · ' +

        dateLabel(e.date) +

        ' ' +

        (e.clock || '09:00')

      )

      .join(' · ');

  }


  // Erinnerungen alle 30 Sekunden prüfen

  setInterval(() => {

    const box = document.getElementById(

      'cal-alert'

    );

    if (

      box &&

      box.textContent !== reminders()

    ) {

      box.textContent = reminders();

    }

  }, 30000);


  // =========================================
  // 8. KALENDERBUTTONS
  // =========================================

  function btn(label, cmd, key = '') {

    return button(

      label,

      `data-cal="${cmd}"

       data-key="${escape(key)}"`

    );

  }


  // =========================================
  // 9. TERMINFORMULAR
  // =========================================

  function form(e) {

    // Verknüpfungen auswählen

    const pick = (label, name, rows) => `

      <label>

        ${label}

        <select name="${name}">

          ${option(

            '',

            'Keine',

            e[name]

          )}

          ${rows.map(r =>

            option(

              r.id,

              r.title,

              e[name]

            )

          ).join('')}

        </select>

      </label>

    `;


    return `

      <form id="cal-form">

        <h3>

          ${e.id

            ? 'Termin bearbeiten'

            : 'Neuer Termin'

          }

        </h3>


        ${input(

          'Titel',

          'title',

          e.title,

          'required maxlength="150"'

        )}


        ${taskSelect(

          'Terminart',

          'kind',

          kinds,

          e.kind

        )}


        ${input(

          'Fach',

          'subject',

          e.subject,

          'maxlength="100"'

        )}


        ${input(

          'Datum',

          'date',

          e.date || day,

          'type="date" required min="1900-01-01" max="2099-12-31"'

        )}


        ${input(

          'Uhrzeit',

          'clock',

          e.clock,

          'type="time"'

        )}


        ${pick(

          'Aufgabe',

          'task',

          data().tasks

        )}


        ${pick(

          'Lernzettel',

          'note',

          isVisible('notes')

            ? data().notes

            : []

        )}


        ${pick(

          'Lernziel · Prüfung',

          'goal',

          events().filter(x =>

            exams(x) &&

            x.id !== e.id

          )

        )}


        ${pick(

          'Erinnerung im Planer · ohne Uhrzeit um 09:00',

          'alarm',

          [

            '0',

            '15',

            '60',

            '1440'

          ].map(id => ({

            id,

            title: id === '0'

              ? 'Zum Termin'

              : id + ' Minuten vorher'

          }))

        )}


        ${e.id

          ? ''

          : taskSelect(

              'Wiederholung',

              'cycle',

              taskCycles,

              'Einmalig'

            ) +

            input(

              'Anzahl inklusive erstem Termin',

              'count',

              1,

              'type="number" min="1" max="52" required'

            )

        }


        <div class="row">

          ${submit('Termin speichern')}

          ${btn('Abbrechen', 'cancel')}

        </div>

      </form>

    `;

  }


  // =========================================
  // 10. TERMINKARTE DARSTELLEN
  // =========================================

  function row(e) {

    // Zugehöriges Fach suchen

    const f = profile().school.find(x =>

      subjectKey(x.name) ===

      subjectKey(e.subject)

    );


    // Vorhandene Fachfarbe übernehmen

    const color = schoolColors.includes(f?.color)

      ? f.color

      : 'Violett';


    // Lernmaterialien suchen

    const note =

      isVisible('notes') &&

      getEntry('notes', e.note);


    const task = getEntry(

      'tasks',

      e.task

    );


    // Verknüpfte Prüfung suchen

    const goal = events().find(

      x => x.id === e.goal

    );


    // Zugeordnete Lerneinheiten suchen

    const units = events().filter(

      x => x.goal === e.id

    );


    return `

      <article

        class="item stack cal-row"

        data-color="${color.toLowerCase()}"

      >

        <small>

          ${dateLabel(e.date)}

          ${escape(e.clock)}

          ·

          ${escape(e.kind)}

          ·

          ${escape(e.subject)}

        </small>


        <strong>

          ${escape(e.title)}

          ${e.done ? '✓' : ''}

        </strong>


        ${exams(e) && e.date >= today()

          ? pill(countdown(e))

          : ''

        }


        ${goal

          ? btn(

              'Lernziel · ' + goal.title,

              'day',

              goal.date

            )

          : ''

        }


        ${units.map(x =>

          btn(

            dateLabel(x.date) +

            ' · ' +

            x.title,

            'day',

            x.date

          )

        ).join('')}


        ${task

          ? btn(

              'Aufgabe · ' + task.title,

              'task',

              task.id

            )

          : ''

        }


        ${note

          ? `

            <details>

              <summary>

                ${escape(note.title)}

              </summary>

              ${noteHTML(note)}

            </details>

          `

          : ''

        }


        <div class="row">

          ${e.isTask

            ? btn(

                'Aufgabe öffnen',

                'task',

                e.id

              )

            : btn(

                'Bearbeiten / verschieben',

                'edit',

                e.id

              ) +

              btn(

                'Löschen',

                'delete',

                e.id

              )

          }

        </div>

      </article>

    `;

  }


  // =========================================
  // 11. KALENDEROBERFLÄCHE
  // =========================================

  function view() {

    day ||= today();

    const d = local(day);

    const month = mode === 'Monat';


    // Erster darzustellender Tag

    const first = month

      ? day.slice(0, 8) + '01'

      : day;


    // Wochenbeginn Montag

    const start = taskDay(

      first,

      -((local(first).getDay() + 6) % 7)

    );


    const grid =

      month ||

      mode === 'Woche';


    // 42 Felder für die Monatsansicht

    const dates = Array.from(

      {

        length: month ? 42 : 7

      },

      (_, i) => taskDay(start, i)

    );


    // =====================================
    // AUFGABEN UND TERMINE KOMBINIEREN
    // =====================================

    const all = [

      ...events(),

      ...data().tasks

        .filter(t => t.date)

        .map(t => ({

          ...t,

          kind: 'Aufgabe',

          isTask: true,

          note: t.noteId

        }))

    ].sort((a, b) =>

      (a.date + a.clock).localeCompare(

        b.date + b.clock

      )

    );


    // =====================================
    // AKTUELLE ANSICHT FILTERN
    // =====================================

    const shown = all.filter(e =>

      mode === 'Terminliste'

        ? e.date >= day

        : mode === 'Woche'

          ? dates.includes(e.date)

          : e.date === day

    );


    // Überschrift erzeugen

    const title = month

      ? d.toLocaleDateString(

          'de-DE',

          {

            month: 'long',

            year: 'numeric'

          }

        )

      : mode === 'Woche'

        ? dateLabel(start) +

          ' – ' +

          dateLabel(dates[6])

        : dateLabel(day);


    return `

      <h2>

        Schulkalender · ${title}

      </h2>


      <div role="status" id="cal-alert">

        ${escape(reminders())}

      </div>


      <div class="row">

        ${[

          'Monat',

          'Woche',

          'Tag',

          'Terminliste'

        ].map(m =>

          btn(

            m === mode ? '✓ ' + m : m,

            'mode',

            m

          )

        ).join('')}

      </div>


      <div class="row">

        ${btn('Zurück', 'nav', '-1')}

        ${btn('Heute', 'day', today())}

        ${btn('Weiter', 'nav', '1')}

        ${btn('+ Termin', 'new')}

      </div>


      ${grid

        ? `

          <div class="cal-grid">

            ${'Mo Di Mi Do Fr Sa So'

              .split(' ')

              .map(s =>

                '<b>' + s + '</b>'

              )

              .join('')

            }


            ${dates.map(x => {

              const n = all.filter(

                e => e.date === x

              ).length;


              return `

                <button

                  type="button"

                  data-cal="day"

                  data-key="${x}"

                  aria-label="${dateLabel(x)}, ${n} Einträge"

                  aria-pressed="${day === x}"

                  class="${x === today()

                    ? 'cal-now'

                    : ''

                  }"

                >

                  ${Number(x.slice(-2))}

                  ${n

                    ? '<small>● ' + n + '</small>'

                    : ''

                  }

                </button>

              `;

            }).join('')}

          </div>

        `

        : ''

      }

      ${StudyPlan.view()}
      <div id="cal-editor"></div>


      <h3>

        ${mode === 'Terminliste'

          ? 'Ab ' + dateLabel(day)

          : mode === 'Woche'

            ? 'Wochenplan'

            : dateLabel(day)

        }

      </h3>


      ${shown.map(row).join('') ||

        empty('Keine Einträge in dieser Auswahl.')

      }

    `;

  }


  // =========================================
  // 12. KALENDER AKTUALISIEREN
  // =========================================

  function refresh() {

    editing = '';

    $('school-cal').innerHTML = view();

  }


  // =========================================
  // 13. KALENDERBUTTONS VERARBEITEN
  // =========================================

  document.addEventListener('click', ev => {

    const b = ev.target.closest(

      '#school-cal [data-cal]'

    );

    if (!b) return;


    const {

      cal,

      key

    } = b.dataset;


    // =====================================
    // VERKNÜPFTE AUFGABE ÖFFNEN
    // =====================================

    if (cal === 'task') {

      edit = {

        type: 'tasks',

        id: key

      };

      render();

      return $('entry-form')

        .elements.title.focus();

    }


    // =====================================
    // TERMIN ERSTELLEN ODER BEARBEITEN
    // =====================================

    if (cal === 'new' || cal === 'edit') {

      editing = key;

      $('cal-editor').innerHTML = form(

        events().find(e => e.id === key) || {}

      );

      return $('cal-form')

        .elements.title.focus();

    }


    // =====================================
    // TERMIN LÖSCHEN
    // =====================================

    if (

      cal === 'delete' &&

      (

        !confirm('Diesen Termin löschen?') ||

        !save((_, p) => {

          p.events = p.events.filter(

            e => e.id !== key

          );

          // Ungültige Prüfungsverknüpfungen entfernen

          for (const e of p.events) {

            if (e.goal === key) {

              e.goal = '';

            }

          }

        }, 'Termin gelöscht.')

      )

    ) {

      return;

    }


    // =====================================
    // ANSICHT WECHSELN
    // =====================================

    if (cal === 'mode') {

      mode = key;

    }


    // Datum auswählen

    if (cal === 'day') {

      day = key;

    }


    // =====================================
    // KALENDERNAVIGATION
    // =====================================

    if (cal === 'nav') {

      const d = local(day);

      if (mode === 'Monat') {

        d.setMonth(

          d.getMonth() + Number(key),

          1

        );

        day = d.toLocaleDateString('sv-SE');

      } else {

        day = taskDay(

          day,

          Number(key) *

          (mode === 'Woche' ? 7 : 1)

        );

      }

    }


    refresh();

  });


  // =========================================
  // 14. TERMINE SPEICHERN
  // =========================================

  document.addEventListener('submit', ev => {

    if (ev.target.id !== 'cal-form') {

      return;

    }

    ev.preventDefault();


    const v = Object.fromEntries(

      new FormData(ev.target)

    );


    const {

      cycle,

      count,

      ...e

    } = v;


    // Bestehende Lernzettelverknüpfung erhalten

    if (!isVisible('notes')) {

      e.note = events().find(

        x => x.id === editing

      )?.note || '';

    }


    // Eingaben bereinigen

    e.title = text(e.title, 150);

    e.subject =

      text(e.subject, 100) ||

      'Allgemein';


    if (!e.title) {

      return announce(

        'Bitte einen Titel eingeben.'

      );

    }


    // Wiederholungsintervall ermitteln

    const step =

      cycle === 'Täglich'

        ? 1

        : cycle === 'Wöchentlich'

          ? 7

          : 0;


    if (step && Number(count) < 2) {

      return announce(

        'Bitte mindestens zwei Termine wählen.'

      );

    }


    // =====================================
    // BESTEHENDEN SPEICHER VERWENDEN
    // =====================================

    if (save((_, p) => {

      const list = p.events ??= [];


      // Bestehenden Termin bearbeiten

      if (editing) {

        const old = list.find(

          x => x.id === editing

        );

        if (!old) throw Error();

        Object.assign(old, e);

      }


      // Neue Termine erzeugen

      else {

        for (

          let i = 0;

          i < (step ? Number(count) : 1);

          i++

        ) {

          list.push({

            ...e,

            id: id(),

            date: taskDay(

              e.date,

              i * step

            )

          });

        }

      }

    }, 'Termin gespeichert.')) {

      // Gespeicherten Termin anzeigen

      day = e.date;

      refresh();

    }

  });


  // =========================================
  // 15. ÖFFENTLICHE SCHNITTSTELLE
  // =========================================

  return {

    valid,

    reset,

    home,

    view

  };

})();
