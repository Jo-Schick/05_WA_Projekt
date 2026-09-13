# BookTrace

BookTrace ist eine mobile App zum Erfassen und Verwalten der eigenen Bibliothek. Nutzer:innen können Bücher über die Google Books API suchen oder per Barcode-Scan (ISBN) hinzufügen, ihren Lesefortschritt und -status (z. B. „Will ich lesen“, „Lese ich gerade“, „Gelesen“) verwalten und ein persönliches Profil mit eigenem Avatar pflegen.

Die App ist mit **Ionic**, **Angular** und **Capacitor** als HTML5/CSS/TypeScript-App gebaut und wird über Capacitor als native App (iOS/Android) verpackt. Als Backend kommt **Supabase** zum Einsatz (Authentifizierung, Postgres-Datenbank, Storage für Cover- und Avatarbilder). Externe Buchdaten und Cover werden über die **Google Books API** geladen. Geräteseitig werden Kamera (Avatar-Upload/Zuschneiden) und der Barcode-Scanner (ISBN-Erfassung) genutzt.

## Tech-Stack

- **Frontend:** Angular 22 (Standalone Components) + Ionic 9
- **Native Wrapper:** Capacitor 8 (iOS & Android), inkl. Plugins für Kamera, Barcode-Scanner, Action Sheet, Haptics, Keyboard, Status Bar
- **Backend:** Supabase (Auth, Postgres-Datenbank mit Row Level Security, Storage-Buckets `covers` & `avatars`)
- **Externe API:** Google Books API (Buchsuche & Cover)

## Voraussetzungen

Für das lokale Aufsetzen des Projekts wird Folgendes benötigt:

- **Node.js** in der Version aus der `.nvmrc` (Node 24), z. B. per [nvm](https://github.com/nvm-sh/nvm) mit `nvm use`
- **npm** (wird mit Node installiert)
- **Ionic CLI**: `npm install -g @ionic/cli`
- **Supabase CLI**: `npm install -g supabase` (wird über `devDependencies` bereits lokal mitinstalliert und kann alternativ mit `npx supabase ...` genutzt werden)
- Für die native Ausführung zusätzlich:
  - **Xcode** (für iOS) bzw. **Android Studio** (für Android)
- Ein kostenloser **Google Books API Key** (über die [Google Cloud Console](https://console.cloud.google.com/))
- Ein kostenloses **Supabase-Projekt** (unter [supabase.com](https://supabase.com)) oder Docker für die lokale Supabase-Instanz

## Setup

### 1. Projekt klonen & Abhängigkeiten installieren

```bash
git clone <repository-url>
cd BookTrace
nvm use
npm install
```

### 2. Supabase einrichten

Die Datenbankstruktur liegt als Migrationen unter `supabase/migrations`.

**Option A – lokal mit Docker (empfohlen zum Entwickeln):**

```bash
npx supabase start
```

Dadurch wird eine lokale Supabase-Instanz (inkl. Postgres, Auth, Storage) gestartet und die Migrationen aus `supabase/migrations` werden automatisch eingespielt. Die dabei ausgegebene lokale `API URL` und der `anon key` werden im nächsten Schritt für `environment.ts` benötigt.

**Option B – gegen ein eigenes Supabase-Cloud-Projekt:**

```bash
npx supabase login
npx supabase link --project-ref <dein-projekt-ref>
npx supabase db push
```

Anschließend die `Project URL` und den `anon`/`publishable` Key aus den Supabase-Projekteinstellungen (API-Bereich) notieren.

Die Storage-Buckets (`covers`, öffentlich; `avatars`, privat) werden über `supabase_old/config.toml` mit angelegt.

### 3. Environment-Variablen konfigurieren

Die Dateien unter `src/environments/` sind aus Sicherheitsgründen in `.gitignore` ausgeschlossen und müssen lokal angelegt werden. Datei `src/environments/environment.ts` erstellen:

```ts
export const environment = {
  production: false,
  supabaseUrl: '<deine Supabase API URL>',
  supabaseKey: '<dein Supabase anon/publishable Key>',
  googleBooksApiKey: '<dein Google Books API Key>',
};
```

Für den Produktionsbuild analog `src/environments/environment.prod.ts` mit `production: true` und den entsprechenden Werten des Produktions-/Cloud-Projekts anlegen.

### 4. App im Browser starten

```bash
ionic serve
# oder
npm start
```

Die App ist danach unter `http://localhost:4200` erreichbar.

### 5. Native App bauen (Capacitor)

```bash
npm run build
npx cap sync
npx cap open ios       # öffnet das Projekt in Xcode
npx cap open android   # öffnet das Projekt in Android Studio
```

Von dort aus kann die App auf einem Simulator/Emulator oder einem angeschlossenen Gerät ausgeführt werden.

## Nützliche Befehle

| Befehl                        | Beschreibung                                                    |
|-------------------------------|-----------------------------------------------------------------|
| `npm start`                   | Startet den lokalen Dev-Server                                  |
| `npm run build`               | Erstellt einen Produktionsbuild in `www/`                       |
| `npm run lint`                | Führt ESLint aus                                                |
| `npm test`                    | Führt Unit-Tests aus                                            |
| `npx supabase start` / `stop` | Startet/stoppt die lokale Supabase-Instanz                      |
| `npx supabase db push`        | Spielt lokale Migrationen in das verlinkte Supabase-Projekt ein |
