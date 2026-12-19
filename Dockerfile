# RIHLA: the Next.js app (frontend/) in front of the FastAPI service (api/).
# One container runs both: Next serves the site on $PORT and proxies /api/* to
# uvicorn on 127.0.0.1:8000, so the session cookie stays first-party.

# 1. Build the web app as a standalone Node server.
FROM node:24-slim AS web
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 RIHLA_API=http://127.0.0.1:8000
COPY frontend/package.json frontend/package-lock.json ./
RUN mkdir -p public && npm ci --no-audit --no-fund
COPY frontend ./
RUN npm run build

# 2. Python API plus the Node runtime for the web server.
FROM python:3.14-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 RIHLA_DB=/tmp/rihla.sqlite NODE_ENV=production
COPY --from=web /usr/local/bin/node /usr/local/bin/node
RUN apt-get update && apt-get install -y --no-install-recommends libstdc++6 && rm -rf /var/lib/apt/lists/*
COPY requirements-server.txt ./
RUN pip install --no-cache-dir -r requirements-server.txt
COPY api ./api
COPY data ./data
COPY --from=web /app/.next/standalone ./web
COPY --from=web /app/.next/static ./web/.next/static
COPY --from=web /app/public ./web/public
EXPOSE 10000
# If either process stops, the container exits and Render restarts it.
CMD ["bash", "-c", "uvicorn api.main:app --host 127.0.0.1 --port 8000 --proxy-headers & HOSTNAME=0.0.0.0 PORT=${PORT:-10000} node web/server.js & wait -n; exit $?"]
