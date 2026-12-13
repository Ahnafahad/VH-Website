Paste everything below the line into Claude Code on your PC, opened in `D:\VH Website\vh-website`.

---

I need aggregated LMS usage data for a dashboard redesign. Another Claude session (in the cloud) wrote the script and needs its output. Please do this:

1. Fetch the cloud session's branch and get the script without switching branches:
   ```
   git fetch origin claude/intelligent-hopper-y64793
   git show origin/claude/intelligent-hopper-y64793:design-lab/lms/usage/pull-usage.mjs > "$TEMP/pull-usage.mjs"
   ```
   (In PowerShell, use `$env:TEMP`.) Read the script before you run it. It must only run SELECT queries and write one JSON file. If it does anything else, stop and tell me.

2. Run it from the `vh-website` folder, with the usual Turso TLS workaround. It reads `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` from `.env.local`:
   ```
   mkdir -p design-lab/lms/usage
   NODE_EXTRA_CA_CERTS="../win-roots.pem" node "$TEMP/pull-usage.mjs" 90
   ```
   It writes `design-lab/lms/usage/usage.json`. If a query fails because a column or table is missing, fix only that query (keep it aggregated), run it again, and tell me what you changed.

3. Check the JSON for privacy before sharing it. It must contain only counts, medians, roles, device types, hours and paths where ids are replaced by `[id]`. It must contain no names, emails, user ids, phone numbers, free text or tokens. If it has any, remove them and tell me.

4. Give me the result in ONE of these ways:
   - **Preferred:** print the whole `usage.json` in your reply so I can paste it to the cloud session.
   - Or, if it is too long: show me the file path and its size, and I will attach the file.

Do not commit or push anything. Do not change any other file.
