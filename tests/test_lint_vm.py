import pathlib

from tools.lint_vm import lint

ROOT = pathlib.Path(__file__).resolve().parent.parent


def test_ascent_script_passes():
    source = (ROOT / "ground" / "flight" / "ascent.py").read_text()
    assert lint(source, "step") == []


def test_forbidden_constructs_rejected():
    source = "def step(telem, mem):\n    try:\n        return {}\n    except Exception:\n        return {}\n"
    errors = lint(source, "step")
    assert any("Try" in e for e in errors)


def test_missing_function_rejected():
    assert any("missing function" in e for e in lint("x = 1\n", "step"))
