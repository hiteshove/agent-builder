# Multi-stage build for NextJS application
FROM node:18-slim AS base
ENV NPM_CONFIG_STRICT_SSL=false
ENV NODE_TLS_REJECT_UNAUTHORIZED=0

# Install dependencies for native modules and health check tools
RUN apt-get update && apt-get install -y wget libc6 && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Dependencies stage
FROM base AS deps
# Copy package files
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund || (npm cache clean --force && npm install --omit=dev --no-audit --no-fund)

# Development dependencies stage
FROM base AS deps-dev  
COPY package*.json ./
RUN npm ci --include=dev --no-audit --no-fund || (npm cache clean --force && npm install --include=dev --no-audit --no-fund)
RUN test -x ./node_modules/.bin/typed-scss-modules

# Builder stage
FROM deps-dev AS builder
WORKDIR /app

# Copy source code
COPY . .

# Generate SCSS types if the script exists
RUN npm run scss:types:build || echo "SCSS types build script not found, skipping..."

# Build-time environment variables
# These need to be passed as build args from docker-compose
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXTAUTH_URL
ARG NEXTAUTH_SECRET
ARG AZURE_AD_CLIENT_ID
ARG AZURE_AD_CLIENT_SECRET
ARG AZURE_AD_TENANT_ID
ARG AZURE_AD_CALLBACK_URL
ARG AI_SERVICE_URL

# Set environment variables for build
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXTAUTH_URL=$NEXTAUTH_URL
ENV NEXTAUTH_SECRET=$NEXTAUTH_SECRET
ENV AZURE_AD_CLIENT_ID=$AZURE_AD_CLIENT_ID
ENV AZURE_AD_CLIENT_SECRET=$AZURE_AD_CLIENT_SECRET
ENV AZURE_AD_TENANT_ID=$AZURE_AD_TENANT_ID
ENV AZURE_AD_CALLBACK_URL=$AZURE_AD_CALLBACK_URL
ENV AI_SERVICE_URL=$AI_SERVICE_URL
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED 1

# Build the application
RUN npm run build

# Production stage
FROM base AS runner
WORKDIR /app


# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy public assets
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

# Expose port
EXPOSE 3000


# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000 || exit 1

# Start the application
CMD ["node", "server.js"]
