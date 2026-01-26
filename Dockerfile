FROM node:22-alpine AS builder

RUN npm install -g pnpm

WORKDIR /usr/src/app

COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma/

RUN pnpm install --frozen-lockfile

COPY . .

ENV PRISMA_OUTPUT_DIR=../src/types/prisma
RUN pnpm prisma generate

RUN pnpm run build

FROM node:22-alpine AS runner

WORKDIR /usr/src/app

RUN npm install -g pnpm
COPY .env .

COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/package.json ./package.json
COPY --from=builder /usr/src/app/prisma ./prisma
COPY --from=builder /usr/src/app/.templates ./.templates
COPY --from=builder /usr/src/app/src/prisma/generated/prisma ./src/prisma/generated/prisma



CMD ["node", "dist/src/main.js"]
