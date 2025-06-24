# 📚 NIT-JSR Hub

> Your all-in-one digital companion for NIT Jamshedpur students. Built for scale, speed, and modular growth.

---

## 🚀 Overview

**NIT-JSR Hub** is a modular, plugin-based platform designed to unify critical student services at NIT Jamshedpur — including attendance tracking, campus marketplace, real-time & anonymous messaging, AI-powered chat commands, and more.

Built for students, by students. Built to scale.

---

## 🧩 Modular Architecture

The project follows a **monorepo-first, plugin-style** architecture. Each core feature exists as a separate module under `/apps/<feature>`, with full isolation of routes, DB models, and UI.

├── apps/
│ ├── attendance/
│ ├── chat/
│ ├── anonymous/
│ ├── marketplace/
│ ├── video/
│ └── ai-bot/
├── lib/
│ ├── db/
│ ├── socket/
│ ├── auth/
│ └── utils/
└── drizzle.config.ts


---

## 🎯 Core Features

### 📊 Attendance Dashboard
- Real-time subject-wise % updates
- Historical tracking (charts & trends)
- AI-powered prediction engine

### 🛒 Campus Marketplace
- Post / browse listings for books, notes, gadgets
- Filter by category, rating, seller
- Personal inventory management

### 💬 Chat & Anonymous Messaging
- Real-time 1:1 and group chat via Socket.IO
- Reconnects, secure channels
- Anonymous inbox with accept/reject threads

### 🤖 AI Assistant Commands
- Use `@bot` to:
  - Summarize chat threads
  - Fetch announcements
  - Generate quick study tips

### 🎥 Video Chat Rooms
- WebRTC-based rooms
- Schedule, record, rejoin past meetings

---

## ⚙️ Tech Stack

| Layer             | Tech/Service                   | Why                                |
|------------------|--------------------------------|-------------------------------------|
| Framework         | Next.js (App Router)          | File routing, SSR/ISR, modular UI   |
| Language          | TypeScript                    | Type safety, autocompletion         |
| Styling           | Tailwind CSS, Shadcn/ui       | Rapid dev, accessible components    |
| Animation         | Framer Motion                 | Smooth, modern UI transitions       |
| Database          | PostgreSQL (via Supabase)     | ACID, relational, JSONB             |
| ORM               | Drizzle                       | SQL-centric, zero runtime           |
| Realtime          | Socket.IO + Redis (Fly.io)    | Real-time chat, pub-sub scaling     |
| Auth & Storage    | Supabase                      | Integrated auth, free tier          |
| Caching           | Redis (Upstash)               | Leaderboards, hot query caching     |
| Deployment        | Vercel                        | Serverless, global CDN              |
| Logs & Monitoring | Sentry, Logflare              | Error tracing, logs, observability  |

---

## 🗺 Migration Roadmap

> From legacy Mongo + Prisma + Pusher → Supabase + Drizzle + Socket.IO

1. **Inventory & Modeling**
   - Audit old schemas
   - Draft new Postgres/Drizzle schema

2. **DB Cutover**
   - Provision Supabase
   - ETL: Migrate Mongo → Postgres
   - Wire Supabase Auth

3. **Realtime Swap**
   - Set up Socket.IO server + Redis
   - Replace Pusher calls

4. **Integration & Testing**
   - Rewrite API routes using Drizzle
   - E2E flow tests (auth, chat, CRUD)

5. **Optimization & Launch**
   - Redis caching
   - Health pings
   - Vercel ISR config

---

## 🛡️ Operational Notes

- **WebSockets** hosted on always-on Fly.io VM (no cold start)
- **Supabase DB** stays live unless idle > 7 days (pinged regularly)
- **Scaling** ready with socket.io-redis and horizontal instances
- **Logs** via Sentry (errors) and Logflare (server logs)

---

## 👥 Team & Credits

Built by the developers of NIT JSR with ❤️  
- Modular design: @you
- Backend infra: @you
- Frontend UI/UX: @you
- Realtime + AI: @you

---

## 📌 License

MIT — open-source for any university or student community to adapt.

---

## 🧭 Getting Started

```bash
# 1. Clone the repo
git clone https://github.com/your-username/nitjsr-hub.git

# 2. Install dependencies
pnpm install

# 3. Set up .env.local
cp .env.example .env.local

# 4. Start dev server
pnpm dev

