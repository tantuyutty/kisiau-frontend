FROM node:26-bookworm-slim AS build

WORKDIR /app
ENV HUSKY=0

RUN npm install --global pnpm@12.23.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build-only && pnpm exec vue-tsc --noEmit -p tsconfig.app.json

FROM caddy:2-alpine

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/ /srv/
EXPOSE 8080
