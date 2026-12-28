# Multi-stage Dockerfile for HEMO LINK AI Rust Backend (Phase 1+)
# Supports both `docker build --target test` and runtime serving on port 8080.

FROM rust:1-bookworm AS builder
WORKDIR /app

COPY Cargo.toml ./
COPY src ./src
COPY tests ./tests

RUN cargo build --release --locked 2>/dev/null || cargo build --release

FROM builder AS test
RUN cargo test --release

FROM debian:bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=builder /app/target/release/hemolink-backend /usr/local/bin/hemolink-backend

ENV HOST=0.0.0.0
ENV PORT=8080
EXPOSE 8080

CMD ["hemolink-backend"]
