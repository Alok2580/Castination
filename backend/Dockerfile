# syntax=docker/dockerfile:1

# Use a small Node.js base image compatible with Prisma
FROM node:20-alpine AS base

ENV NODE_ENV=production
WORKDIR /usr/src/app

# Install minimal system deps often required by Prisma on Alpine
RUN apk add --no-cache openssl libc6-compat

# Install dependencies first (better layer caching)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy Prisma schema/migrations and generate client (no DB needed)
COPY prisma ./prisma
# Provide a build-time DATABASE_URL so `prisma generate` can parse the schema
ENV DATABASE_URL=${DATABASE_URL}
RUN npx prisma generate

# Copy application source
COPY . .

# Expose API port
EXPOSE 3000

# Apply migrations on startup, then launch the server
CMD ["sh", "-c", "npx prisma migrate deploy && node index.js"]
