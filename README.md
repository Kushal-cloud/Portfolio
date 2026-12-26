# Kushal Jain · Portfolio

Run from the project folder with Python 3.

    python3 -m http.server 4173 --bind 127.0.0.1 --directory public

Open http://127.0.0.1:4173/ or open public/index.html directly. The site has no build step.

- Edit copy, contact links and project dialogs in public/index.html.
- Layout and motion preferences live in public/style.css. The point animation is in public/art.js. Navigation, filtering and project illustrations are in public/site.js.
- public/Kushal-Jain.pdf is a one-page export of public/resume.html. To refresh it, print the résumé page as A4 with browser headers and footers disabled. Keep phone and registration numbers out of future updates.
- The Inter font and its license are bundled locally.

The main page allows indexing. The standalone résumé keeps its noindex directive. vercel.json targets the public directory. No hosting account is needed for local review.
