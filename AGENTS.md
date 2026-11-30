# Personal learning app
- This is the standalone 하루한자 app. Do not modify CAD Math or reuse its data, connection key, Firebase project or Cloudflare Worker.
- Deploy only to GitHub `minjaedy/haru-kanji`, Firebase `haru-kanji-minjaedy`, Cloudflare `haru-kanji-service`.
- Cloudflare identity must be `kmj843337@gmail.com` with account `06bada574d14a5e1d912f35b4645f695`; never use company credentials or the default Wrangler profile. Use the guarded personal deployment script.
- All keys and service-account credentials stay outside Git under `.codex/private/haru-kanji`. Do not put a personal connection link in public files or logs.
- Keep direct RTDB access denied, including after initial setup. Learning data has no expiry; transient device sequence markers prevent duplicate saves.
- Before publishing, run `npm test` and `npm run build`. Verify cloud authorization, offline save and a second device connection after sync changes.
- Preserve licensed data notices and distinguish Korean core content from English-only reference data. JLPT levels are community classifications, not official exam inventories.
