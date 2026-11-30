# Moldrivo

Moldrivo is a software agency based in Karachi, Pakistan, working worldwide. The site presents its AI engineering, web and mobile development, and design services, with a filterable portfolio, team profiles, and project inquiries.

## Website preview

![Moldrivo desktop homepage with a black-and-lime palette, left-aligned headline, and skeletal runner](docs/screenshots/home-desktop.png)

[Mobile homepage screenshot](docs/screenshots/home-mobile.png)

## Run locally

Use Node.js 24 and npm.

```sh
npm ci --ignore-scripts
npm start
```

Open [http://localhost:3000](http://localhost:3000/). The SQLite dependency ships prebuilt binaries for supported targets. Install with scripts enabled and a native build toolchain when a prebuilt binary is unavailable.

The frontend uses HTML, CSS, and vanilla JavaScript. Express serves the six pages and the contact, newsletter, and Gemini proxy endpoints. Contact inquiries and newsletter subscriptions are stored in `data/moldrivo.db`.

Copy `.env.example` to an ignored `.env` file for local provider configuration. Store production secrets in the hosting provider’s secret settings. Use a Gemini key and an enabled model for chat. Configure the SMTP variables only on a host that supports outbound SMTP. Contact and newsletter submissions write to SQLite with SMTP disabled.

## Hosting

Use one Node.js service with `npm start` and attach persistent writable storage at the application’s `data/` directory. Keep the volume attached across deployments so the SQLite database and its write-ahead log stay together. Set `NODE_ENV=production`, bind the service to the provider’s port, and use `/api/health` for startup checks.

Railway Free is a possible initial host for low traffic. Mount its persistent volume at `/app/data` for the standard Railpack workspace and generate a Railway service domain. The plan suspends service when its usage allowance runs out. Outbound SMTP requires a different host or an eligible paid plan. [Railway Free](https://docs.railway.com/pricing/free-plan) · [Persistent volumes](https://docs.railway.com/volumes/reference) · [SMTP restrictions](https://docs.railway.com/networking/outbound-networking)

## Credits

This site builds on the [original Moldrivo website](https://github.com/affan609-bot/moldrivo-portfolio). The project captures come from the [MOIZ_AI portfolio artwork](https://github.com/MoizAi8/my_portfolio/tree/main/public/artwork).
