import re
from datetime import datetime
from pathlib import Path

# 업로드한 파일을 저장하는 폴더입니다. (backend/launcher/feature/data)
DATA_DIR = Path(__file__).resolve().parent.parent / "data"

# 한 파일의 최대 크기입니다.
MAX_UPLOAD_BYTES = 10 * 1024 * 1024

# 저장을 허용하는 확장자입니다.
ALLOWED_EXTENSIONS = (".csv", ".xls", ".xlsx")


class FeatureService:
    def __init__(self):
        pass

    def list_files(self) -> list[dict[str, str | int]]:
        """data 폴더에 저장된 CSV·엑셀 파일 목록을 최근 저장 순으로 반환합니다."""
        if not DATA_DIR.exists():
            return []
        files = [
            path for path in DATA_DIR.iterdir()
            if path.is_file() and path.suffix.lower() in ALLOWED_EXTENSIONS
        ]
        files.sort(key=lambda path: path.stat().st_mtime, reverse=True)
        return [
            {
                "file_name": path.name,
                "size_bytes": path.stat().st_size,
                "uploaded_at": datetime.fromtimestamp(path.stat().st_mtime).astimezone().isoformat(),
            }
            for path in files
        ]

    def save_file(self, file_name: str, content: bytes) -> dict[str, str | int]:
        """CSV·엑셀(xls, xlsx) 파일을 data 폴더에 그대로 저장하고 저장 결과를 반환합니다.

        경로 문자를 지운 파일명만 쓰고, 같은 이름이 있으면 _1, _2를 붙여 덮어쓰지 않습니다.
        조건에 맞지 않으면 ValueError를 발생시킵니다.
        """
        safe_name = Path(file_name).name.strip()
        extension = Path(safe_name).suffix.lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise ValueError("CSV, XLS, XLSX 파일만 저장할 수 있습니다.")
        stem = re.sub(r'[\\/:*?"<>|]', "_", safe_name[: -len(extension)]).strip(" .")
        if not stem:
            raise ValueError("파일명이 올바르지 않습니다.")
        if not content:
            raise ValueError("빈 파일은 저장할 수 없습니다.")
        if len(content) > MAX_UPLOAD_BYTES:
            raise ValueError(f"파일이 너무 큽니다. (최대 {MAX_UPLOAD_BYTES // 1024 // 1024}MB)")

        DATA_DIR.mkdir(parents=True, exist_ok=True)
        saved_path = DATA_DIR / f"{stem}{extension}"
        suffix = 1
        while saved_path.exists():
            saved_path = DATA_DIR / f"{stem}_{suffix}{extension}"
            suffix += 1
        saved_path.write_bytes(content)

        print(f"[FEATURE] saved {saved_path.name} ({len(content)} bytes)", flush=True)
        return {
            "file_name": safe_name,
            "saved_name": saved_path.name,
            "size_bytes": len(content),
        }
