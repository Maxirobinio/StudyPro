// =============================================
// STUDYPRO – PROFESSIONELLE LERNSERIEN
// Version 29.0.0
// =============================================

const StudyStreaks = (() => {

  // =========================================
  // 1. LERNSERIEN BERECHNEN
  // =========================================

  function calc(days, now = today()) {

    const dates = Object.keys(days).filter(d =>

      /^\d{4}-\d{2}-\d{2}$/.test(d) &&

      d <= now &&

      days[d]?.actions?.length &&

      taskDay(d, 0) === d

    ).sort();


    let last;

    let run = 0;

    let prior = 0;


    // Zusammenhängende Lerntage ermitteln

    for (const d of dates) {

      if (!last || taskDay(last, 1) !== d) {

        prior = Math.max(prior, run);

        run = 0;

      }

      run++;

      last = d;

    }


    return {

      now,

      active: new Set(dates),

      current:

        last === now ||

        last === taskDay(now, -1)

          ? run

          : 0,

      longest: Math.max(prior, run),

      record:

        last === now &&

        run > prior &&

        run > 1

    };

  }


  // =========================================
  // 2. WOCHENTAGE UND ZEITRÄUME
  // =========================================

  const weekday = d =>

    (new Date(d + 'T12:00').getDay() + 6) % 7;


  const duration = n =>

    n + (n === 1 ? ' Tag' : ' Tage');


  // =========================================
  // 3. AKTIVITÄTSKALENDER
  // =========================================

  function grid(s, first, count) {

    const labels = [

      'Mo',

      'Di',

      'Mi',

      'Do',

      'Fr',

      'Sa',

      'So'

    ];


    let html = labels.map(x =>

      `<strong>${x}</strong>`

    ).join('');


    // Leere Felder vor dem ersten Monatstag

    html += '<span></span>'.repeat(

      weekday(first)

    );


    for (let i = 0; i < count; i++) {

      const d = taskDay(first, i);

      const learned = s.active.has(d);


      const status = learned

        ? 'gelernt'

        : d > s.now

          ? 'zukünftig'

          : 'ohne Eintrag';


      html += `

        <span

          role="img"

          aria-label="${dateLabel(d)}, ${status}"

          ${d === s.now

            ? 'aria-current="date"'

            : ''

          }

        >

          ${Number(d.slice(-2))}${learned ? '✓' : ''}

        </span>

      `;

    }


    return `

      <div class="cal-grid">

        ${html}

      </div>

    `;

  }


  // =========================================
  // 4. MONATSÜBERSICHT
  // =========================================

  function month(s, first) {

    const date = new Date(first + 'T12:00');


    const title = date.toLocaleDateString(

      'de-DE',

      {

        month: 'long',

        year: 'numeric'

      }

    );


    // Anzahl der Tage im ausgewählten Monat

    date.setMonth(

      date.getMonth() + 1,

      0

    );


    const count = date.getDate();


    // Vorherigen Monat bestimmen

    const back =

      taskDay(first, -1).slice(0, 7) + '-01';


    // Nächsten Monat bestimmen

    const next = taskDay(first, count);


    return `

      <div class="row">

        ${button(

          'Zurück',

          `data-series="${back}"

           aria-label="Vormonat"`

        )}

        <strong>

          ${title}

        </strong>

        ${button(

          'Weiter',

          `data-series="${next}"

           aria-label="Folgemonat"

           ${next > s.now ? 'disabled' : ''}`

        )}

      </div>

      ${grid(s, first, count)}

    `;

  }


  // =========================================
  // 5. PERSÖNLICHE LERNSERIENÜBERSICHT
  // =========================================

  function view(s) {

    const monday = taskDay(

      s.now,

      -weekday(s.now)

    );


    // Aktivität der vergangenen 30 Tage

    const since = taskDay(s.now, -29);


    const recent = [...s.active].filter(

      d => d >= since

    ).length;


    // Positive Rückmeldung ohne Lerndruck

    const message =

      s.record && !profile().progress.pauseXP

        ? 'Neue persönliche Bestleistung!'

        : 'Jeder Lerntag zählt. Pausen gehören dazu.';


    return `

      <details

        class="panel"

        id="study-series"

      >

        <summary>

          Lernserie · ${duration(s.current)}

        </summary>


        <div class="stack">

          <p>

            ${message}

          </p>


          <div class="row">

            ${pill(

              'Längste Serie · ' +

              duration(s.longest)

            )}

            ${pill(

              'Aktive Lerntage · ' +

              s.active.size

            )}

          </div>


          <p>

            Letzte 30 Tage ·

            ${recent} von 30 aktiv

            (${Math.round(recent * 100 / 30)} %)

          </p>


          <strong>

            Diese Woche · ✓ gelernt

          </strong>


          ${grid(s, monday, 7)}


          <div

            id="series-month"

            aria-live="polite"

          >

            ${month(

              s,

              s.now.slice(0, 7) + '-01'

            )}

          </div>


        </div>

      </details>

    `;

  }


  // =========================================
  // 6. MONATSNAVIGATION
  // =========================================

  document.addEventListener('click', e => {

    const btn = e.target.closest(

      '#series-month [data-series]'

    );


    if (!btn || btn.disabled) {

      return;

    }


    const first = btn.dataset.series;


    const s = calc(

      profile().progress.days

    );


    // Ungültige Datumsangaben verhindern

    if (

      !/^\d{4}-\d{2}-01$/.test(first) ||

      first > s.now ||

      taskDay(first, 0) !== first

    ) {

      return;

    }


    const box = $('series-month');


    box.innerHTML = month(s, first);


    box.querySelector('button').focus();

  });


  // =========================================
  // 7. ÖFFENTLICHE SCHNITTSTELLE
  // =========================================

  return {

    calc,

    view

  };

})();
