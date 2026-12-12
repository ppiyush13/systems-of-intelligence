FROM python:3.13-slim

WORKDIR /app
COPY pyproject.toml ./
RUN pip install --no-cache-dir aiohttp websockets
COPY ground ./ground
COPY tools ./tools

ENV SPACERACE_DB=/data/state.db
VOLUME ["/data"]
CMD ["python", "-m", "ground.ingestor"]
