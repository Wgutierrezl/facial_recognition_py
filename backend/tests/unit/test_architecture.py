"""Enforces the hexagonal dependency rule: dependencies point inward only."""

import ast
from pathlib import Path

import pytest

APP = Path(__file__).resolve().parents[2] / "app"

FORBIDDEN = {
    "domain": ("app.application", "app.adapters", "app.config", "fastapi", "sqlalchemy",
               "pydantic", "boto3", "botocore", "jose", "passlib", "openpyxl"),
    "application": ("app.adapters", "app.config", "fastapi", "sqlalchemy", "pydantic",
                    "boto3", "botocore", "jose", "passlib", "openpyxl"),
    "adapters": ("app.config",),
}


def imported_modules(path: Path) -> set[str]:
    tree = ast.parse(path.read_text())
    modules = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            modules.update(alias.name for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            modules.add(node.module)
    return modules


@pytest.mark.parametrize("layer", sorted(FORBIDDEN))
def test_layer_does_not_import_outer_layers(layer):
    violations = [
        f"{path.relative_to(APP)} imports {module}"
        for path in (APP / layer).rglob("*.py")
        for module in imported_modules(path)
        if module.startswith(FORBIDDEN[layer])
    ]

    assert violations == []
