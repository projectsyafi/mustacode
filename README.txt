MUSTACODE - Build 1
===================
Open index.html in a browser (Chrome / Edge / Firefox). Files: index.html,
style.css, app.js, and config.js. Fonts and Supabase Realtime load online.

Cross-device party setup for GitHub Pages
-----------------------------------------
GitHub Pages only hosts the frontend. To connect teachers and students across
devices, create a Supabase project and configure config.js with its Project URL
and public anon/publishable key. Never put a service_role or secret key in
config.js. Enable Realtime and allow public channel access in the Supabase
dashboard.

Commit and push the site files to GitHub, enable GitHub Pages, then open the
published site on the teacher's device. Keep the teacher's party tab open for
the entire game and share its code. Students can join from the same site in
another browser/device. Party traffic uses public Realtime channels; anyone
with a live code may access its messages, so use first names only and do not
send sensitive information.

Party mode plays a soft original background tune and interaction sound effects.
Use Sound on/off beside Byte in the lower-right corner to mute or enable sounds
on your device. Sound starts after you create or join a party because browsers
block autoplay. Click Byte for short, page-specific tips.

Without Supabase configuration, party mode falls back to BroadcastChannel and
localStorage and only works in tabs of the same browser:
  1. Tab 1: Party Mode > Create party > "+ Add 5 demo students" (optional) > Start.
  2. Tab 2: Party Mode > Join party > enter the 6-digit code + a name.
