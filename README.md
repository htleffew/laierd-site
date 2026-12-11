# laierd-site

Built public static site for `laierd.com` and `www.laierd.com`:
- `/` serves the Laierd studio catalog bundle (`index.html`, `/assets/`).
- `/dead-signal/` serves the Dead Signal title page (`/dead-signal/index.html`, `/dead-signal/assets/`).

## Deploy

Run from repo root:

```powershell
.\deploy\fly\deploy.ps1
```

Targets Fly.io app `laierd-site` (`personal` org, `iad`, `66.241.124.177`, `2a09:8280:1::24b:6223:0`) via Node 22 static server `deploy/fly/server.mjs`.
