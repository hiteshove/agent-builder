# syntax=docker/dockerfile:1

# ---------- Builder ----------
FROM node:20-slim AS builder
WORKDIR /app
ENV NPM_CONFIG_STRICT_SSL=false
ENV NODE_TLS_REJECT_UNAUTHORIZED=0

# Install OS deps needed by Prisma binaries and TLS trust
RUN apt-get update && apt-get install -y openssl libc6 ca-certificates && update-ca-certificates && rm -rf /var/lib/apt/lists/*

# Install deps
COPY package*.json ./
RUN npm ci --no-audit --no-fund || (npm cache clean --force && npm install --no-audit --no-fund)

# Prisma generate (use local binary; avoid registry fetch during build)
COPY prisma ./prisma
RUN node -e "process.exit(require('fs').existsSync('./node_modules/.bin/prisma') ? 0 : 1)"
RUN ./node_modules/.bin/prisma generate

# Copy source and build
COPY tsconfig*.json ./
COPY src ./src
RUN npm run build

# ---------- Runner ----------
FROM node:20-slim AS runner
WORKDIR /app
ENV NPM_CONFIG_STRICT_SSL=false
ENV NODE_TLS_REJECT_UNAUTHORIZED=0

# Install OS deps needed by Prisma binaries and TLS trust
RUN apt-get update && apt-get install -y openssl libc6 ca-certificates && update-ca-certificates && rm -rf /var/lib/apt/lists/*

# Copy only the necessary files
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY prisma ./prisma

EXPOSE 8000

# Ensure Prisma can find the schema at runtime for migrate deploy
CMD sh -c "npx prisma migrate deploy && node dist/main.js"


