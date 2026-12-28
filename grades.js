// =========================================
// STUDYPRO – SCHRITT 25
// PROFESSIONELLE NOTENVERWALTUNG
// VERSION 25.0.0
// =========================================

const GradeBook = (() => {


  // =========================================
  // 1. NOTENSYSTEME
  // =========================================

  const scales = [

    '1–6',

    '1–5',

    '0–15 Punkte',

    '0–100 %',

    '1–6 (6 beste)'

  ];


  // =========================================
  // 2. LEISTUNGSARTEN
  // =========================================

  const types = [

    'Schriftlich',

    'Mündlich',

    'Test',

    'Referat',

    'Projekt',

    'Sonstige Leistung'

  ];


  // =========================================
  // 3. SCHULHALBJAHRE
  // =========================================

  const terms = [

    '1. Halbjahr',

    '2. Halbjahr',

    'Ohne Zuordnung'

  ];


  // =========================================
  // 4. GRENZEN DER NOTENSYSTEME
  // =========================================

  const limits = [

    [1, 6],

    [1, 5],

    [0, 15],

    [0, 100],

    [1, 6]

  ];


  // =========================================
  // 5. ZAHLEN VERARBEITEN
  // =========================================

  const num = v =>

    typeof v === 'number'

      ? v

      : /^\d+(?:[.,]\d+)?$/.test(text(v))

        ? Number(

            text(v).replace(',', '.')

          )

        : NaN;


  // =========================================
  // 6. GEWICHTUNGEN ADDIEREN
  // =========================================

  const sum = rows =>

    rows.reduce(

      (a, r) => a + r.gWeight,

      0

    );


  // =========================================
  // 7. GEWICHTETEN DURCHSCHNITT BERECHNEN
  // =========================================

  const mean = rows =>

    rows.reduce(

      (a, r) =>

        a + r.value * r.gWeight,

      0

    ) / sum(rows);


  // Doppelte Werte entfernen

  const unique = list => [

    ...new Set(list)

  ];


  // =========================================
  // 8. NOTEN VALIDIEREN
  // =========================================

  function clean(v, key, subject, date) {

    // Bestehende alte Noten übernehmen

    const gScale =

      v.gScale ?? scales[0];


    const gType =

      v.gType ?? types[5];


    const gTerm =

      v.gTerm ?? terms[2];


    const gYear = text(

      v.gYear,

      4

    );


    const value = num(v.value);


    // Alte Noten erhalten Gewicht 1

    const gWeight = num(

      v.gWeight ?? 1

    );


    const i = scales.indexOf(gScale);


    // =====================================
    // DATEN ÜBERPRÜFEN
    // =====================================

    if (

      !text(v.subject) ||

      i < 0 ||

      !types.includes(gType) ||

      !terms.includes(gTerm) ||

      !(

        value >= limits[i][0] &&

        value <= limits[i][1]

      ) ||

      (

        i === 2 &&

        !Number.isInteger(value)

      ) ||

      !(

        gWeight >= 0.01 &&

        gWeight <= 100

      ) ||

      (

        gYear &&

        !/^\d{4}$/.test(gYear)

      ) ||

      (

        date &&

        new Date(

          date + 'T12:00'

        ).toLocaleDateString('sv-SE') !== date

      )

    ) {

      return null;

    }


    // =====================================
    // GEPRÜFTE NOTE ZURÜCKGEBEN
    // =====================================

    return {

      id: key,

      subject,

      date,

      value,

      gScale,

      gWeight,

      gType,

      gTerm,

      gYear,

      work: text(

        v.work,

        150

      ) || 'Leistung',

      gComment: text(

        v.gComment,

        500

      )

    };

  }


  // =========================================
  // 9. DASHBOARD UND FACHORDNER
  // =========================================

  function summary(rows) {

    return unique(

      rows.map(r => r.gScale)

    ).map(k =>

      k +

      ' · ' +

      number(

        mean(

          rows.filter(r =>

            r.gScale === k

          )

        )

      )

    ).join(' / ')

    || '–';

  }


  // =========================================
  // 10. NOTENVERWALTUNG – HAUPTOBERFLÄCHE
  // =========================================

  function screen() {

    const g = editable('grades');

    const all = data().grades;


    // Vorhandene Schuljahre ermitteln

    const years = unique(

      all.map(r =>

        r.gYear || 'Ohne Jahr'

      )

    ).sort().reverse();


    return `

      <div class="columns">


        ${entryForm(

          'grades',

          'Note eintragen',


          input(

            'Fach',

            'subject',

            g.subject,

            'required maxlength="100"'

          ) +


          taskSelect(

            'Notensystem',

            'gScale',

            scales,

            g.gScale

          ) +


          input(

            'Note oder Punkte',

            'value',

            g.value,

            'required inputmode="decimal"'

          ) +


          input(

            'Datum',

            'date',

            g.id ? g.date : today(),

            'type="date"'

          ) +


          taskSelect(

            'Leistungsart',

            'gType',

            types,

            g.gType

          ) +


          input(

            'Gewicht · 2 zählt doppelt',

            'gWeight',

            g.gWeight ?? 1,

            'type="number" min="0.01" max="100" step="0.01" required'

          ) +


          input(

            'Thema / Leistung',

            'work',

            g.work,

            'maxlength="150"'

          ) +


          input(

            'Schuljahr · Startjahr',

            'gYear',

            g.gYear,

            'placeholder="2026" maxlength="4" pattern="[0-9]{4}"'

          ) +


          taskSelect(

            'Zeitraum',

            'gTerm',

            terms,

            g.gTerm || terms[2]

          ) +


          area(

            'Kommentar',

            'gComment',

            g.gComment,

            'maxlength="500"'

          ),


          'Note speichern'

        )}


        ${panel(`

          <h2>Deine Auswertung</h2>


          <form id="gb-filter">


            ${taskSelect(

              'Notensystem',

              'scale',

              scales,

              all[0]?.gScale

            )}


            ${taskSelect(

              'Schuljahr',

              'year',

              ['', ...years]

            )}


            ${taskSelect(

              'Halbjahr',

              'term',

              ['', ...terms]

            )}


            ${taskSelect(

              'Fach',

              'subject',

              ['', ...subjects(all)]

            )}


          </form>


          <div

            class="stack"

            id="gb-report"

          >

            ${report({

              scale: all[0]?.gScale

            })}

          </div>

        `)}


      </div>

    `;

  }


  // =========================================
  // 11. NOTEN FILTERN
  // =========================================

  function rows(f) {

    return data().grades.filter(r =>

      r.gScale === f.scale &&

      (

        !f.year ||

        (r.gYear || 'Ohne Jahr') === f.year

      ) &&

      (

        !f.term ||

        r.gTerm === f.term

      ) &&

      (

        !f.subject ||

        r.subject === f.subject

      )

    );

  }


  // =========================================
  // 12. LEISTUNGSDASHBOARD
  // =========================================

  function report(f) {

    const a = rows(f);


    if (!a.length) {

      return empty(

        'Keine Noten für diese Auswahl.'

      );

    }


    const [lo, hi] = limits[

      scales.indexOf(f.scale)

    ];


    // =====================================
    // BALKENDIAGRAMME
    // =====================================

    const bar = (label, v) => `

      <div>

        ${escape(label)}

        ·

        <b>${number(v)}</b>


        <meter

          style="width:100%"

          aria-label="${escape(label)}"

          min="0"

          max="${hi}"

          value="${v}"

        ></meter>

      </div>

    `;


    // =====================================
    // GRUPPIERTE DURCHSCHNITTE
    // =====================================

    const group = k =>

      unique(

        a.map(r => r[k])

      ).map(x =>

        bar(

          x,

          mean(

            a.filter(r => r[k] === x)

          )

        )

      ).join('');


    // =====================================
    // CHRONOLOGISCHER NOTENVERLAUF
    // =====================================

    const dated = a

      .filter(r => r.date)

      .reverse()

      .sort((x, y) =>

        x.date.localeCompare(y.date)

      );


    let total = 0;

    let weight = 0;


    const history = dated.map(r => {

      total += r.gWeight * r.value;

      weight += r.gWeight;


      return bar(

        dateLabel(r.date) +

        ' · ' +

        r.subject,

        r.value

      ) +

      bar(

        'Schnitt bis dahin',

        total / weight

      );

    }).join('');


    // =====================================
    // AUSWERTUNG DARSTELLEN
    // =====================================

    return `


      <h3>

        Gewichteter Schnitt

        ·

        ${number(mean(a))}

      </h3>


      <small>

        ${a.length} Leistungen

        ·

        Summe der Gewichte

        ${number(sum(a))}.

        Jede Leistung zählt mit ihrem Faktor.

        Balken zeigen den Zahlenwert.

      </small>


      <details open>

        <summary>

          Fachvergleich

        </summary>

        ${group('subject')}

      </details>


      <details>

        <summary>

          Halbjahre

        </summary>

        ${group('gTerm')}

      </details>


      <details>

        <summary>

          Schriftlich, mündlich und weitere Arten

        </summary>

        ${group('gType')}

      </details>


      <details>

        <summary>

          Notenverlauf und laufender Schnitt

        </summary>

        Nur datierte Leistungen der Auswahl.

        ${history}

      </details>


      <h3>Notensimulator</h3>


      <small>

        Simulation für die Auswahl.

        Keine verbindliche Zeugnisnote.

        Für eine Fachprognose oben
        ein Fach wählen.

      </small>


      <form id="gb-sim">


        ${input(

          'Mögliche nächste Leistung',

          'next',

          '',

          'inputmode="decimal" required'

        )}


        ${input(

          'Zielschnitt',

          'target',

          '',

          'inputmode="decimal" required'

        )}


        ${input(

          'Gewicht je künftiger Leistung',

          'factor',

          1,

          'type="number" min="0.01" max="100" step="0.01" required'

        )}


        ${input(

          'Anzahl künftiger Leistungen für das Ziel',

          'count',

          1,

          'type="number" min="1" max="30" required'

        )}


        ${submit('Simulation berechnen')}


        <output

          id="gb-result"

          role="status"

        ></output>


      </form>


      <h3>Einträge</h3>


      ${a.map(r => `

        <article class="item stack">


          <h3>

            ${escape(r.subject)}

            ·

            ${number(r.value)}

            (${escape(r.gScale)})

          </h3>


          <small>

            ${escape([

              r.gType,

              r.work,

              r.date

                ? dateLabel(r.date)

                : 'Ohne Datum',

              r.gYear,

              r.gTerm,

              'Gewicht ' + r.gWeight

            ].filter(Boolean).join(' · '))}

          </small>


          <p>

            ${escape(r.gComment)}

          </p>


          ${controls('grades', r)}


        </article>

      `).join('')}

    `;

  }


  // =========================================
  // 13. PROFESSIONELLER NOTENSIMULATOR
  // =========================================

  function simulate(f, v) {

    const a = rows(f);


    const i = scales.indexOf(

      f.scale

    );


    const [lo, hi] = limits[i];


    // Mögliche nächste Note

    const x = num(v.next);


    // Gewünschter Durchschnitt

    const z = num(v.target);


    // Gewicht der zukünftigen Leistungen

    const w = num(v.factor);


    // Anzahl der zukünftigen Leistungen

    const n = num(v.count);


    // =====================================
    // EINGABEN VALIDIEREN
    // =====================================

    if (

      ![x, z].every(t =>

        t >= lo && t <= hi

      ) ||

      (

        i === 2 &&

        !Number.isInteger(x)

      ) ||

      !(

        w >= 0.01 &&

        w <= 100 &&

        Number.isInteger(n) &&

        n >= 1 &&

        n <= 30

      )

    ) {

      return 'Bitte Skala und Eingaben prüfen.';

    }


    // =====================================
    // BISHERIGE GEWICHTUNG
    // =====================================

    const W = sum(a);

    const S = mean(a) * W;


    // =====================================
    // DURCHSCHNITT NACH EINER NEUEN NOTE
    // =====================================

    const next =

      (S + x * w) /

      (W + w);


    // =====================================
    // BENÖTIGTE ZUKÜNFTIGE LEISTUNG
    // =====================================

    const need =

      (

        z * (W + n * w) -

        S

      ) /

      (n * w);


    // Bei höheren Punktwerten ist
    // die bessere Leistung größer.

    const up = i >= 2;


    // Ganze Punkte im Oberstufensystem

    const bound = i === 2

      ? Math.ceil(

          need * n - 1e-9

        ) / n

      : need;


    // =====================================
    // ERREICHBARKEIT PRÜFEN
    // =====================================

    const result =

      (

        up

          ? bound > hi + 1e-9

          : bound < lo - 1e-9

      )

        ? 'Ziel mit dieser Anzahl nicht erreichbar.'

        : (

            up

              ? bound <= lo + 1e-9

              : bound >= hi - 1e-9

          )

          ? 'Ziel selbst mit den schwächsten Leistungen erreichbar.'

          : 'Benötigter Schnitt für ' +

            n +

            ' Leistung(en) · ' +

            (

              up

                ? 'mindestens '

                : 'höchstens '

            ) +

            bound.toLocaleString(

              'de-DE',

              {

                maximumFractionDigits: 5

              }

            ) +

            ' (gerundet).';


    // =====================================
    // ERGEBNIS ZURÜCKGEBEN
    // =====================================

    return 'Nach einer Leistung mit Gewicht ' +

      w +

      ' · ' +

      number(next) +

      '. ' +

      result;

  }


  // =========================================
  // 14. AKTUELLE FILTER LADEN
  // =========================================

  const filters = () =>

    Object.fromEntries(

      new FormData(

        $('gb-filter')

      )

    );


  // =========================================
  // 15. FILTER SOFORT AKTUALISIEREN
  // =========================================

  document.addEventListener('change', ev => {

    if (ev.target.form?.id === 'gb-filter') {

      $('gb-report').innerHTML = report(

        filters()

      );

    }

  });


  // =========================================
  // 16. VERALTETE SIMULATION ENTFERNEN
  // =========================================

  document.addEventListener('input', ev => {

    if (ev.target.form?.id === 'gb-sim') {

      $('gb-result').textContent = '';

    }

  });


  // =========================================
  // 17. SIMULATION AUSFÜHREN
  // =========================================

  document.addEventListener('submit', ev => {

    if (ev.target.id !== 'gb-sim') {

      return;

    }


    ev.preventDefault();


    $('gb-result').textContent = simulate(

      filters(),

      Object.fromEntries(

        new FormData(ev.target)

      )

    );

  });


  // =========================================
  // 18. ÖFFENTLICHE SCHNITTSTELLE
  // =========================================

  return {

    clean,

    summary,

    screen

  };

})();
