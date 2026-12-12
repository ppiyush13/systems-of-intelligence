import argparse

from .server import run


def main() -> None:
    parser = argparse.ArgumentParser(description="Mock Space Race server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8787)
    args = parser.parse_args()
    print("mock server on http://%s:%d" % (args.host, args.port))
    run(args.host, args.port)


if __name__ == "__main__":
    main()
