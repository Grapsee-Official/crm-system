# CRM System

A full-stack Customer Relationship Management platform built with React, Express.js, PostgreSQL, and Redis.

![CRM System](https://img.shields.io/badge/Stack-React%20%7C%20Express%20%7C%20PostgreSQL%20%7C%20Redis-6366f1)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

- **Contact Management** — Full CRUD with search, filtering, pagination, and status tracking
- **Sales Pipeline** — Kanban-style board with 6 deal stages and probability tracking
- **Email Integration** — Compose and send emails with templates, linked to contacts
- **Dashboard** — Revenue charts, pipeline overview, and key sales metrics
- **Authentication** — JWT-based auth with Redis token blacklisting and rate limiting
- **Role-based Access** — Admin, Manager, and Agent roles with permission guards
- **Redis Caching** — Intelligent cache invalidation for fast API responses
- **Responsive UI** — Mobile-first design with collapsible sidebar

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, TailwindCSS |
| State | Zustand, TanStack Query |
| Charts | Recharts |
| Backend | Node.js, Express.js |
| Database | PostgreSQL 16 |
| Cache | Redis 7 |
| Auth | JWT + bcryptjs |
| Email | Nodemailer |
| Container | Docker + Docker Compose |

## 🚀 Quick Start

### Option 1: Docker (Recommended)

```bash
# Clone the repo
git clone https://github.com/yourusername/crm-system.git
cd crm-system

# Start all services
docker-compose up -d

# Run migrations + seed data
docker exec crm_backend node src/migrations/run.js
docker exec crm_backend node src/migrations/seed.js
```

Visit: **http://localhost:5173**

### Option 2: Local Development

**Prerequisites:** Node.js 18+, PostgreSQL 14+, Redis 6+

```bash
# Install all dependencies
npm run install:all

# Set up backend environment
cp backend/.env.example backend/.env
# Edit backend/.env with your DB and Redis credentials

# Run database migrations
npm run db:migrate

# Seed with sample data
npm run db:seed

# Start both servers
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

## 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@crm.com | admin123 |
| Agent | jane@crm.com | agent123 |

## 📁 Project Structure

```
crm-system/
├── backend/
│   ├── src/
│   │   ├── config/          # Database & Redis connections
│   │   ├── controllers/     # Route handlers (auth, contacts, deals, email)
│   │   ├── middleware/      # JWT auth, error handling
│   │   ├── migrations/      # DB schema & seed data
│   │   └── routes/          # Express router
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Route-level pages
│   │   ├── store/           # Zustand state
│   │   ├── types/           # TypeScript definitions
│   │   └── utils/           # API client, helpers
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── README.md
```

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login |
| POST | /api/auth/register | Register |
| POST | /api/auth/logout | Logout (invalidates JWT) |
| GET | /api/auth/me | Get current user |
| PUT | /api/auth/profile | Update profile |

### Contacts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/contacts | List contacts (paginated) |
| GET | /api/contacts/:id | Get contact with activities & deals |
| POST | /api/contacts | Create contact |
| PUT | /api/contacts/:id | Update contact |
| DELETE | /api/contacts/:id | Delete contact (admin/manager) |

### Deals / Pipeline
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/pipeline/board | Kanban board data |
| GET | /api/deals | List deals (paginated) |
| POST | /api/deals | Create deal |
| PUT | /api/deals/:id | Update deal / move stage |
| DELETE | /api/deals/:id | Delete deal |
| GET | /api/dashboard/stats | Dashboard statistics |

### Email
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/emails | Email history |
| POST | /api/emails/send | Send email |
| POST | /api/emails/draft | Save draft |
| GET | /api/emails/templates | Email templates |

## ⚙️ Environment Variables

```env
# Server
PORT=5000
NODE_ENV=development

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=crm_db
DB_USER=postgres
DB_PASSWORD=your_password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password
```

## 🏗️ Architecture Highlights

- **Redis caching** on all list/GET endpoints with pattern-based invalidation on mutations
- **JWT blacklisting** via Redis for secure logout
- **Rate limiting** — 200 req/15min globally, 10 req/15min on auth routes
- **Optimistic pagination** with total count via PostgreSQL window functions
- **PostgreSQL triggers** for automatic `updated_at` timestamps
- **Role-based authorization** middleware with route-level guards

## 📄 License

MIT
