"""naming-convention.md 규칙: 새로 만든 빈 파이썬 파일에 파일명을 PascalCase로 바꾼 클래스를 넣습니다.

PostToolUse 훅으로 실행됩니다. Write는 file_path를, Bash·PowerShell은 명령에 적힌 .py 경로를 확인합니다.
backend/ 아래의 빈 파일만 채우고 controller 폴더와 __init__.py는 건드리지 않습니다.
"""

import json
import os
import re
import sys
from pathlib import Path

TEMPLATE = "class {name}:\n\n    def __init__(self):\n        pass\n"


def to_windows_path(text: str) -> str:
    # Git Bash 경로(/c/Users/...)를 C:/Users/... 로 바꿉니다.
    match = re.match(r"^/([a-zA-Z])/(.*)", text)
    return f"{match.group(1)}:/{match.group(2)}" if match else text


def candidate_paths(payload: dict) -> list[Path]:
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
        and path.name != "__init__.py"
        and "backend" in parts
        and "controller" not in parts
        and path.is_file()
        and path.stat().st_size == 0
    )


def main() -> None:
    payload = json.load(sys.stdin)
    filled = []
    for path in dict.fromkeys(candidate_paths(payload)):
        if should_fill(path):
            name = "".join(word.capitalize() for word in path.stem.split("_"))
            path.write_text(TEMPLATE.format(name=name), encoding="utf-8", newline="\n")
            filled.append(f"{path.name} -> {name}")
    if filled:
        print(json.dumps({"systemMessage": "naming-convention: " + ", ".join(filled)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
