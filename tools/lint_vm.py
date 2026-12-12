"""Lint onboard VM scripts before paying for a HITL run."""
from __future__ import annotations

import argparse
import ast
import sys

FORBIDDEN = (
    ast.Import,
    ast.ImportFrom,
    ast.Try,
    ast.Lambda,
    ast.ClassDef,
    ast.With,
    ast.AsyncFunctionDef,
    ast.Global,
    ast.Nonlocal,
    ast.Yield,
    ast.YieldFrom,
)


def lint(source: str, func: str = "step") -> list[str]:
    errors: list[str] = []
    try:
        tree = ast.parse(source)
    except SyntaxError as exc:
        return ["syntax error: %s" % exc]

    for node in ast.walk(tree):
        if isinstance(node, FORBIDDEN):
            errors.append("forbidden construct: %s (line %d)" % (type(node).__name__, getattr(node, "lineno", 0)))

    names = [n.name for n in tree.body if isinstance(n, ast.FunctionDef)]
    if func not in names:
        errors.append("missing function: %s(telem, mem)" % func)
    return errors


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("path")
    parser.add_argument("func", nargs="?", default="step")
    args = parser.parse_args()
    source = open(args.path, encoding="utf-8").read()
    errors = lint(source, args.func)
    if errors:
        for err in errors:
            print("ERROR:", err)
        sys.exit(1)
    print("OK")


if __name__ == "__main__":
    main()
