# 🥽 VRStream — VR-First Immersive Video Streaming Platform

> The world's first VR-native video streaming platform. Built for Meta Quest, Apple Vision Pro, PlayStation VR2, HTC Vive, and Valve Index.

## 🚀 Quick Start (Local Dev)

### Prerequisites
- Node.js 20+, pnpm 8+, Docker, Go 1.22+, ffprobe (for VR validation)

### 1. Clone & Install
```bash
git clone https://github.com/yourorg/vrstream.git
cd vrstream
pnpm install
```

### 2. Environment
```bash
cp .env.example .env
# Generate RSA keys for JWT:
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
# Copy key contents into .env JWT_PRIVATE_KEY and JWT_PUBLIC_KEY
```

### 3. Start Infrastructure
```bash
pnpm docker:up
# Wait ~30 seconds for all services to be healthy
```

### 4. Database Setup
```bash
pnpm db:migrate
pnpm db:generate
pnpm db:seed
```

### 5. Start All Services
```bash
pnpm dev
```

**Services running:**
| Service | URL |
|---------|-----|
| Web App | http://localhost:3000 |
| API Gateway | http://localhost:8080 |
| Auth Service | http://localhost:3001 |
| Content Service | http://localhost:3003 |
| Upload Service | http://localhost:3004 |
| VR Session Service | ws://localhost:3007 |
| Notification Service | http://localhost:3009 |
| MinIO Console | http://localhost:9001 |
| Adminer (DB) | http://localhost:8081 |
| Redis Commander | http://localhost:8082 |
| Kafka UI | http://localhost:8083 |

## 📁 Project Structure

```
vrstream/
├── apps/
│   └── web/              # Next.js 14 frontend (VR player, all pages)
├── services/
│   ├── auth-service/     # Node.js/Fastify - JWT, OAuth, sessions
│   ├── content-service/  # Node.js/Fastify - videos, channels, feeds
│   ├── upload-service/   # Node.js/Fastify - S3 multipart, transcoding
│   ├── vr-session-service/ # Go - WebSocket VR rooms, avatar sync
│   ├── notification-service/ # Node.js - SSE, push, email alerts
│   └── payment-service/  # Node.js - Stripe subscriptions, tips
├── packages/
│   ├── types/            # Shared TypeScript types
│   └── db/               # Prisma schema + migrations
└── infrastructure/
    ├── docker/           # nginx config, DB init
    ├── helm/             # Kubernetes Helm charts
    └── terraform/        # AWS infrastructure as code
```

## 🥽 VR Requirements

VRStream **only** accepts 360° VR video:
- Format: Equirectangular (2:1), Stereo 360°, Cubemap, VR180
- Minimum resolution: **4K (3840×2160)** for equirectangular
- Spherical metadata must be embedded in the file
- Supported codecs: H.264, H.265 (HEVC)
- Container: MP4, MOV, MKV, WebM

## 🔑 Default Dev Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@vrstream.io | Admin123! |
| Creator | creator@vrstream.io | Creator123! |

## 🏗️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, React 18, Three.js, WebXR API, HLS.js |
| VR Rendering | Three.js SphereGeometry, WebXR Device API |
| Backend | Fastify (Node.js), Go (VR sessions) |
| Database | PostgreSQL 16 (Prisma), Redis 7, Elasticsearch 8 |
| Queue | Apache Kafka |
| Storage | AWS S3 / MinIO (local dev) |
| CDN | Cloudflare / AWS CloudFront |
| Auth | JWT RS256, OAuth2 (Google, Meta, Apple) |
| Payments | Stripe |
| DevOps | Docker, Kubernetes (EKS), Helm, GitHub Actions |

## 🚢 Production Deploy

```bash
# Build all images
docker buildx bake --push

# Deploy to Kubernetes (staging)
helm upgrade --install vrstream-staging ./infrastructure/helm/vrstream \
  -f ./infrastructure/helm/vrstream/values.staging.yaml \
  --set global.imageTag=$(git rev-parse HEAD)

# Deploy to production
helm upgrade --install vrstream-prod ./infrastructure/helm/vrstream \
  -f ./infrastructure/helm/vrstream/values.prod.yaml \
  --set global.imageTag=$(git rev-parse HEAD) \
  --atomic --timeout 15m
```

## 📖 API Documentation

Base URL: `https://api.vrstream.io/v1`

Key endpoints:
- `POST /auth/register` — Create account
- `POST /auth/login` — Sign in, get JWT
- `GET /feed/home` — Personalized VR feed
- `GET /feed/trending` — Trending content
- `GET /videos/:id/stream` — Get signed HLS URL
- `POST /upload/initiate` — Start VR video upload
- `POST /vr-rooms` — Create watch-together room
- `WS /vr-rooms/:id/ws` — Join VR room WebSocket

## 📄 License

MIT License — See LICENSE file for details.
