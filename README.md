# BookTrace

BookTrace ist eine mobile App (Ionic/Angular + Capacitor) zum Erfassen und Verwalten der eigenen Bibliothek, mit Supabase als Backend (Auth, Postgres, Storage) und der Google Books API für Buchdaten/Cover.

## Voraussetzungen

- **Node.js 24** (Version steht in `.nvmrc`), z. B. per [nvm](https://github.com/nvm-sh/nvm): `nvm use`
- **npm** (kommt mit Node)
- Nur für Variante A zusätzlich:
  - **Docker Desktop** (für die lokale Supabase-Instanz)
  - Ein kostenloser **Google Books API Key** ([Google Cloud Console](https://console.cloud.google.com/) -> „Books API" aktivieren -> API-Key erstellen) [Docs](https://developers.google.com/books/docs/v1/using)
- Für einen nativen Build zusätzlich:
  - **iOS:** Xcode (nur macOS)
  - **Android:** Android Studio mit installiertem SDK

Alle CLIs (`ionic`, `supabase`) werden ausschließlich über `npx` aus den `devDependencies` aufgerufen, siehe `npm install` unten, daher ist keine globale Installation nötig.

## 1. Projekt vorbereiten

```bash
cd BookTrace
nvm use
npm install
```

## 2. Backend einrichten

### Variante A: Eigene lokale Supabase-Instanz

1. Lokale Supabase-Instanz starten (Docker muss dafür laufen):

    ```bash
    npx supabase start
    ```

   Migrationen aus `supabase/migrations` sowie die Storage-Buckets aus `supabase/config.toml` werden dabei automatisch angelegt. Die Ausgabe enthält u. a. `API URL` und `anon key`. Diese werden für `environment.ts` gebraucht (Schritt 3).


2. Google Books API Key als lokalen Secret für die Edge Function hinterlegen. Dazu die Datei `supabase/.env` anlegen:

    ```bash
    cp ./supabase/.env.example ./supabase/.env
    ```

   Anschließend den API-Key dort hinterlegen:

    ```
    GOOGLE_BOOKS_API_KEY=<Google Books API Key>
    ```

   Falls Supabase bereits läuft, einmal neu starten, damit die Edge Function die Variable lädt:

    ```bash
    npx supabase stop
    npx supabase start
    ```

3. `src/environments/environment.ts` anlegen:

    ```bash
    cp ./src/environments/environment.example.ts ./src/environments/environment.ts
    ```

   Supabase-URL und Anon-Key dort hinterlegen:

    ```ts
    export const environment = {
       production: false,
       supabaseUrl: '<API URL aus Schritt 1, z.B. http://127.0.0.1:54321>',
       supabaseKey: '<anon key aus Schritt 1>',
    };
    ```

4. Status jederzeit prüfbar mit:
    ```bash
       npx supabase status
    ```
   Zeigt API-URL, Studio-URL (`http://127.0.0.1:54323`, zum Ansehen der Datenbank/Storage) und die Keys nochmal an, falls sie aus dem Terminal-Verlauf verloren gegangen sind.

### Variante B: Meine Online-Supabase-Instanz nutzen

`src/environments/environment.ts` anlegen:

```bash
cp ./src/environments/environment.example.ts ./src/environments/environment.ts
```

Supabase-URL und Anon-Key dort hinterlegen:

```ts
export const environment = {
  production: false,
  supabaseUrl: '<von mir bereitgestellte Supabase Project URL>',
  supabaseKey: '<von mir bereitgestellter anon/publishable Key>',
};
```

## 3. App starten

### Web

```bash
npx ionic serve
```

### iOS

```bash
npx ionic cap run ios
```

### Android

```bash
npx ionic cap run android
```

## 4. Einloggen

Login und Registrierung sind mit Test-Daten vorausgefüllt:

- **E-Mail:** `max.mustermann@example.com`
- **Passwort:** `Test1234`

Bei **Variante B** ist der Account bereits vorhanden. Bei **Variante A** existiert dieser Account noch nicht, dieser muss zuerst erstellt werden. Dazu zum "Registrieren" navigieren und den Benutzer anlegen (Formular ist bereits ausgefüllt).

## Weitere nützliche Befehle

| Befehl                         | Beschreibung                                                          |
|--------------------------------|-----------------------------------------------------------------------|
| `npm start`                    | Startet den lokalen Dev-Server                                        |
| `npm run build`                | Erstellt einen Produktionsbuild in `www/`                             |
| `npm run lint`                 | Führt ESLint aus                                                      |
| `npx supabase start` / `stop`  | Startet/stoppt die lokale Supabase-Instanz (nur Variante A)           |
| `npx supabase status`          | Zeigt URLs und Keys der laufenden lokalen Instanz                     |
| `npx supabase db reset`        | Baut die lokale Datenbank aus den Migrationen neu auf (Testdaten weg) |
| `npx cap sync`                 | Synchronisiert Web-Build und Plugins mit den nativen Projekten        |
| `npx cap open ios` / `android` | Öffnet das native Projekt direkt in Xcode / Android Studio            |
