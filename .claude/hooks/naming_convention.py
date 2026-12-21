"""naming-convention.md 규칙: 새로 만든 빈 파이썬 파일에 파일명을 PascalCase로 바꾼 클래스를 넣습니다.

PostToolUse 훅으로 실행됩니다. Write는 file_path를, Bash·PowerShell은 명령에 적힌 .py 경로를 확인합니다.
UserPromptSubmit 훅으로도 실행되어, 에디터에서 직접 만든 backend/ 아래의 빈 .py 파일을 찾아 채웁니다.
backend/ 아래의 빈 파일만 채우고 controller 폴더와 __init__.py는 건드리지 않습니다.
"""

import json
import os
import re
import subprocess
import sys
from pathlib import Path

TEMPLATE = "class {name}:\n\n    def __init__(self):\n        pass\n"


def scan_backend(payload: dict) -> list[Path]:
    # 새로 만든 파일만 채우도록 git이 아직 추적하지 않는 backend/ 아래 .py 파일만 봅니다.
    # .gitignore에 있는 가상환경·캐시는 빠지고, 이미 커밋된 빈 파일은 건드리지 않습니다.
    root = Path(os.environ.get("CLAUDE_PROJECT_DIR") or payload.get("cwd") or ".")
    try:
        result = subprocess.run(
            ["git", "ls-files", "--others", "--exclude-standard", "--", "backend"],
            cwd=root,
            capture_output=True,
            text=True,
            encoding="utf-8",
            timeout=20,
        )
    except (OSError, subprocess.SubprocessError):
        return []
    if result.returncode != 0:
        return []
    return [root / line for line in result.stdout.splitlines() if line.endswith(".py")]


def to_windows_path(text: str) -> str:
    # Git Bash 경로(/c/Users/...)를 C:/Users/... 로 바꿉니다.
    match = re.match(r"^/([a-zA-Z])/(.*)", text)
    return f"{match.group(1)}:/{match.group(2)}" if match else text


def candidate_paths(payload: dict) -> list[Path]:
    if payload.get("hook_event_name") == "UserPromptSubmit":
        return scan_backend(payload)

    tool_input = payload.get("tool_input", {})
    if payload.get("tool_name") == "Write":
        return [Path(tool_input.get("file_path", ""))]

    command = tool_input.get("command", "")
    bases = [Path(payload.get("cwd", ".")), Path(os.environ.get("CLAUDE_PROJECT_DIR", "."))]
    for target in re.findall(r"(?:cd|Set-Location)\s+[\"']?([^\s\"';&|]+)", command):
        target_path = Path(to_windows_path(target))
        bases += [target_path] if target_path.is_absolute() else [base / target_path for base in bases]

    paths = []
    for token in re.findall(r"[^\s\"'<>|;&,()]+\.py\b", command):
        token_path = Path(to_windows_path(token))
        paths += [token_path] if token_path.is_absolute() else [base / token_path for base in bases]
    return paths


def should_fill(path: Path) -> bool:
    parts = [part.lower() for part in path.resolve().parts]
    return (
        path.suffix == ".py"
        and path.name.lower() != "__init__.py"
        and "backend" in parts
        and "controller" not in parts
        and path.is_file()
        and path.stat().st_size == 0
    )


def main() -> None:
    payload = json.load(sys.stdin)
    # 명령에 경로가 적혔다는 이유만으로 이미 커밋된 빈 파일을 채우지 않도록, 새 파일(git 미추적)만 채웁니다.
    new_files = {path.resolve() for path in scan_backend(payload)}
    filled = []
    for path in dict.fromkeys(candidate_paths(payload)):
        if path.resolve() in new_files and should_fill(path):
            name = "".join(word.capitalize() for word in path.stem.split("_"))
            path.write_text(TEMPLATE.format(name=name), encoding="utf-8", newline="\n")
            filled.append(f"{path.name} -> {name}")
    if filled:
        print(json.dumps({"systemMessage": "naming-convention: " + ", ".join(filled)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
