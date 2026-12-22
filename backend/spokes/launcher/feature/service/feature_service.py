import csv
import io
import re
from datetime import datetime
from pathlib import Path

from backend.spokes.workspace.seoul.use_cases.service.xlsx_reader import XlsxFormatError, read_first_sheet

# 업로드한 파일을 저장하는 폴더입니다. (backend/launcher/feature/data)
DATA_DIR = Path(__file__).resolve().parent.parent / "data"

# 한 파일의 최대 크기입니다.
MAX_UPLOAD_BYTES = 10 * 1024 * 1024

# 저장을 허용하는 확장자입니다.
ALLOWED_EXTENSIONS = (".csv", ".xls", ".xlsx")

# 미리보기로 보여 주는 최대 행과 열 개수입니다.
PREVIEW_ROWS = 20
PREVIEW_COLUMNS = 50


def _column_index(letters: str) -> int:
    """엑셀 열 문자를 0부터 시작하는 번호로 바꿉니다. (A → 0, AA → 26)"""
    index = 0
    for letter in letters:
        index = index * 26 + ord(letter) - ord("A") + 1
    return index - 1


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

    def preview_file(self, file_name: str) -> dict:
        """저장된 파일의 앞부분을 표로 반환합니다.

        파일이 없으면 FileNotFoundError, 읽을 수 없으면 ValueError를 발생시킵니다.
        """
        # 목록에 있는 파일만 허용해 data 폴더 밖의 경로를 막습니다.
        if file_name not in [file["file_name"] for file in self.list_files()]:
            raise FileNotFoundError("저장된 파일을 찾을 수 없습니다.")
        path = DATA_DIR / file_name
        extension = path.suffix.lower()
        if extension == ".xls":
            raise ValueError("XLS 파일은 미리보기를 지원하지 않습니다. XLSX나 CSV로 저장해 올려 주세요.")
        rows = self._read_csv(path) if extension == ".csv" else self._read_xlsx(path)
        if not rows:
            raise ValueError("파일에 데이터가 없습니다.")

        total_columns = max(max(row) for row in rows) + 1
        return {
            "file_name": file_name,
            "total_rows": len(rows),
            "total_columns": total_columns,
            "rows": [
                [row.get(index, "") for index in range(min(total_columns, PREVIEW_COLUMNS))]
                for row in rows[:PREVIEW_ROWS]
            ],
        }

    @staticmethod
    def _read_csv(path: Path) -> list[dict[int, str]]:
        """값이 있는 행을 {열 번호: 값} 목록으로 반환합니다. UTF-8과 CP949를 지원합니다."""
        content = path.read_bytes()
        for encoding in ("utf-8-sig", "cp949"):
            try:
                text = content.decode(encoding)
                break
            except UnicodeDecodeError:
                continue
        else:
            raise ValueError("CSV 파일의 글자 인코딩을 읽을 수 없습니다. (UTF-8, CP949 지원)")
        try:
            rows = [
                {index: value for index, value in enumerate(row) if value.strip()}
                for row in csv.reader(io.StringIO(text, newline=""))
            ]
        except csv.Error as error:
            raise ValueError("CSV 파일 형식이 올바르지 않습니다.") from error
        return [row for row in rows if row]

    @staticmethod
    def _read_xlsx(path: Path) -> list[dict[int, str]]:
        """첫 번째 시트에서 값이 있는 행을 {열 번호: 값} 목록으로 반환합니다."""
        try:
            rows = read_first_sheet(path)
        except XlsxFormatError as error:
            raise ValueError("XLSX 파일 형식이 올바르지 않습니다.") from error
        return [{_column_index(key): value for key, value in row.items()} for row in rows]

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
