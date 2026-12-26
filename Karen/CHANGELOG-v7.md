# Eliza v7

- Removed the duplicate small Eliza illustration from the private panel; the large temporary showcase remains.
- Reduced the large showcase dimensions, especially on desktop and mobile, to avoid the oversized Details expression.
- Added a visible `Cerrar sesión privada de Eliza` control that clears the private-panel unlock state and exits any remote visit.
- Added a required visitor-name prompt before Firebase presence is registered. The name is remembered in localStorage and prefilled on the next visit, but can be edited each time the invitation is opened.
- Firebase presence records now include `name`; the live session list displays the visitor's chosen name and current section.
- Updated Firebase setup instructions and cache-busting versions to v7.
- Kept `firebase-config.js` unchanged.
