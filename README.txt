TRUENAT MTB SITE PERFORMANCE WEBSITE
=====================================

CONTENTS
- index.html: website entry point
- styles.css: responsive desktop and mobile design
- app.js: CSV/Excel processing and reporting logic
- manifest.webmanifest + sw.js: installable PWA support
- assets/icon.svg: app icon

FEATURES
- Upload AllTests CSV, XLS or XLSX files
- Filter Profile_id = MTB
- Total MTB tests and unique Lab_name count
- Valid, Invalid, Error, Indeterminate and other statuses
- Detected / Not Detected and MTB detection rate
- Site-wise counts, valid-test rate and detection rate
- Search labs and export a site-wise CSV report
- Mobile-responsive layout and installable PWA support

CALCULATION RULES
- MTB detection rate = Detected / Valid MTB tests * 100
- Valid-test rate = Valid / Total MTB tests * 100
- Error = Test_status values beginning with "Error"
- Ct1, Ct2 and Ct3 are not used.

PRIVACY
The uploaded report is read in the browser. The app does not send report data to a backend or store it on a server. Excel parsing uses the SheetJS library loaded from jsDelivr CDN. CSV parsing is built in and does not require that library.

PUBLISH THE WEBSITE FOR FREE (GITHUB PAGES)
1. Sign in to GitHub and create a new public repository, e.g. truenat-mtb-dashboard.
2. Upload all files and folders from this package into the repository root.
3. Open repository Settings > Pages.
4. Under Build and deployment, choose "Deploy from a branch".
5. Select branch "main" and folder "/ (root)", then Save.
6. Wait for GitHub Pages to publish the site. Open the published URL.
7. On Android Chrome, open the website menu and choose "Add to Home screen" or "Install app".

You can also deploy this folder to Netlify or another static hosting provider. Use HTTPS for installable PWA features.

IMPORTANT
- This package is a deploy-ready static website, not a hosted live URL.
- XLS/XLSX parsing requires internet access to load SheetJS from its CDN.
- CSV uploads use the built-in parser.
- Verify the report columns match exactly: Lab_name, Profile_id, Test_status, Test_result.
