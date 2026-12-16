"""openpyxl 없이 표준 라이브러리로 xlsx의 첫 시트를 읽습니다."""

import zipfile
from pathlib import Path
from xml.etree import ElementTree

NAMESPACE = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
RELATIONSHIP_ID = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"

# 압축을 푼 XML 하나의 최대 크기입니다. 작은 파일로 메모리를 소진시키는 압축 폭탄을 막습니다.
MAX_XML_BYTES = 100 * 1024 * 1024


class XlsxFormatError(Exception):
    """xlsx 형식이 아니거나 시트를 읽을 수 없을 때 발생합니다."""


def _text(element: ElementTree.Element) -> str:
    return "".join(node.text or "" for node in element.iter(f"{NAMESPACE}t"))


def _read_xml(archive: zipfile.ZipFile, name: str) -> ElementTree.Element:
    if archive.getinfo(name).file_size > MAX_XML_BYTES:
        raise XlsxFormatError("압축을 푼 내용이 너무 큽니다.")
    return ElementTree.fromstring(archive.read(name))


def _first_sheet_path(archive: zipfile.ZipFile) -> str:
    """통합 문서에서 맨 앞에 있는 시트의 파일 경로를 찾습니다."""
    first_sheet = next(_read_xml(archive, "xl/workbook.xml").iter(f"{NAMESPACE}sheet"), None)
    if first_sheet is None:
        raise XlsxFormatError("시트가 없습니다.")
    targets = {
        item.attrib["Id"]: item.attrib["Target"]
        for item in _read_xml(archive, "xl/_rels/workbook.xml.rels")
    }
    target = targets[first_sheet.attrib[RELATIONSHIP_ID]]
    return target.lstrip("/") if target.startswith("/") else f"xl/{target}"


def read_first_sheet(path: Path) -> list[dict[str, str]]:
    """값이 있는 행을 {열 문자: 값} 목록으로 반환합니다. 빈 셀은 포함하지 않습니다."""
    try:
        with zipfile.ZipFile(path) as archive:
            # 글자가 하나도 없는 파일에는 sharedStrings.xml이 없습니다.
            shared_strings = (
                [_text(item) for item in _read_xml(archive, "xl/sharedStrings.xml")]
                if "xl/sharedStrings.xml" in archive.namelist()
                else []
            )
            sheet = _read_xml(archive, _first_sheet_path(archive))

        rows = []
        for row in sheet.iter(f"{NAMESPACE}row"):
            values = {}
            for cell in row.iter(f"{NAMESPACE}c"):
                value = cell.findtext(f"{NAMESPACE}v")
                if cell.get("t") == "s" and value is not None:
                    value = shared_strings[int(value)]
                elif cell.get("t") == "inlineStr":
                    value = _text(cell)
                if value is not None and value.strip():
                    values[cell.attrib["r"].rstrip("0123456789")] = value.strip()
            if values:
                rows.append(values)
        return rows
    except (zipfile.BadZipFile, RuntimeError, NotImplementedError, KeyError, IndexError, ValueError, ElementTree.ParseError) as error:
        raise XlsxFormatError(str(error)) from error
