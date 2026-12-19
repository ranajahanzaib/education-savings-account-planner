# Privacy

Profiles and expenses remain in browser IndexedDB. Preferences use localStorage. No account or document upload is required. Export and protect backups; browser storage can be cleared. Delete profiles in Settings.

Pending edits are briefly journaled in browser session storage until IndexedDB confirms the write. This protects edits during a refresh. The journal is cleared after the write completes.
