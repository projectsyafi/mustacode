# MUSTACODE

A static courseware website with solo games and teacher-hosted party games.

## Host on GitHub Pages

GitHub Pages hosts the frontend files, but it does not provide a realtime server.
To let teachers and students join from different browsers or devices, configure
the Supabase Realtime relay:

1. Create a Supabase project.
2. In `config.js`, set `url` to the project's Project URL and `anonKey` to its
   public anon/publishable key. These values are used in the browser; **never**
   put a `service_role` or secret key here.
3. In the Supabase dashboard, make sure Realtime is enabled and public channel
   access is allowed. Party messages use public Realtime channels named for the
   six-digit code. Anyone who knows a live code can access that party's messages;
   use first names only and don't send sensitive information.
4. Commit and push the site files to GitHub, then enable GitHub Pages for the
   repository. Keep `config.js` alongside `index.html` in the published folder.
5. Open the published site on the teacher's device, create a party, and keep
   that party tab open for the entire game. Share the displayed code with
   students who open the same site on their own devices.

Without Supabase settings in `config.js`, party mode falls back to local browser
messaging and only works in tabs of the same browser.

Party mode has a soft original background tune and interaction sound effects.
Use **Sound on/off** beside Byte in the lower-right corner to mute or enable
them on your device. Sound begins after you create or join a party because
browsers block autoplay. Byte can be clicked for short, page-specific tips.

## Run locally

Open `index.html` directly for solo activities and same-browser party testing.
Cross-device parties need the Supabase settings above and an internet connection.