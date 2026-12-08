# VDYUT EV Charging Stations (`evcsweb`)

Public read-only EV charging station finder built on the VDYUT OCPI 2.2.1 map feed (`https://vdyut.in/map-feed`).

## Stack

- **React 19 + TypeScript + Vite**
- **Tailwind CSS v4 + shadcn/ui** (`base-nova` neutral theme) + **Lucide icons**
- **TanStack Query** (`@tanstack/react-query`) + **Axios**
- **React Leaflet + OpenStreetMap** (custom inline SVG `L.divIcon` markers)

## Local Development

```bash
npm install
npm run dev
```

Optional environment configuration (see `.env.example`):

```env
VITE_OCPI_BASE_URL=/api/ocpi
```

### Why the Vite Dev Proxy Exists (CORS)

`https://api.vdyut.in/ocpi/2.2.1` does not return `Access-Control-Allow-Origin` or `Access-Control-Expose-Headers` headers to browser origins. During local development, `vite.config.ts` proxies `/api/ocpi/*` to `https://api.vdyut.in/ocpi/2.2.1` so browser requests stay same-origin and avoid CORS errors.

## Production Deployment

Because this is a static client-side SPA, one of the following is required in production:

1. **Same-origin reverse proxy (recommended):** Serve the built `dist/` bundle and proxy `/api/ocpi/*` to `https://api.vdyut.in/ocpi/2.2.1/` from the same origin (e.g. Nginx, Cloudflare Worker, or Vercel/Netlify rewrites).
2. **Direct API CORS configuration:** If pointing `VITE_OCPI_BASE_URL` directly at `https://api.vdyut.in/ocpi/2.2.1`, the API server must send:
   - `Access-Control-Allow-Origin: <your-origin>`
   - `Access-Control-Expose-Headers: Link, X-Total-Count, X-Limit` (required so client pagination can read the `Link: <...>; rel="next"` header)

## Scripts

- `npm run dev` — Start Vite dev server with OCPI proxy
- `npm run build` — Type-check (`tsc -b`) and build production bundle (`vite build`)
- `npm run lint` — Run `oxlint`
