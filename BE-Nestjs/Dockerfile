# syntax=docker/dockerfile:1

# ---------- Builder ----------
FROM node:20-slim AS builder
WORKDIR /app

# Install OS deps needed by Prisma binaries
RUN apt-get update && apt-get install -y openssl libc6 && rm -rf /var/lib/apt/lists/*

# Install deps
COPY package*.json ./
RUN npm ci

# Prisma generate
COPY prisma ./prisma
RUN npx prisma generate

# Copy source and build
COPY tsconfig*.json ./
COPY src ./src
RUN npm run build

# ---------- Runner ----------
FROM node:20-slim AS runner
WORKDIR /app

# Install OS deps needed by Prisma binaries
RUN apt-get update && apt-get install -y openssl libc6 && rm -rf /var/lib/apt/lists/*

# Copy only the necessary files
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY prisma ./prisma

EXPOSE 8000

# Generate Prisma client and run migrations before starting the app
RUN npx prisma generate

# Ensure Prisma can find the schema at runtime for migrate deploy
CMD sh -c "npx prisma migrate deploy && node dist/main.js"


