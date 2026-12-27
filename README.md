
# StudyPro

**Dein digitaler Lernbereich – Lernen, Organisieren und Verbessern.**

StudyPro ist eine deutschsprachige Lernplattform für Schülerinnen, Schüler und selbstständig Lernende. Die Anwendung vereint verschiedene Lernmethoden, organisatorische Werkzeuge und persönliche Fortschrittsübersichten in einer zentralen Webanwendung.

Das Ziel von StudyPro ist es, selbstständiges, strukturiertes und nachhaltiges Lernen zu unterstützen und kontinuierlich zu verbessern.

---

## Inhaltsverzeichnis

- Projektziele
- Funktionsumfang
- Benutzerkonten
- Lernprofile
- Datenspeicherung
- Cloud-Synchronisierung
- Design und Benutzeroberfläche
- Technische Architektur
- Projektstruktur
- Installation und Einrichtung
- Datenschutz und Sicherheit
- Entwicklungsrichtlinien
- Roadmap
- Qualitätssicherung
- Changelog
- Lizenz

---

## 1. Projektziele

StudyPro verfolgt folgende grundlegende Ziele:

- Zentrale Organisation persönlicher Lernmaterialien
- Unterstützung unterschiedlicher Lernmethoden
- Verbesserung der Lernmotivation
- Förderung selbstständigen Lernens
- Übersichtliche Darstellung des Lernfortschritts
- Planung von Aufgaben und Lernzielen
- Geräteübergreifende Nutzung
- Einfache und intuitive Bedienung
- Schutz bestehender Lernstände
- Kontinuierliche Erweiterbarkeit der Anwendung

Langfristig soll StudyPro eine umfassende digitale Lernumgebung werden, die Lernorganisation, Wissensvermittlung und individuelle Lernförderung miteinander verbindet.

---

## 2. Funktionsumfang

### 2.1 Übersicht und Dashboard

Die Übersicht bildet den zentralen Einstiegspunkt der Anwendung.

Sie dient der Orientierung innerhalb der persönlichen Lernumgebung und stellt relevante Lerninformationen gebündelt dar.

Zum Funktionsbereich gehören:

- Übersicht persönlicher Lernmaterialien
- Zugang zu den verschiedenen Lernbereichen
- Lernfortschritt
- Erfahrungspunkte (XP)
- Tagesfortschritt
- Fachbezogene Lernziele
- Anzeige des aktiven Lernprofils

### 2.2 Lernassistent

Der Lernassistent bildet einen eigenen interaktiven Bereich innerhalb der Anwendung.

Er soll Lernende bei der Arbeit mit Lerninhalten unterstützen.

Der Lernassistent ist Bestandteil der bestehenden JavaScript-Anwendungslogik.

Eine Anbindung an ein externes generatives KI-Modell wird nicht vorausgesetzt und ist nicht als bestätigte Funktion dokumentiert.

### 2.3 Lernzettel

Lernzettel ermöglichen die digitale Organisation von Lerninhalten.

- Eigene Lernzettel erstellen
- Lerninhalte speichern
- Bestehende Lernzettel bearbeiten
- Lernzettel verwalten
- Inhalte Schulfächern zuordnen
- Lernmaterialien wiederverwenden

### 2.4 Karteikarten

Das Karteikartensystem unterstützt aktives Wiederholen und selbstständiges Lernen.

- Eigene Karteikarten erstellen
- Vorder- und Rückseiten verwalten
- Karteikarten bearbeiten
- Karteikarten in Stapeln organisieren
- Karteikarten durchsuchen
- Lerninhalte wiederholen
- Zwischen Karteikarten wechseln

### 2.5 Quiz

Der Quizbereich ermöglicht die Überprüfung des eigenen Wissens.

- Quizfragen verwalten
- Quiz durchführen
- Antworten überprüfen
- Quizversuche speichern
- Lernergebnisse auswerten
- Unterschiedliche Quizmodi verwenden

### 2.6 Lernplaner

Der Lernplaner unterstützt die Organisation schulischer und persönlicher Aufgaben.

- Lernaufgaben erstellen
- Aufgaben verwalten
- Termine hinterlegen
- Aufgaben Schulfächern zuordnen
- Lernaktivitäten organisieren

### 2.7 Notenübersicht

Die Notenübersicht dient der Verwaltung schulischer Leistungen.

- Noten erfassen
- Noten verwalten
- Leistungen nach Schulfächern organisieren
- Persönliche schulische Entwicklung nachvollziehen

### 2.8 Teilen und Sichern

Dieser Bereich dient der Sicherung und Weitergabe von Lernmaterialien.

Datensicherungen sollen insbesondere vor umfangreichen Änderungen, Migrationen und Importvorgängen erstellt werden.

### 2.9 Gamification

StudyPro enthält Elemente zur Förderung der Lernmotivation.

Dazu gehören:

- Erfahrungspunkte (XP)
- Tagesfortschritt
- Persönliche Fachziele

Das Gamification-System soll langfristig weiter ausgebaut werden, ohne vom eigentlichen Lernziel abzulenken.

---

## 3. Benutzerkonten

StudyPro kann sowohl als Gast als auch mit einem persönlichen Benutzerkonto verwendet werden.

Die Authentifizierung erfolgt über Firebase Authentication.

### Kontofunktionen

- Registrierung mit E-Mail-Adresse und Passwort
- Anmeldung
- Abmeldung
- Passwort zurücksetzen
- Passwort ändern
- E-Mail-Adresse ändern
- E-Mail-Adresse bestätigen
- Bestätigungslink erneut anfordern
- Passwort sichtbar machen
- Angemeldet bleiben
- Benutzerkonto löschen

Bei der Registrierung wird eine Mindestpasswortlänge von acht Zeichen verlangt.

Sicherheitsrelevante Kontoänderungen erfordern eine erneute Authentifizierung.

### Gastmodus

Der Gastmodus ermöglicht die Nutzung der lokalen Lernumgebung ohne Benutzerkonto.

Gastdaten werden getrennt von angemeldeten Benutzerkonten gespeichert und nicht automatisch mit Firebase synchronisiert.

### Angemeldete Benutzer

Angemeldete Benutzer verfügen über einen kontobezogenen lokalen Speicherbereich und können die Cloud-Synchronisierung verwenden.

Die Abmeldung entfernt vorhandene lokale Lernstände nicht automatisch.

---

## 4. Lernprofile

Lernprofile ermöglichen die Trennung unterschiedlicher Lernumgebungen.

Ein Lernprofil ist nicht mit einem eigenständigen Benutzerkonto gleichzusetzen.

### Profilfunktionen

- Lernprofile erstellen
- Zwischen Lernprofilen wechseln
- Lernprofile umbenennen
- Aktives Profil anzeigen
- Lernmaterialien getrennt verwalten
- Persönliche Lernfortschritte speichern
- Individuelle Einstellungen verwenden
- Sichtbarkeit von Lernbereichen konfigurieren
- Persönliches Design anwenden

Die Anwendung überprüft Profilnamen und verhindert bei der regulären Profilerstellung doppelte Namen.

Beim Profilwechsel werden temporäre Ansichts- und Lernzustände zurückgesetzt.

---

## 5. Datenspeicherung

StudyPro verwendet einen Local-First-Ansatz.

Lernstände werden zunächst lokal im Browser gespeichert.

### Verwendete Speichertechnologie

- Browser LocalStorage
- JSON-basierte Datenstrukturen
- Kontobezogene Speicherschlüssel
- Profilbezogene Datenorganisation

### Lokale Speicherschlüssel

| Schlüssel | Verwendung |
| --- | --- |
| `studypro-v2` | Lokaler Gast-Lernstand |
| `studypro-v2:konto:<UID>` | Kontobezogener Lernstand |
| `studypro-v2:konto:<UID>:sync-v1` | Synchronisierungsreferenz |
| `studypro:before-v1:<KEY>` | Migrationssicherung |

### Gespeicherte Datentypen

- Lernzettel
- Karteikarten
- Aufgaben
- Noten
- Quizfragen
- Quizversuche
- Lernprofile
- Erfahrungspunkte
- Tagesfortschritt
- Fachziele
- Profileinstellungen

### Datenvalidierung

Die Anwendung überprüft gespeicherte Datenstrukturen vor ihrer weiteren Verwendung.

Zu den Prüfbereichen gehören:

- Gültigkeit der Datenstruktur
- Profil-IDs
- Profilnamen
- Aktives Profil
- Doppelte IDs
- Lernmaterialien
- Erfahrungspunkte
- Lernfortschritte
- Fachziele

Bei bestimmten Speicherfehlern werden weitere Speichervorgänge gesperrt, um bestehende Daten nicht unbeabsichtigt zu überschreiben.

### Datenmigration

Änderungen an bestehenden Datenstrukturen müssen durch geeignete Migrationen abgesichert werden.

Bestehende Lernstände sollen auch nach zukünftigen Updates weiterhin verwendet werden können.

---

## 6. Cloud-Synchronisierung

Die Cloud-Synchronisierung basiert auf Google Firebase und Cloud Firestore.

Sie ermöglicht die Übertragung persönlicher Lernstände zwischen verschiedenen Geräten.

### Aktueller Synchronisierungsablauf

1. Benutzer meldet sich an.
2. Benutzer öffnet die Kontoverwaltung.
3. Benutzer startet die Synchronisierung.
4. Der lokale Speicherstand wird überprüft.
5. Der Cloud-Speicherstand wird abgerufen.
6. Beide Speicherstände werden verglichen.
7. Änderungen und mögliche Konflikte werden erkannt.
8. Der passende Speicherstand wird übernommen oder hochgeladen.
9. Das Ergebnis wird dem Benutzer angezeigt.

Die Synchronisierung wird aktuell manuell ausgelöst.

### Konfliktbehandlung

Wenn auf mehreren Geräten unterschiedliche Änderungen vorgenommen wurden, können Konflikte entstehen.

StudyPro sieht hierfür eine Sicherheitsabfrage vor.

Lokale Lernprofile können zusätzlich als Kopien erhalten bleiben, während der Cloud-Speicherstand geladen wird.

Erfahrungspunkte werden bei diesem Vorgang nicht automatisch addiert.

Die übernommenen Profilkopien können anschließend überprüft und erneut synchronisiert werden.

### Technische Eigenschaften

- Cloud Firestore
- Kontobezogene Cloud-Dokumente
- Transaktionsbasierte Schreibvorgänge
- Validierung lokaler und externer Daten
- Prüfung des aktuellen Anmeldestatus
- Erkennung unterschiedlicher Speicherstände
- Benutzerbestätigung bei Konflikten
- Upload-Begrenzung auf 900.000 Bytes

### Firestore-Datenstruktur

    studyproSync/
        <Benutzer-UID>/
            payload

Die tatsächlichen Zugriffsberechtigungen werden durch die Firestore Security Rules bestimmt.

---

## 7. Design und Benutzeroberfläche

StudyPro verwendet eine eigenständig entwickelte Benutzeroberfläche.

### Designprinzipien

- Übersichtlichkeit
- Einheitliche Gestaltung
- Wiederverwendbare Komponenten
- Klare Navigation
- Gute Lesbarkeit
- Verständliche Rückmeldungen
- Responsive Darstellung
- Persönliche Anpassbarkeit

### Gestaltungselemente

- Violette Akzentfarben
- Kartenbasierte Benutzeroberfläche
- Navigationsbereiche
- Dialogfenster
- Formulare
- Statusanzeigen
- Fortschrittsanzeigen
- Interaktive Schaltflächen

### Responsive Design

Die Benutzeroberfläche passt sich unterschiedlichen Bildschirmgrößen an.

Vorgesehen sind:

- Desktop-PCs
- Notebooks
- Tablets
- Smartphones

Die responsive Gestaltung verwendet unter anderem Breakpoints bei 1100 und 699 Pixeln.

Für Geräte mit Touch-Eingabe werden größere Bedienflächen berücksichtigt.

### Barrierefreiheit

Der bestehende Code enthält Maßnahmen zur Verbesserung der Zugänglichkeit.

- ARIA-Attribute
- Sichtbare Fokusmarkierungen
- Statusmeldungen
- Semantische HTML-Elemente
- Beschriftete Formulare
- Kennzeichnung aktiver Navigationspunkte
- Unterstützung von Screenreadern

Eine vollständige WCAG-Konformität ist bisher nicht nachgewiesen.

---

## 8. Technische Architektur

### Frontend

| Technologie | Verwendung |
| --- | --- |
| HTML5 | Grundstruktur |
| CSS3 | Gestaltung und Layout |
| Vanilla JavaScript | Anwendungslogik |
| CSS Grid | Flexible Layouts |
| Flexbox | Komponentenlayout |
| Media Queries | Responsive Darstellung |
| DOM API | Dynamische Benutzeroberfläche |
| LocalStorage | Lokale Datenspeicherung |
| JSON | Datenformat |
| History API | Seitennavigation |

### Backend-Dienste

| Technologie | Verwendung |
| --- | --- |
| Firebase Authentication | Benutzerkonten |
| Cloud Firestore | Cloud-Speicherung |
| Firebase JavaScript SDK | Kommunikation mit Firebase |

Im aktuellen Code wird Firebase SDK 13.4.0 referenziert.

### Architekturprinzip

StudyPro ist als clientseitige Single-Page-Anwendung aufgebaut.

Die HTML-Datei enthält die Grundstruktur der Anwendung. Die einzelnen Lernbereiche werden dynamisch durch JavaScript erzeugt.

Dadurch ist keine separate HTML-Datei für jeden Lernbereich erforderlich.

Die Anwendung benötigt im aktuellen Repository kein eigenes serverseitiges Framework.

### Navigation

| Route | Lernbereich |
| --- | --- |
| `#home` | Übersicht |
| `#assistant` | Lernassistent |
| `#notes` | Lernzettel |
| `#cards` | Karteikarten |
| `#quiz` | Quiz |
| `#planner` | Lernplaner |
| `#grades` | Notenübersicht |
| `#share` | Teilen und Sichern |
| `#profiles` | Profile |

### Zentrale Funktionen und Schnittstellen

| Funktion | Aufgabe |
| --- | --- |
| `render()` | Aktuelle Seite darstellen |
| `load()` | Gespeicherten Lernstand laden |
| `save()` | Änderungen speichern |
| `decodeState()` | Gespeicherte Daten validieren |
| `lockStorage()` | Speicherung bei Fehlern sperren |
| `resetProfileView()` | Temporäre Profilansichten zurücksetzen |
| `applyDesign()` | Persönliches Design anwenden |
| `updateNavigation()` | Navigation aktualisieren |
| `isVisible()` | Sichtbarkeit eines Bereichs prüfen |

### Kommunikation zwischen Modulen

Das benutzerdefinierte Event

    studypro-account-changed

informiert die Anwendungslogik und Synchronisierung über Änderungen des Anmeldestatus.

Diese Schnittstelle muss bei zukünftigen Änderungen an der Kontoverwaltung berücksichtigt werden.

---

## 9. Projektstruktur

    StudyPro/
    |
    |-- index.html
    |-- script.js
    |-- account.js
    |-- sync.js
    |-- main.css
    |-- responsive.css
    |-- README.md

### index.html

Enthält die grundlegende HTML-Struktur.

Verantwortungsbereiche:

- Navigation
- Hauptbereich
- Seitentitel
- Kontodialog
- Anmeldeformular
- Kontoverwaltung
- Einbindung der Stylesheets
- Einbindung der JavaScript-Dateien

### script.js

Zentrale Anwendungslogik von StudyPro.

Verantwortungsbereiche:

- Navigation
- Dynamische Seitendarstellung
- Lernzettel
- Karteikarten
- Quiz
- Lernassistent
- Lernplaner
- Notenübersicht
- Lernprofile
- Gamification
- Datenspeicherung
- Datenvalidierung
- Datenmigration
- Profileinstellungen

### account.js

Verwaltung der Benutzerkonten.

Verantwortungsbereiche:

- Firebase-Initialisierung
- Registrierung
- Authentifizierung
- Anmeldesitzungen
- Passwortverwaltung
- E-Mail-Verifizierung
- Sicherheitsrelevante Kontoänderungen
- Kontolöschung
- Kommunikation des Anmeldestatus

### sync.js

Verwaltung der Cloud-Synchronisierung.

Verantwortungsbereiche:

- Cloud-Daten abrufen
- Lokale Daten hochladen
- Datenvalidierung
- Vergleich von Speicherständen
- Konfliktbehandlung
- Firestore-Transaktionen
- Fehlerbehandlung

### main.css

Zentrales Stylesheet.

Verantwortungsbereiche:

- Farben
- Typografie
- Layout
- Navigation
- Komponenten
- Formulare
- Dialoge
- Interaktive Zustände
- Designanpassungen

### responsive.css

Ergänzende responsive Gestaltung.

Verantwortungsbereiche:

- Mobile Navigation
- Tablet-Layout
- Smartphone-Layout
- Anpassung von Spalten
- Touch-Bedienung

### README.md

Zentrale Projektdokumentation.

Die README wird bei relevanten Änderungen an StudyPro aktualisiert.

---

## 10. Installation und Einrichtung

### Voraussetzungen

- Moderner Webbrowser
- Aktiviertes JavaScript
- Lokaler Webserver oder statisches Webhosting
- Internetverbindung für Firebase-Funktionen
- Firebase-Projekt für Konten und Cloud-Synchronisierung

### Repository herunterladen

    git clone https://github.com/Maxirobinio/StudyPro.git

### Projektverzeichnis öffnen

    cd StudyPro

### Lokalen Webserver starten

Beispielsweise mit Python:

    python -m http.server 8000

Anschließend im Browser öffnen:

    http://localhost:8000

Alternativ kann ein geeigneter Entwicklungsserver wie die Live-Server-Erweiterung für Visual Studio Code verwendet werden.

Ein npm-Build-Prozess ist in der aktuellen Repository-Struktur nicht vorgesehen.

### Firebase einrichten

Für eine eigene Firebase-Umgebung sind folgende Schritte erforderlich:

1. Firebase-Projekt erstellen.
2. Webanwendung registrieren.
3. Firebase-Konfiguration in account.js anpassen.
4. E-Mail-/Passwort-Authentifizierung aktivieren.
5. Cloud Firestore einrichten.
6. Firestore Security Rules konfigurieren.
7. Autorisierte Domains überprüfen.
8. Registrierung und Anmeldung testen.
9. Cloud-Synchronisierung testen.
10. Kontolöschung testen.

Die produktiven Firebase-Einstellungen werden außerhalb dieses Repositories verwaltet.

---

## 11. Datenschutz und Sicherheit

Der Schutz persönlicher Lernstände ist ein zentraler Bestandteil der Entwicklung.

### Im Code vorgesehene Schutzmaßnahmen

- Trennung von Gast- und Kontodaten
- Kontobezogene Speicherschlüssel
- Validierung gespeicherter Daten
- Validierung von Cloud-Daten
- Sicherheitsabfragen
- Erneute Authentifizierung bei Kontoänderungen
- Fehlerbehandlung
- Schutz vor unbeabsichtigtem Überschreiben
- Maskierung von Passworteingaben
- Sitzungsprüfungen
- HTML-Escaping dynamischer Inhalte

### Sicherheitsanforderungen

Bei zukünftigen Änderungen müssen insbesondere folgende Punkte berücksichtigt werden:

- Keine privaten Zugangsdaten im Repository speichern.
- Firestore-Zugriffe auf berechtigte Benutzer beschränken.
- Benutzereingaben validieren.
- Cross-Site-Scripting verhindern.
- Bestehende Lernstände vor Datenverlust schützen.
- Kontowechsel sicher behandeln.
- Fehlerzustände nachvollziehbar darstellen.
- Sicherheitsrelevante Änderungen separat testen.

### Bekannte Einschränkungen

- LocalStorage-Daten können durch das Löschen von Browserdaten verloren gehen.
- Lokale Kontodaten bleiben nach der Abmeldung grundsätzlich gespeichert.
- Cloud-Funktionen benötigen eine Internetverbindung.
- Die Synchronisierung ist derzeit nicht vollständig automatisiert.
- Cloud-Speicherstände unterliegen einer Größenbegrenzung.
- Die tatsächlichen Firestore Security Rules sind nicht im Repository dokumentiert.
- Eine vollständige Sicherheitsprüfung steht noch aus.

---

## 12. Entwicklungsrichtlinien

Diese Richtlinien dienen als Grundlage für die zukünftige Weiterentwicklung von StudyPro.

### Allgemeine Grundsätze

1. Bestehende Funktionen erhalten.
2. Neue Funktionen schrittweise integrieren.
3. Datenverlust vermeiden.
4. Abhängigkeiten zwischen Dateien berücksichtigen.
5. Bestehende Datenstrukturen nicht unkontrolliert verändern.
6. Änderungen verständlich kommentieren.
7. Fehlerbehandlung berücksichtigen.
8. Desktop- und Mobilansichten überprüfen.
9. Benutzerfreundlichkeit priorisieren.
10. Dokumentation aktuell halten.

### Änderungen an bestehenden Dateien

Vor jeder größeren Änderung muss der aktuelle Stand des GitHub-Repositories berücksichtigt werden.

Änderungen sollen auf dem tatsächlich vorhandenen Code basieren und nicht auf veralteten Dateiversionen.

Bestehende Funktionen dürfen nicht versehentlich durch vereinfachte Ersatzimplementierungen entfernt werden.

### Änderungen an Datenstrukturen

Bei Erweiterungen des Datenmodells müssen folgende Bereiche gemeinsam betrachtet werden:

- Initialisierung neuer Profile
- Standardwerte
- Laden bestehender Daten
- Speichern neuer Daten
- Datenvalidierung
- Datenmigration
- Import und Export
- Cloud-Synchronisierung
- Kontolöschung

### Änderungen an der Benutzeroberfläche

Neue Funktionen sollen sich optisch in das bestehende Design integrieren.

Dabei sind insbesondere zu berücksichtigen:

- Bestehende CSS-Klassen
- Wiederverwendbare Komponenten
- Einheitliche Abstände
- Responsive Gestaltung
- Tastaturbedienung
- Verständliche Fehlermeldungen

### Empfohlener Entwicklungsablauf

1. Aktuellen Repository-Stand analysieren.
2. Ziel der Änderung definieren.
3. Betroffene Dateien identifizieren.
4. Abhängigkeiten prüfen.
5. Implementierung planen.
6. Änderungen programmieren.
7. Bestehende Funktionen überprüfen.
8. Neue Funktionen testen.
9. Fehler korrigieren.
10. README aktualisieren.
11. Änderungen committen.

### Regeln für KI-gestützte Entwicklung

Bei der Weiterentwicklung mit KI-Unterstützung gelten zusätzlich folgende Empfehlungen:

- Immer den aktuellen Repository-Code berücksichtigen.
- Keine vorhandenen Funktionen ohne ausdrückliche Anforderung entfernen.
- Keine unbekannten Funktionen oder Schnittstellen voraussetzen.
- Betroffene Dateien eindeutig benennen.
- Einfüge- und Ersetzungsstellen exakt beschreiben.
- Zusammenhängende, direkt einsetzbare Codeblöcke bereitstellen.
- Keine ausgelassenen Codeabschnitte innerhalb von Ersatzblöcken.
- Änderungen in nachvollziehbare Entwicklungsschritte unterteilen.
- Risiken und mögliche Seiteneffekte erläutern.
- Nach Abschluss eines Entwicklungsschritts die Dokumentation aktualisieren.

---

## 13. Roadmap

Die Roadmap beschreibt mögliche zukünftige Erweiterungen.

Die hier aufgeführten Funktionen sind Entwicklungsziele und nicht automatisch Bestandteil der aktuellen Anwendung.

### Phase 1 – Stabilität und Codequalität

- [ ] Vollständige Funktionsprüfung
- [ ] JavaScript-Fehler systematisch überprüfen
- [ ] Bestehende Funktionen auf Seiteneffekte prüfen
- [ ] Automatisierte Tests einführen
- [ ] Datenmigrationen umfassend testen
- [ ] Synchronisierungskonflikte testen
- [ ] Firestore Security Rules überprüfen
- [ ] Code-Duplikate reduzieren
- [ ] Technische Dokumentation erweitern

### Phase 2 – Benutzerfreundlichkeit

- [ ] Dashboard weiterentwickeln
- [ ] Navigation optimieren
- [ ] Einheitliche Suchfunktionen ausbauen
- [ ] Benutzer-Onboarding integrieren
- [ ] Mobile Benutzeroberfläche verbessern
- [ ] Leere Zustände verständlicher gestalten
- [ ] Bedienungshilfen erweitern
- [ ] Personalisierung ausbauen

### Phase 3 – Intelligente Lernmethoden

- [ ] Spaced Repetition
- [ ] Adaptive Wiederholungsintervalle
- [ ] Schwierigkeitsstufen für Karteikarten
- [ ] Intelligente Lernempfehlungen
- [ ] Individuelle Lernpläne
- [ ] Fehlerbasierte Wiederholung
- [ ] Prüfungsmodus
- [ ] Zusätzliche Quizformate
- [ ] Fachbezogene Wissensanalyse

### Phase 4 – Lernassistent

- [ ] Lernassistent funktional erweitern
- [ ] KI-Integration evaluieren
- [ ] Lerninhalte automatisch zusammenfassen
- [ ] Automatische Karteikartenerstellung
- [ ] Automatische Quizgenerierung
- [ ] Schrittweise Aufgabenerklärungen
- [ ] Individuelle Lernempfehlungen
- [ ] Sichere serverseitige KI-Anbindung prüfen

### Phase 5 – Gamification

- [ ] Erfahrungspunktesystem weiterentwickeln
- [ ] Levelsystem
- [ ] Abzeichen und Erfolge
- [ ] Lernserien (Streaks)
- [ ] Tägliche Lernmissionen
- [ ] Wöchentliche Herausforderungen
- [ ] Individuelle Belohnungen
- [ ] Motivierende Fortschrittsübersichten

### Phase 6 – Lernorganisation

- [ ] Erweiterter Kalender
- [ ] Prüfungsplanung
- [ ] Wiederkehrende Aufgaben
- [ ] Lernzeitmessung
- [ ] Pomodoro-Timer
- [ ] Priorisierung von Aufgaben
- [ ] Intelligente Terminplanung
- [ ] Erweiterte Notenauswertungen

### Phase 7 – Statistiken und Lernanalyse

- [ ] Lernzeitstatistiken
- [ ] Wochen- und Monatsberichte
- [ ] Fachbezogene Leistungsdiagramme
- [ ] Wissenslücken erkennen
- [ ] Lernaktivitäten visualisieren
- [ ] Langfristige Lernentwicklung
- [ ] Persönliche Zielerreichung analysieren

### Phase 8 – Technische Erweiterungen

- [ ] Automatische Cloud-Synchronisierung
- [ ] Erweiterte Konfliktauflösung
- [ ] Automatische Datensicherungen
- [ ] Progressive Web App (PWA)
- [ ] Installierbare Webanwendung
- [ ] Erweiterte Offline-Unterstützung
- [ ] Performance-Optimierung
- [ ] Modularisierung der Anwendungslogik
- [ ] Automatisierte Qualitätssicherung
- [ ] Continuous Integration

---

## 14. Qualitätssicherung

Vor der Veröffentlichung größerer Änderungen müssen die relevanten Funktionsbereiche überprüft werden.

### Grundlegende Test-Checkliste

- [ ] Website startet ohne JavaScript-Fehler.
- [ ] Alle Navigationspunkte funktionieren.
- [ ] Lernzettel können erstellt und bearbeitet werden.
- [ ] Karteikarten können erstellt und gelernt werden.
- [ ] Quizfragen können beantwortet werden.
- [ ] Quizversuche werden gespeichert.
- [ ] Aufgaben können verwaltet werden.
- [ ] Noten können gespeichert werden.
- [ ] Lernprofile können erstellt werden.
- [ ] Profilwechsel funktioniert.
- [ ] Lernstände bleiben nach dem Neuladen erhalten.
- [ ] Bestehende Daten werden korrekt geladen.
- [ ] Registrierung funktioniert.
- [ ] Anmeldung funktioniert.
- [ ] Abmeldung funktioniert.
- [ ] Passwortzurücksetzung funktioniert.
- [ ] E-Mail-Verifizierung funktioniert.
- [ ] Kontowechsel funktioniert.
- [ ] Cloud-Upload funktioniert.
- [ ] Cloud-Download funktioniert.
- [ ] Synchronisierungskonflikte werden korrekt behandelt.
- [ ] Gastdaten bleiben von Kontodaten getrennt.
- [ ] Kontolöschung funktioniert.
- [ ] Speicherfehler werden verständlich angezeigt.
- [ ] Desktop-Darstellung funktioniert.
- [ ] Tablet-Darstellung funktioniert.
- [ ] Smartphone-Darstellung funktioniert.
- [ ] Bestehende Lernstände bleiben erhalten.

Die Checkliste dokumentiert erforderliche Tests und stellt keinen Nachweis bereits erfolgreich durchgeführter Tests dar.

---

## 15. Changelog

Das Changelog dokumentiert relevante Änderungen an StudyPro.

Zukünftige Einträge sollen nach Möglichkeit folgende Kategorien verwenden:

- Added – Neue Funktionen
- Changed – Geänderte Funktionen
- Fixed – Fehlerbehebungen
- Security – Sicherheitsverbesserungen
- Deprecated – Veraltete Funktionen
- Removed – Entfernte Funktionen

### 27.12.2026 – Dokumentationsbasis

#### Documentation

- Zentrale Projektdokumentation erstellt.
- Bestehende Anwendungsbereiche dokumentiert.
- Technische Architektur beschrieben.
- Projektstruktur dokumentiert.
- Kontoverwaltung beschrieben.
- Datenspeicherung beschrieben.
- Cloud-Synchronisierung beschrieben.
- Entwicklungsrichtlinien vorgeschlagen.
- Roadmap für zukünftige Erweiterungen erstellt.
- Test-Checkliste aufgenommen.

Dieser Eintrag dokumentiert die Erstellung der README und keine neue Softwareversion.

### Unreleased

Hier werden zukünftige Änderungen gesammelt, bis sie einem Entwicklungsstand oder einer Veröffentlichung zugeordnet werden.

#### Added

- Noch keine Einträge.

#### Changed

- Noch keine Einträge.

#### Fixed

- Noch keine Einträge.

#### Security

- Noch keine Einträge.

---

## 16. Projektstatus

StudyPro befindet sich in aktiver Entwicklung.

Bestehende Funktionen werden kontinuierlich verbessert und durch neue Lernwerkzeuge ergänzt.

Der Schwerpunkt liegt auf einer stabilen, benutzerfreundlichen und langfristig erweiterbaren Lernplattform.

Eine verbindliche globale Versionsnummer wird erst nach Einführung einer einheitlichen Versionierungsstrategie dokumentiert.

---

## 17. Lizenz

Im aktuellen Repository ist keine separate Lizenzdatei hinterlegt.

Die öffentliche Verfügbarkeit des Quellcodes stellt keine ausdrückliche Open-Source-Lizenzierung dar.

---

## 18. Repository

GitHub:

https://github.com/Maxirobinio/StudyPro

---

**StudyPro – Deine Lernwelt. Dein Fortschritt. Dein Erfolg.**
