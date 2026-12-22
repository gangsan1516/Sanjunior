"""Scaffold a hexagonal + clean + DDD feature package (titanic/seoul layout) into a target folder.

Creates missing folders, an empty __init__.py in every folder, and per-feature module files
that hold a default class with __init__. Existing files are never modified.
"""

from __future__ import annotations

import argparse
import ast
import re
import sys
from pathlib import Path

# Package folders created under the target, relative to it.
LAYOUT: tuple[str, ...] = (
    "adapter/inbound/agent",
    "adapter/inbound/api/v1/presenter",
    "adapter/inbound/api/v1/router",
    "adapter/inbound/api/v1/schema",
    "adapter/inbound/api/v1/view_model",
    "adapter/outbound/mappers",
    "adapter/outbound/orm",
    "adapter/outbound/repository",
    "domain/constants",
    "domain/entities",
    "domain/strategies",
    "domain/vos",
    "use_cases/dtos",
    "use_cases/interactors",
    "use_cases/ports",
    "tests",
)

# Module files per folder; "{name}" is replaced by the feature (target folder) name.
FILES: dict[str, tuple[str, ...]] = {
    "adapter/inbound/agent": ("{name}_agent_controller", "{name}_agent_presenter", "{name}_intent_keywords"),
    "adapter/inbound/api/v1/presenter": ("{name}_presenter",),
    "adapter/inbound/api/v1/router": ("{name}_router",),
    "adapter/inbound/api/v1/schema": ("{name}_schema",),
    "adapter/inbound/api/v1/view_model": ("{name}_view_model",),
    "adapter/outbound/mappers": ("{name}_mapper",),
    "adapter/outbound/orm": ("{name}_orm",),
    "adapter/outbound/repository": ("supabase_{name}_repository",),
    "domain/entities": ("{name}_entity",),
    "use_cases/dtos": ("{name}_input_dto", "{name}_output_dto"),
    "use_cases/interactors": ("{name}_interactor",),
    "use_cases/ports": ("{name}_input_port", "{name}_output_port", "{name}_repository_port"),
}

SNAKE_CASE = re.compile(r"[a-z][a-z0-9]*(?:_[a-z0-9]+)*")


def is_link(path: Path) -> bool:
    """Symlinks and Windows junctions are refused so writes never escape the project."""
    is_junction = getattr(path, "is_junction", None)
    return path.is_symlink() or bool(is_junction and is_junction())


def project_root() -> Path:
    """Walk up from this script to the folder that contains .git."""
    for candidate in Path(__file__).resolve().parents:
        if (candidate / ".git").exists():
            return candidate
    raise ValueError("Project root (.git) not found; pass --root.")


def resolve_target(root: Path, target: str) -> Path:
    """Accept an existing project-relative folder under backend/ that the user already created."""
    candidate = root / target.replace("\\", "/").strip("/")
    if not candidate.is_dir():
        raise ValueError(f"Target folder not found (create it first): {target}")
    resolved = candidate.resolve(strict=True)
    backend = (root / "backend").resolve(strict=True)
    if is_link(candidate) or not resolved.is_relative_to(backend) or resolved == backend:
        raise ValueError(f"Target must be a real folder inside backend/: {target}")
    if not SNAKE_CASE.fullmatch(resolved.name):
        raise ValueError(f"Feature folder name must be snake_case: {resolved.name}")
    return resolved


def class_source(stem: str) -> str:
    class_name = "".join(part.capitalize() for part in stem.split("_"))
    return f"class {class_name}:\n\n    def __init__(self):\n        pass\n"


def scaffold(root: Path, target: Path) -> tuple[list[Path], list[Path]]:
    created: list[Path] = []
    skipped: list[Path] = []
    name = target.name

    # Every folder from backend/ down to each leaf becomes a package, parents first.
    backend = (root / "backend").resolve()
    directories: list[Path] = []
    current = backend
    for part in target.relative_to(backend).parts:
        directories.append(current)
        current = current / part
    directories.append(target)
    for relative in LAYOUT:
        current = target
        for part in Path(relative).parts:
            current = current / part
            if current not in directories:
                directories.append(current)

    plan: dict[Path, str] = {directory / "__init__.py": "" for directory in directories}
    for relative, stems in FILES.items():
        for stem in stems:
            stem = stem.format(name=name)
            plan[target / relative / f"{stem}.py"] = class_source(stem)

    # Validate everything before touching the filesystem.
    for directory in directories:
        if is_link(directory) or (directory.exists() and not directory.is_dir()):
            raise ValueError(f"Directory conflict: {directory}")
    for path, source in plan.items():
        if is_link(path) or (path.exists() and not path.is_file()):
            raise ValueError(f"File conflict: {path}")
        ast.parse(source, filename=str(path))

    for directory in directories:
        directory.mkdir(exist_ok=True)
    for path, source in plan.items():
        if path.exists():
            skipped.append(path)
            continue
        # Exclusive creation: never truncate an existing file.
        try:
            with path.open("x", encoding="utf-8", newline="\n") as handle:
                handle.write(source)
            created.append(path)
        except FileExistsError:
            if is_link(path) or not path.is_file():
                raise ValueError(f"File conflict: {path}")
            skipped.append(path)
    return created, skipped


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", required=True, help="Existing project-relative folder, e.g. backend/spokes/abc")
    parser.add_argument("--root", type=Path, help="Explicit project root (optional for standalone testing)")
    args = parser.parse_args()
    try:
        root = (args.root if args.root is not None else project_root()).resolve(strict=True)
        if not root.is_dir():
            raise ValueError("Project root must be a directory.")
        target = resolve_target(root, args.target)
        created, skipped = scaffold(root, target)
        print(f"Target: {target.relative_to(root)}")
        for path in created:
            print(f"CREATED  {path.relative_to(root)}")
        for path in skipped:
            print(f"SKIPPED  {path.relative_to(root)} (existing file preserved)")
        print(f"Done: {len(created)} created, {len(skipped)} preserved.")
        return 0
    except (ValueError, OSError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
