# Ledgr

A shared, bilingual (Hindi + English) expense khata for projects such as building a house, a wedding, setting up a shop or a trip. Add expenses, mark them paid or pending, see where the money went, and share a project with family or a contractor.

## Features

- **Projects** with categories matched to their type (construction, renovation, wedding, event, business, trip, other)
- **Timeline** of expenses grouped by day, with paid/pending status, party name and phone, and notes
- **Summary**: total spent, paid vs pending, today's spend, who to pay next, spend by category
- **Hindi and English**: entries are translated automatically, so everyone can read them
- **Sharing**: invite people by Google email as *editor* or *viewer*
- **CSV export and import**: back up one project or all of them, and upload the file again later (rows already in the project are skipped)
- **PDF**: save the timeline, with your current filters, as a printable report
- Works on phones, tablets and desktops

## Tech stack

React 19 · Vite · Tailwind CSS 4 · Motion · Firebase (Auth, Firestore, Hosting)

## Getting started

You need Node.js 20+ and a free [Firebase](https://console.firebase.google.com) project.

1. **Set up Firebase**: create a project, add a *Web app*, turn on **Authentication → Google**, and create a **Firestore** database.
2. **Clone and install**
   ```sh
   git clone https://github.com/sumitkrx/ledgr.git
   cd ledgr
   npm install
   ```
3. **Add your config**: create `.env.local` with your web app's values:
   ```sh
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project
   VITE_FIREBASE_APP_ID=...
   ```
   These values are public by design. Your data is protected by `firestore.rules`, so never put a real secret in a `VITE_` variable.
4. **Run it**
   ```sh
   npm run dev
   ```

## Deploy

```sh
npx firebase login
npx firebase use --add        # pick your own Firebase project
npm run deploy                # builds, then deploys hosting + Firestore rules
```

Use `npm run deploy:rules` or `npm run deploy:hosting` to deploy just one of them.

## CSV format

One row per expense. `description` and `amount` are required; every other column is optional.

```
project,project_type,date,description,amount,category,status,party,phone,note
Ghar,construction,2026-01-15,Cement 50 bags,18500,material,paid,Sharma Traders,9876543210,OPC 53 grade
```

Dates can be `YYYY-MM-DD` or `DD/MM/YYYY`. Status is `paid` or `pending`. Use **Sample CSV** on the home screen to download a template.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with Oxlint |

## Contributing

Issues and pull requests are welcome. Please run `npm run lint` and `npm run build` before opening a PR.

## License

[MIT](LICENSE)
