# syntax=docker/dockerfile:1

FROM node:22-alpine AS web
WORKDIR /src/web

RUN npm install -g pnpm@12.21.0

COPY web/package.json web/pnpm-lock.yaml web/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY web/ ./
RUN pnpm build

FROM golang:1.27-alpine AS api
WORKDIR /src

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api

FROM alpine:3.22
RUN apk add --no-cache ca-certificates tzdata \
    && adduser -D -H -u 10001 app

USER app
WORKDIR /app

COPY --from=api /out/api /usr/local/bin/api
COPY --from=web /src/web/dist /app/web

ENV WEB_DIST_DIR=/app/web

EXPOSE 8080
ENTRYPOINT ["api"]
