FROM node:22-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates python3 g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
RUN npm ci --omit=dev --workspace server --include-workspace-root

COPY server ./server

ENV NODE_ENV=production \
    EXECUTION_PYTHON_BIN=python3 \
    EXECUTION_WORK_DIR=/tmp/editor-runs

EXPOSE 10000
CMD ["npm", "run", "start", "--workspace", "server"]
