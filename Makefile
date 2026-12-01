SHELL := /bin/bash

DATABASE_URL ?= postgres://postgres:postgres@localhost:5432/snippet?sslmode=disable
MIGRATE ?= migrate

.PHONY: help run build test test-race vet fmt db-up db-down migrate-up migrate-down docker-up docker-down web-dev

help:
	@echo "snip. — development targets"
	@echo ""
	@echo "  make db-up         start PostgreSQL 16 (docker compose)"
	@echo "  make migrate-up    apply migrations (requires golang-migrate)"
	@echo "  make seed          load demo users/snippets/tags"
	@echo "  make run           run the API on :8080"
	@echo "  make test          run Go tests"
	@echo "  make build         build ./bin/api"
	@echo "  make docker-up     run postgres + migrations + api via compose"
	@echo "  make web-dev       run the Vite frontend"

run:
	go run ./cmd/api

build:
	mkdir -p bin
	go build -trimpath -o bin/api ./cmd/api

test:
	go test ./...

test-race:
	go test -race ./...

vet:
	go vet ./...

fmt:
	gofmt -w cmd internal

db-up:
	docker compose up -d postgres

db-down:
	docker compose down

migrate-up:
	$(MIGRATE) -path migrations -database "$(DATABASE_URL)" up

seed:
	psql "$(DATABASE_URL)" -v ON_ERROR_STOP=1 -f scripts/seed.sql

migrate-down:
	$(MIGRATE) -path migrations -database "$(DATABASE_URL)" down 1

docker-up:
	docker compose up --build -d

docker-down:
	docker compose down

web-dev:
	cd web && pnpm dev
