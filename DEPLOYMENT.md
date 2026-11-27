# Zero-Budget Deployment Analysis & Setup Guide

## 1. Free Cloud Hosting Reality Check (500 Simultaneous Students)

| Layer | Free-Tier Options | Free-Tier Limitations | Can It Handle 500 Concurrent Students? |
|---|---|---|---|
| **React Frontend** | Vercel, Netlify, Cloudflare Pages | Static CDN; generous bandwidth (100GB+/mo on free tiers) | **Yes** — static assets are cached on CDN edges. |
| **FastAPI Backend** | Render Free, Koyeb Free, Fly.io | 512MB RAM, shared 0.1–0.5 vCPU, sleeps after 15 min inactivity (30–60s cold starts), strict request/memory limits | **No** — 500 concurrent users will cause CPU throttling, OOM kills, or timeouts during exam start/submit spikes. |
| **MySQL Database** | Aiven Free, FreeSQLDatabase, TiDB Cloud Starter | Low concurrent connection limits (often 5–50 connections), limited IOPS and storage | **No** — 500 students auto-saving answers will exhaust free-tier DB connection limits. |

**Honest Conclusion:** Zero-dollar cloud PaaS free tiers **cannot reliably sustain 500 simultaneous students** in a live timed examination.

---

## 2. Practical Zero-Cost Solution: Local / Campus LAN Server

If you are conducting an exam in a college lab, campus Wi-Fi, or local network, hosting on a single local machine (8–16 GB RAM, 4+ CPU cores) costs **$0** and avoids cloud cold starts and connection caps:

1. **MySQL 8.0 Tuning (`my.ini`):**
   - `max_connections = 300`
   - `innodb_buffer_pool_size = 2G`
2. **Backend (Multi-worker Uvicorn / Gunicorn):**
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
   ```
3. **Frontend (Static Production Build):**
   ```bash
   cd frontend
   npm run build
   ```
   Serve `frontend/dist` via Nginx (or Caddy) on port `80` / `443`, proxying `/api/*` to `http://127.0.0.1:8000`.

---

## 3. Low-Risk Free Cloud Option (For Small Batches / Demos Only)

If you only need to demo the app online for a few users (not 500 concurrent):
- **Frontend:** Cloudflare Pages / Vercel (connect Git repo, build `npm run build`, output `dist`, set `VITE_API_BASE_URL` to your backend URL).
- **Backend:** Render Free Web Service (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
- **Database:** Aiven Free MySQL (copy host, port, user, password, DB name into Render environment variables).
