// =========================================
// STUDYPRO – SCHRITT 24
// AUTOMATISCHER LERNPLANER
// VERSION 24.0.0
// =========================================

const StudyPlan = (() => {


  // =========================================
  // 1. LERNPHASEN
  // =========================================

  const phases = [

    'Grundlagen verstehen',

    'Lernzettel bearbeiten',

    'Karteikarten lernen',

    'Wiederholen',

    'Übungsaufgaben',

    'Quiz',

    'Fehlertraining',

    'Prüfungssimulation',

    'Abschlusswiederholung'

  ];


  // Wochentage

  const names = [

    'So',

    'Mo',

    'Di',

    'Mi',

    'Do',

    'Fr',

    'Sa'

  ];


  // =========================================
  // 2. PRÜFUNGEN ERKENNEN
  // =========================================

  const exam = e => [

    'Klassenarbeit',

    'Klausur',

    'Test',

    'Referat'

  ].includes(e.kind);


  // Zukünftige Prüfungen laden

  const exams = () =>

    (profile().events || [])

      .filter(e =>

        exam(e) &&

        e.date > today()

      )

      .sort((a, b) =>

        a.date.localeCompare(b.date)

      );


  // =========================================
  // 3. BESTEHENDE LERNPLÄNE LADEN
  // =========================================

  const owned = e =>

    Array.isArray(e.study?.ids)

      ? e.study.ids.slice(0, 9)

      : [];


  // Zugeordnete Aufgaben laden

  const tasks = e =>

    owned(e).map(k =>

      getEntry('tasks', k)

    );


  // Überfällige Lerneinheiten erkennen

  const late = t =>

    t &&

    !t.done &&

    t.date &&

    t.date < today();


  // =========================================
  // 4. HAUPTOBERFLÄCHE
  // =========================================

  function view() {

    const list = exams();


    // Rückstände aller zukünftigen Prüfungen

    const missed = list

      .flatMap(tasks)

      .filter(late)

      .length;


    return `

      <details id="study-plan">

        <summary>

          Automatischer Lernplaner

          ${missed

            ? ' · ' + missed + ' überfällig'

            : ''

          }

        </summary>


        ${list.length

          ? `

            <label>

              Prüfung auswählen

              <select id="lp-exam">

                ${list.map(e =>

                  option(

                    e.id,

                    dateLabel(e.date) +

                    ' · ' +

                    e.subject +

                    ' · ' +

                    e.title

                  )

                ).join('')}

              </select>

            </label>


            <div id="lp-box">

              ${fields(list[0])}

            </div>

          `

          : 'Lege zuerst eine Prüfung für einen zukünftigen Tag an.'

        }

      </details>

    `;

  }


  // =========================================
  // 5. PERSÖNLICHE EINSTELLUNGEN
  // =========================================

  function fields(e) {

    const s = e.study || {};


    // Standardmäßig Montag bis Freitag

    const days = Array.isArray(s.days)

      ? s.days

      : ['1', '2', '3', '4', '5'];


    const rows = tasks(e).filter(Boolean);


    return `

      <form id="lp-form">


        <p>

          ${rows.filter(t => t.done).length}

          von

          ${rows.length}

          erledigt

          ·

          ${rows.filter(late).length}

          überfällig

        </p>


        ${input(

          'Thema',

          'topic',

          s.topic || e.title,

          'required maxlength="100"'

        )}


        ${input(

          'Lernziel',

          'aim',

          s.aim || 'Sicher anwenden',

          'required maxlength="180"'

        )}


        ${input(

          'Lernzeit pro Tag inklusive Pausen (Minuten)',

          'budget',

          s.budget || 45,

          'type="number" min="15" max="180" required'

        )}


        <fieldset>

          <legend>

            Verfügbare Lerntage

          </legend>


          <div class="row">

            ${[1, 2, 3, 4, 5, 6, 0].map(i => `

              <label class="check">

                <input

                  type="checkbox"

                  name="days"

                  value="${i}"

                  ${days.includes(String(i))

                    ? 'checked'

                    : ''

                  }

                >

                ${names[i]}

              </label>

            `).join('')}

          </div>

        </fieldset>


        ${taskSelect(

          'Wissensstand',

          'level',

          [

            'Anfänger',

            'Mittel',

            'Sicher'

          ],

          s.level || 'Mittel'

        )}


        ${taskSelect(

          'Schwierigkeit',

          'difficulty',

          [

            'Leicht',

            'Mittel',

            'Schwer'

          ],

          s.difficulty || 'Mittel'

        )}


        ${taskSelect(

          'Priorität',

          'rank',

          taskRanks,

          s.rank || 'Hoch'

        )}


        <label>

          Lernzettel

          <select name="note">

            ${option('', 'Keiner')}

            ${isVisible('notes')

              ? data().notes.map(n =>

                  option(

                    n.id,

                    n.title,

                    s.note ?? e.note

                  )

                ).join('')

              : ''

            }

          </select>

        </label>


        <label class="check">

          <input

            type="checkbox"

            name="redistribute"

          >

          Auch künftige freie Lerneinheiten
          neu verteilen

        </label>


        <small>

          Feste Uhrzeiten und Erinnerungen
          bleiben geschützt.

          Änderungen an Thema, Lernziel und
          Material gelten für neue Einheiten.

        </small>


        ${submit('Vorschau berechnen')}

      </form>


      <div

        class="stack"

        id="lp-preview"

        aria-live="polite"

      ></div>

    `;

  }


  // =========================================
  // 6. INTELLIGENTE LERNPLANBERECHNUNG
  // =========================================

  function calculate(e, s) {

    const old = tasks(e);


    // =====================================
    // PERSÖNLICHE WISSENSLÜCKEN ERMITTELN
    // =====================================

    const gaps = errorGroups()

      .flatMap(([, rows]) => rows)

      .filter(r =>

        subjectKey(r.q.subject) ===

        subjectKey(e.subject)

      );


    // =====================================
    // SCHWIERIGKEIT UND WISSENSSTAND
    // =====================================

    const need =

      (s.difficulty === 'Schwer' ? 10 : 0) +

      (s.level === 'Anfänger' ? 5 : 0);


    const priority = taskRanks.indexOf(

      s.rank

    );


    const jobs = [];

    const warnings = [];


    // =====================================
    // 7. OFFENE LERNPHASEN ERMITTELN
    // =====================================

    phases.forEach((name, i) => {

      const t = old[i];


      // Gelöschte Aufgaben nicht
      // unbeabsichtigt erneut erzeugen.

      if (owned(e)[i] && !t) {

        return;

      }


      // Erledigte Aufgaben erhalten.

      if (t?.done) {

        return;

      }


      // Manuell festgelegte Termine schützen.

      if (

        t &&

        (

          t.clock ||

          t.alarm ||

          t.cycle !== 'Einmalig'

        )

      ) {

        if (

          late(t) ||

          t.date >= e.date

        ) {

          warnings.push(

            t.title +

            ' · festen Termin prüfen'

          );

        }

        return;

      }


      // Bereits geplante Einheiten behalten,
      // sofern keine Neuverteilung gewünscht ist.

      if (

        t &&

        !s.redistribute &&

        !late(t) &&

        t.date &&

        t.date < e.date

      ) {

        return;

      }


      // ===================================
      // WICHTIGKEIT DER LERNPHASEN
      // ===================================

      const weight = [

        // Grundlagen

        s.level === 'Anfänger' ? 10 : 4,

        // Lernzettel

        3,

        // Karteikarten

        5,

        // Wiederholen

        6,

        // Übungsaufgaben

        8,

        // Quiz

        7,

        // Fehlertraining

        gaps.length ? 12 : 2,

        // Prüfungssimulation

        s.difficulty === 'Schwer' ? 11 : 9,

        // Abschlusswiederholung

        8

      ][i];


      jobs.push({

        i,

        name,

        t,

        // Bereits existierende offene
        // Lerneinheiten bevorzugen.

        weight: weight + (t ? 20 : 0)

      });

    });


    // =========================================
    // 8. FREIE LERNZEIT BERECHNEN
    // =========================================

    const free = [];

    const extra = [];


    let streak = 0;

    let last = '';


    // Aufgaben, die neu verteilt werden,
    // nicht doppelt als belegte Zeit zählen.

    const moving = new Set(

      jobs.map(j => j.t?.id)

    );


    // Maximal sechs Wochen vor der Prüfung

    const start = Math.max(

      0,

      (

        Date.parse(e.date) -

        Date.parse(today())

      ) / 86400000 - 42

    );


    for (

      let d = taskDay(today(), start);

      d < e.date;

      d = taskDay(d, 1)

    ) {


      // ===================================
      // VERFÜGBARE WOCHENTAGE
      // ===================================

      const weekday = new Date(

        d + 'T12:00'

      ).getDay();


      if (!s.days.includes(String(weekday))) {

        continue;

      }


      // ===================================
      // ANDERE KALENDERTERMINE
      // ===================================

      const booked = profile().events.filter(

        x => x.date === d

      );


      // Prüfungstage freihalten

      if (booked.some(exam)) {

        continue;

      }


      // ===================================
      // BEREITS VORHANDENE AUFGABEN
      // ===================================

      const busy = data().tasks.filter(t =>

        t.date === d &&

        !moving.has(t.id)

      );


      // Aufgaben ohne Dauer werden mit
      // 25 Minuten berücksichtigt.

      const used = busy.reduce(

        (n, t) =>

          n +

          (t.minutes || 25) +

          5,

        0

      ) +

      booked.length * 30;


      let left = Number(s.budget) - used;


      // ===================================
      // HEUTIGEN TAG BERÜCKSICHTIGEN
      // ===================================

      if (d === today()) {

        const now = new Date();

        left = Math.min(

          left,

          21 * 60 -

          now.getHours() * 60 -

          now.getMinutes()

        );

      }


      // Mindestens zehn Minuten Lernzeit
      // und fünf Minuten Pause erforderlich.

      if (left < 15) {

        continue;

      }


      // ===================================
      // ERHOLUNGSTAGE
      // ===================================

      streak =

        last && taskDay(last, 1) === d

          ? streak + 1

          : 1;


      // Nach fünf aufeinanderfolgenden
      // verfügbaren Lerntagen pausieren.

      if (streak > 5) {

        continue;

      }


      last = d;


      // ===================================
      // LERNBLÖCKE ERZEUGEN
      // ===================================

      for (

        let k = 0;

        k < 2 && left >= 15;

        k++

      ) {

        const minutes = Math.min(

          20 + need + priority * 2,

          left - 5

        );


        // Zuerst einen Lernblock pro Tag.

        (k ? extra : free).push({

          date: d,

          minutes

        });


        // Fünf Minuten Erholung reservieren.

        left -= minutes + 5;

      }

    }


    // =========================================
    // 9. ZUSÄTZLICHE LERNBLÖCKE
    // =========================================

    free.push(

      ...extra.slice(

        0,

        Math.max(

          0,

          jobs.length - free.length

        )

      )

    );


    free.sort((a, b) =>

      a.date.localeCompare(b.date)

    );


    // =========================================
    // 10. WICHTIGE LERNINHALTE PRIORISIEREN
    // =========================================

    const order = jobs.sort((a, b) =>

      b.weight - a.weight

    );


    // Verhindern, dass bei einer Neuverteilung
    // bestehende Einheiten verloren gehen.

    if (

      s.redistribute &&

      order.filter(j => j.t).length > free.length

    ) {

      return {

        changes: [],

        warnings: [

          'Zu wenig Platz. Versuche es ohne Neuverteilung.'

        ],

        gaps: gaps.length

      };

    }


    // Wichtigste verfügbare Phasen auswählen.

    const chosen = order

      .slice(0, free.length)

      .sort((a, b) => a.i - b.i);


    const changes = [];


    // =========================================
    // 11. LERNPHASEN ZEITLICH VERTEILEN
    // =========================================

    chosen.forEach((j, n) => {

      const index = chosen.length === 1

        ? 0

        : Math.round(

            n *

            (free.length - 1) /

            (chosen.length - 1)

          );


      const slot = free[index];


      const title = j.t?.title ||

        j.name +

        ' · ' +

        s.topic;


      // Bei Fehlertraining eine tatsächliche
      // Wissenslücke aus dem Quiz übernehmen.

      const hint =

        j.i === 6 && gaps.length

          ? ' · ' + gaps[0].q.question

          : '';


      changes.push({

        i: j.i,

        old: j.t,

        slot,

        title,

        hint

      });

    });


    // =========================================
    // 12. ZEITMANGEL ERKENNEN
    // =========================================

    for (const j of order.slice(chosen.length)) {

      warnings.push(

        j.name +

        ' · kein freier Platz'

      );

    }


    return {

      changes,

      warnings,

      gaps: gaps.length

    };

  }


  // =========================================
  // 13. AUSGEWÄHLTE PRÜFUNG ERMITTELN
  // =========================================

  const selected = () =>

    exams().find(e =>

      e.id === $('lp-exam').value

    );


  // =========================================
  // 14. PRÜFUNG WECHSELN
  // =========================================

  document.addEventListener('change', ev => {

    if (ev.target.id === 'lp-exam') {

      const e = selected();

      if (e) {

        $('lp-box').innerHTML = fields(e);

      } else {

        render();

      }

    }

  });


  // =========================================
  // 15. VERALTETE VORSCHAU ENTFERNEN
  // =========================================

  document.addEventListener('input', ev => {

    if (ev.target.form?.id === 'lp-form') {

      $('lp-preview').replaceChildren();

    }

  });


  // =========================================
  // 16. LERNPLANVORSCHAU ERSTELLEN
  // =========================================

  document.addEventListener('submit', ev => {

    if (ev.target.id !== 'lp-form') {

      return;

    }


    ev.preventDefault();


    const e = selected();


    const fd = new FormData(

      ev.target

    );


    const s = Object.fromEntries(fd);


    s.days = fd.getAll('days');


    const box = $('lp-preview');


    // =====================================
    // EINGABEN ÜBERPRÜFEN
    // =====================================

    if (

      !e ||

      !s.days.length ||

      !s.topic.trim() ||

      !s.aim.trim()

    ) {

      box.textContent =

        'Prüfung, Thema, Ziel und mindestens einen Lerntag wählen.';

      return;

    }


    // =====================================
    // LERNPLAN BERECHNEN
    // =====================================

    const {

      changes,

      warnings,

      gaps

    } = calculate(e, s);


    // Aktuellen Stand für Sicherheitsprüfung merken

    const before = profile();

    const date = today();


    // =====================================
    // VORSCHAU ANZEIGEN
    // =====================================

    box.innerHTML = `

      <h3>

        Vorschau · ${gaps} offene Fehler im Fach

      </h3>


      <small>

        Letzte sechs Wochen vor der Prüfung.

        Nach jedem Block fünf Minuten Pause.

      </small>


      ${changes.map(c => `

        <p>

          ${escape(c.title + c.hint)}

          ·

          ${c.old

            ? dateLabel(c.old.date) + ' → '

            : 'Neu · '

          }

          ${dateLabel(c.slot.date)}

          ·

          ${c.slot.minutes} min

        </p>

      `).join('')}


      ${warnings.length

        ? '<strong>Bitte prüfen</strong>' +

          warnings.map(w =>

            '<p>' + escape(w) + '</p>'

          ).join('')

        : ''

      }


      ${changes.length

        ? button(

            'Plan übernehmen',

            'id="lp-apply"'

          )

        : 'Keine Änderungen möglich oder erforderlich.'

      }

    `;


    if (!changes.length) {

      return;

    }


    // =========================================
    // 17. LERNPLAN ÜBERNEHMEN
    // =========================================

    $('lp-apply').onclick = () => {


      // Veraltete Vorschau verhindern

      if (

        before !== profile() ||

        date !== today() ||

        selected() !== e

      ) {

        box.textContent =

          'Daten geändert. Bitte neu berechnen.';

        return;

      }


      // =====================================
      // GESAMTEN PLAN SICHER SPEICHERN
      // =====================================

      if (save((_, p) => {

        const target = p.events.find(

          x => x.id === e.id

        );


        const ids = owned(target);


        for (const c of changes) {


          // =================================
          // BESTEHENDE AUFGABE VERSCHIEBEN
          // =================================

          if (c.old) {

            const t = p.data.tasks.find(

              x => x.id === c.old.id

            );


            if (!t || t.done) {

              throw Error();

            }


            Object.assign(

              t,

              c.slot

            );

          }


          // =================================
          // NEUE LERNEINHEIT ERSTELLEN
          // =================================

          else {

            const t = cleanEntry(

              'tasks',

              {

                id: id(),

                title: c.title,

                subject: e.subject,

                topic: s.topic,

                rank: s.rank,

                detail: s.aim + c.hint,

                ...c.slot

              }

            );


            if (!t) {

              throw Error();

            }


            // Lernzettel verknüpfen

            if (s.note) {

              t.noteId = s.note;

            }


            // Zuordnung zur Lernphase speichern

            ids[c.i] = t.id;


            // Aufgabe hinzufügen

            p.data.tasks.push(t);

          }

        }


        // =====================================
        // LERNPLANEINSTELLUNGEN SPEICHERN
        // =====================================

        delete s.redistribute;


        target.study = {

          ...s,

          ids

        };


      }, 'Lernplan gespeichert.')) {

        render();

      }

    };

  });


  // =========================================
  // 18. ÖFFENTLICHE SCHNITTSTELLE
  // =========================================

  return {

    view

  };

})();
