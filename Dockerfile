# RIHLA: Next.js static export served by the FastAPI app.

# 1. Build the web front end.
FROM node:24-slim AS web
WORKDIR /app
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web ./web
RUN npm run build

# 2. Python API with the built site.
FROM python:3.14-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 RIHLA_DB=/tmp/rihla.sqlite
COPY requirements-server.txt ./
RUN pip install --no-cache-dir -r requirements-server.txt
COPY api ./api
COPY data ./data
COPY --from=web /app/web/out ./web/out
EXPOSE 10000
CMD ["sh", "-c", "uvicorn api.main:app --host 0.0.0.0 --port ${PORT:-10000} --proxy-headers"]
