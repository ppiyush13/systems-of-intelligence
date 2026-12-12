import argparse
import asyncio
import os

from .client import ingest
from .db import Store


def main() -> None:
    parser = argparse.ArgumentParser(description="Space Race stream ingestor")
    parser.add_argument("--url", default=os.environ.get("SPACERACE_API_URL", "http://127.0.0.1:8787"))
    parser.add_argument("--token", default=os.environ.get("SPACERACE_API_TOKEN", "sr-mock"))
    parser.add_argument("--db", default=os.environ.get("SPACERACE_DB", "runtime/state.db"))
    parser.add_argument("--max-ticks", type=int, default=None)
    args = parser.parse_args()

    store = Store(args.db)
    print("[ingestor] %s -> %s" % (args.url, args.db))
    try:
        n = asyncio.run(ingest(args.url, args.token, store, args.max_ticks))
        print("[ingestor] stopped after %d ticks, %d packets" % (n, store.count()))
    finally:
        store.close()


if __name__ == "__main__":
    main()
