# -------------------------
# Base image để build
# -------------------------
FROM node:22-slim AS build

WORKDIR /app

# Copy file cấu hình trước để tận dụng cache layer
COPY package*.json pnpm-lock.yaml tsconfig*.json ./

# Cài pnpm và deps
RUN npm install -g pnpm
RUN pnpm install

# Copy toàn bộ source
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build source TypeScript
RUN pnpm build

# Giữ lại deps production
RUN pnpm prune --prod

# -------------------------
# Stage deploy
# -------------------------
FROM node:22-slim AS deploy
