// =========================================
// STUDYPRO – CLOUD-SYNCHRONISIERUNG
// =========================================

(() => {

  const box = document.getElementById('account-session');

  const button = document.createElement('button');

  button.type = 'button';
  button.className = 'button';
  button.textContent = 'Jetzt synchronisieren';

  const info = document.createElement('p');

  info.setAttribute('role', 'status');

  box.append(button, info);

  let generation = 0;
  let uid = null;

  // Änderungen des Benutzerkontos erkennen

  window.addEventListener(
    'studypro-account-changed',
    event => {

      generation++;

      uid = event.detail.uid;

      button.disabled = false;

      info.textContent = uid
        ? 'Synchronisiert alle gespeicherten Lernprofile dieses Kontos mit Firebase. Gastdaten bleiben auf diesem Gerät.'
        : '';

    }
  );

  // Gespeicherte Daten überprüfen

  // =========================================
  // STUDYPRO – CLOUD-DATENVALIDIERUNG
  // =========================================

  function validate(raw) {

    try {

      // =========================================
      // DATENFORMAT ÜBERPRÜFEN
      // =========================================

      if (typeof raw !== 'string') {

        throw new Error('format');

      }


      // =========================================
      // CLOUD-SPEICHERSTAND LESEN
      // =========================================

      const parsed = JSON.parse(raw);


      // =========================================
      // ZENTRALE DATENPRÜFUNG VERWENDEN
      // =========================================

      // Verwendet dieselbe Prüfung wie
      // die lokale Speicherung in script.js.
      //
      // Überprüft unter anderem:
      //
      // - Profilstruktur
      // - Profilnamen
      // - Profil-IDs
      // - Aktives Profil
      // - Lernzettel
      // - Karteikarten
      // - Aufgaben
      // - Noten
      // - Quizfragen
      // - Quizversuche
      // - Tagesfortschritt
      // - Erfahrungspunkte
      // - Fachziele
      // - Doppelte IDs

      const checked = decodeState(parsed);


      // =========================================
      // GEPRÜFTE DATEN ZURÜCKGEBEN
      // =========================================

      return checked;


    } catch {

      // Die vorhandene Fehlerbehandlung
      // der Synchronisierung übernimmt
      // die Anzeige der Fehlermeldung.

      throw new Error('format');

    }

  }
  // Synchronisierung starten

  button.addEventListener('click', async () => {

    if (!uid || button.disabled) return;

    const user = uid;
    const run = generation;
    const key = storageKey;

    if (
      key !== guestStorageKey + ':konto:' + user
    ) {
      return;
    }

    const local = lastSnapshot;

    const baseKey = key + ':sync-v1';

    const current = () =>
      generation === run &&
      key === storageKey;

    button.disabled = true;

    info.textContent = 'Vergleiche Lernstände …';

    try {

      const base = localStorage.getItem(baseKey);

      function check() {

        if (
          !current() ||
          local === undefined ||
          lastSnapshot !== local ||
          localStorage.getItem(key) !== local ||
          localStorage.getItem(baseKey) !== base
        ) {
          throw Error('changed');
        }

      }

      check();

      if (local !== null) {
        validate(local);
      }

      // Firebase Firestore laden

      const fs = await import(
        'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'
      );

      const db = fs.getFirestore();

      const ref = fs.doc(
        db,
        'studyproSync',
        user
      );

      // Cloud-Daten vergleichen

      const remote = await fs.runTransaction(
        db,
        async tx => {

          const snap = await tx.get(ref);

          check();

          if (!snap.exists()) {

            if (local === null) return null;

            if (base !== null) {
              throw Error('missing');
            }

          } else {

            const raw = snap.data().payload;

            validate(raw);

            if (
              raw === local ||
              raw !== base ||
              local === null
            ) {
              return raw;
            }

          }

          if (new Blob([local]).size > 900000) {
            throw Error('size');
          }

          tx.set(ref, {
            payload: local
          });

          return local;

        }
      );

      check();

      if (remote === null) {

        info.textContent =
          'Noch keine Kontodaten. Speichere zuerst etwas im angemeldeten Profil.';

        return;

      }

      let merged = false;

      // Unterschiedliche Speicherstände erkennen

      if (remote !== local) {

        const incoming = validate(remote);

        const conflict =
          local !== null &&
          local !== base;

        if (conflict) {

          if (!confirm(
            'Beide Geräte haben eigene Änderungen. Lokale Profile zusätzlich als Kopien behalten und den Cloud-Stand laden? XP werden nicht addiert. Abbrechen lässt beide Stände unverändert.'
          )) {

            info.textContent =
              'Abgebrochen. Beide Stände sind unverändert.';

            return;

          }

          for (const p of validate(local).profiles) {

            incoming.profiles.push({

              ...p,

              id: id(),

              name:
                text(p.name, 32) + ' (lokale Kopie)'

            });

          }

          merged = true;

        } else if (!confirm(
          'Cloud-Stand laden? Offene Eingaben und laufende Quiz gehen dabei verloren.'
        )) {

          info.textContent =
            'Laden abgebrochen.';

          return;

        }

        check();

        const raw = merged
          ? JSON.stringify(incoming)
          : remote;

        localStorage.setItem(key, raw);

        resetProfileView();

        state = load();

        render();

      }

      localStorage.setItem(baseKey, remote);

      info.textContent = merged

        ? 'Kopien unter Profile prüfen. Danach erneut synchronisieren, um sie hochzuladen.'

        : 'Synchronisiert um ' +
          new Date().toLocaleTimeString('de-DE') +
          '.';

    } catch (error) {

      if (!current()) return;

      // Fehlermeldungen

      const reasons = {

        changed:
          'Stand geändert. Eingaben sichern, neu laden und erneut versuchen.',

        missing:
          'Cloud-Dokument fehlt. Keine Daten hochgeladen.',

        format:
          'Unbekanntes Speicherformat. Abgleich gestoppt.',

        size:
          'Lernstand über 900 KB. Upload gestoppt.',

        'permission-denied':
          'Zugriff verweigert. Prüfe Anmeldung und Firestore-Regeln.',

        unavailable:
          'Firestore nicht erreichbar. Bitte später erneut versuchen.',

        QuotaExceededError:
          'Browserspeicher voll. Bitte Speicherplatz prüfen.'

      };

      info.textContent =
        reasons[error.code] ||
        reasons[error.message] ||
        reasons[error.name] ||
        'Abgleich nicht abgeschlossen. Prüfe Verbindung und Firestore-Einrichtung.';

    } finally {

      if (current()) {
        button.disabled = false;
      }

    }

  });

})();
