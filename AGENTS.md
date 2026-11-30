# Personal learning app
- Standalone 하루한자 app: only deploy to GitHub `minjaedy/haru-kanji` and its Pages site.
- User explicitly chose device-local independent progress for sharing. Do not reintroduce Firebase, Cloudflare, connection links or account login without a new request. Never use company credentials.
- Keep the `haru-kanji-sync-v1` storage key and card IDs stable. Preserve legacy pending work when migrating. Backups must contain no connection secrets.
- Before publishing run `npm test` and `npm run build`; inspect mobile and desktop UI when changing layout. Respect prefers-reduced-motion.
- Preserve licensed data notices. All source items have Korean meanings; JLPT levels are community classifications, not official exam inventories. Do not claim every rare N1 character has a word example.
