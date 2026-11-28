# LUCENT

**Clarity Through Intelligence.**

LUCENT is an institutional management platform for schools and colleges. It brings the main academic and admin tools into one place, with a simple interface and sample records you can use to look around.

## Run it

You’ll need Python installed. From this folder, start a local web server:

```bash
python -m http.server 4173
```

Then open [http://127.0.0.1:4173/index.html](http://127.0.0.1:4173/index.html).

The app uses JavaScript modules, so open it through the local server instead of double-clicking `index.html`.

## What’s in here

- Dashboard, with counts and charts based on the current app data
- Students, admissions, academic years, and academic configuration
- Academic calendar, attendance, exams, and marksheets
- Faculty, staff, payroll, clubs, and societies
- Mail tools, reports, notifications, and institution settings
- A separate set of public information pages in `public/`

Most features are in `js/modules/`. The shared app frame and navigation are in `index.html`, `js/app.js`, and `js/router.js`. Styles live in `css/`.

## Sample data

Use **Load Sample Data** in the top bar to fill the app with fictional records. The app asks before replacing records you’ve already entered. You can reset things by refreshing the page.

## A quick heads-up

This is a front-end prototype. Its records live in memory, so changes don’t survive a refresh. Email and payroll actions are demos too; the app doesn’t send real email or move money. There’s no backend or login system yet.

The app uses the local copies of Chart.js and Lucide in `assets/vendor/`. There’s no install or build step.
