// =============================================
// STUDYPRO – PROFESSIONELLE LERNZIELE
// Version 30.0.0
// =============================================

const StudyGoals = (() => {

  // =========================================
  // 1. VERFÜGBARE LERNZIELE
  // =========================================

  const fields = [

    [
      'daily',
      'Aktivitäten pro Tag',
      1,
      100,
      3
    ],

    [
      'week',
      'Aktivitäten pro Woche',
      1,
      100,
      15
    ],

    [
      'minutes',
      'Minuten heute',
      0,
      1440,
      0
    ],

    [
      'cards',
      'Karteikarten heute',
      0,
      1000,
      0
    ],

    [
      'tasks',
      'Aufgaben heute',
      0,
      1000,
      0
    ],

    [
      'quiz',
      'Quizze und Prüfungen heute',
      0,
      100,
      0
    ],

    [
      'month',
      'Aktivitäten im Monat',
      0,
      10000,
      0
    ]

  ];


  // =========================================
  // 2. PERSÖNLICHE EINSTELLUNGEN LADEN
  // =========================================

  function settings(g) {

    return Object.fromEntries(

      fields.map(([k, , min, max, fallback]) => {

        const n = k === 'week'

          ? g.badgeWeekTarget

          : g.learningGoals?.[k];


        return [

          k,

          Number.isInteger(n) &&

          n >= min &&

          n <= max

            ? n

            : fallback

        ];

      })

    );

  }


  // =========================================
  // 3. GESPEICHERTES TAGESZIEL ERMITTELN
  // =========================================

  function limit(day) {

    const n = day?.goalTarget;


    return Number.isInteger(n) &&

      n >= 1 &&

      n <= 100

        ? n

        : 3;

  }


  // =========================================
  // 4. AKTUELLES TAGESZIEL
  // =========================================

  function daily(g = profile().progress) {

    const day = g.days[today()];


    return day?.actions.length

      ? limit(day)

      : settings(g).daily;

  }


  // =========================================
  // 5. PERSÖNLICHEN FORTSCHRITT BERECHNEN
  // =========================================

  function report(p = profile()) {

    const g = p.progress;

    const now = today();

    const day = g.days[now];

    const actions = day?.actions || [];


    // Montag der aktuellen Woche bestimmen

    const monday = taskDay(

      now,

      -((new Date(

        now + 'T12:00'

      ).getDay() + 6) % 7)

    );


    // Aktivitäten innerhalb eines Zeitraums

    const sum = first =>

      Object.entries(g.days).reduce(

        (n, [d, x]) =>

          n + (

            d >= first && d <= now

              ? x.actions.length

              : 0

          ),

        0

      );


    // Aktivitäten nach Lernmethode zählen

    const count = prefix =>

      actions.filter(

        a => a.startsWith(prefix)

      ).length;


    // =====================================
    // GESPEICHERTE LERNZEIT
    // =====================================

    const times = [

      ...Object.values(

        day?.cardTime || {}

      ),

      ...p.data.results

        .filter(r => r.date === now)

        .map(r => r.seconds)

    ];


    const seconds = times.reduce(

      (n, t) =>

        n + (

          Number.isFinite(t) && t > 0

            ? t

            : 0

        ),

      0

    );


    // =====================================
    // ERGEBNIS ZURÜCKGEBEN
    // =====================================

    return {

      daily: actions.length,

      week: sum(monday),

      month: sum(

        now.slice(0, 7) + '-01'

      ),

      minutes: Math.floor(seconds / 60),

      cards: count('card:'),

      tasks: count('task:'),

      quiz: count('quiz:')

    };

  }


  // =========================================
  // 6. LERNZIELÜBERSICHT
  // =========================================

  function view() {

    const g = profile().progress;

    const config = settings(g);


    const targets = {

      ...config,

      daily: daily(g)

    };


    const values = report();


    // Nur aktivierte Lernziele anzeigen

    const active = fields.filter(

      ([k]) => targets[k]

    );


    // Bereits erreichte Ziele zählen

    const done = active.filter(

      ([k]) => values[k] >= targets[k]

    ).length;


    return panel(`

      <h2>

        Meine Lernziele

        ·

        ${done} von ${active.length} erreicht

      </h2>


      <!-- ============================ -->
      <!-- PERSÖNLICHE FORTSCHRITTE     -->
      <!-- ============================ -->

      <div class="columns">

        ${active.map(([k, label]) => `

          <div class="item stack">

            <strong>

              ${label}

              ·

              ${values[k]} / ${targets[k]}

            </strong>


            <progress

              aria-label="${label}"

              max="${targets[k]}"

              value="${Math.min(

                values[k],

                targets[k]

              )}"

              style="width:100%"

            ></progress>


            <small>

              ${values[k] >= targets[k]

                ? 'Erreicht'

                : 'Noch ' + (

                    targets[k] - values[k]

                  )

              }

            </small>

          </div>

        `).join('')}

      </div>


      <small>

        Woche ab Montag.

        Die Zeit umfasst Karten,
        Quizze und Prüfungen.

        Für XP-Boni und Abzeichen zählen
        nur belohnte Aktivitäten.

      </small>


      <!-- ============================ -->
      <!-- LERNZIELE BEARBEITEN         -->
      <!-- ============================ -->

      <details

        class="item"

        id="goal-options"

      >

        <summary>

          Lernziele bearbeiten

        </summary>


        <p>

          Nach der ersten Aktivität gilt
          ein neues Tagesziel ab morgen.

          Das Wochenziel gilt auch im Profil.

          0 deaktiviert Zusatzziele.

        </p>


        <form

          class="stack"

          id="learning-goals"

        >

          <div class="columns">

            ${fields.map(([

              k,

              label,

              min,

              max

            ]) =>

              input(

                label,

                k,

                config[k],

                `type="number"

                 min="${min}"

                 max="${max}"

                 step="1"

                 required`

              )

            ).join('')}

          </div>


          ${submit(

            'Lernziele speichern'

          )}

        </form>

      </details>


      <!-- ============================ -->
      <!-- PERSÖNLICHER ZIELVERLAUF     -->
      <!-- ============================ -->

      <details class="item">

        <summary>

          Tagesziele der letzten sieben Tage

        </summary>


        ${Array.from(

          { length: 7 },

          (_, i) => {

            const d = taskDay(today(), -i);

            const day = g.days[d];

            const n = day?.actions.length || 0;


            return `

              <p>

                ${dateLabel(d)}

                ·

                ${n

                  ? n +

                    ' / ' +

                    limit(day) +

                    (

                      n >= limit(day)

                        ? ' ✓'

                        : ''

                    )

                  : 'Keine Aktivität'

                }

              </p>

            `;

          }

        ).join('')}

      </details>

    `);

  }


  // =========================================
  // 7. PERSÖNLICHE LERNZIELE SPEICHERN
  // =========================================

  document.addEventListener('submit', e => {

    if (e.target.id !== 'learning-goals') {

      return;

    }


    e.preventDefault();


    const data = new FormData(e.target);

    const next = {};


    // Eingaben vor dem Speichern überprüfen

    for (const [k, , min, max] of fields) {

      const n = Number(data.get(k));


      if (

        !Number.isInteger(n) ||

        n < min ||

        n > max

      ) {

        return announce(

          'Bitte überprüfe deine Lernziele.'

        );

      }


      next[k] = n;

    }


    // Bestehendes Wochenziel weiterverwenden

    const {

      week,

      ...goals

    } = next;


    let message = '';


    if (save((_, p) => {

      p.progress.learningGoals = goals;

      p.progress.badgeWeekTarget = week;


      // Erreichte Abzeichen überprüfen

      message = StudyBadges.check(p);

    }, '')) {

      render();


      announce(

        'Lernziele gespeichert.' + message

      );

    }

  });


  // =========================================
  // 8. ÖFFENTLICHE SCHNITTSTELLE
  // =========================================

  return {

    settings,

    daily,

    limit,

    report,

    view

  };

})();
