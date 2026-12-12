FROM node:26-slim

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY ground ./ground
COPY tools ./tools

ENV SPACERACE_DB=/data/state.db
VOLUME ["/data"]
CMD ["node", "ground/ingestor/main.js"]
