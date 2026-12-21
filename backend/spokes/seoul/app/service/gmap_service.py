import json
import os
import urllib.parse
import urllib.request
from unicodedata import east_asian_width
from pathlib import Path

import pandas as pd

CRIME_PATH = Path(__file__).resolve().parents[1] / "data" / "crime.csv"
GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json"

# 이름으로 찾으면 버스 정류장이나 다른 주소가 나오는 경찰서는 공식 주소로 찾습니다. (출처: 서울경찰청 홈페이지)
STATION_ADDRESSES = {
    "강북구": "서울특별시 강북구 오패산로 406",
    "노원구": "서울특별시 노원구 노원로 283",
    "서초구": "서울특별시 서초구 반포대로 179",
    "용산구": "서울특별시 용산구 원효로89길 24",
    "중랑구": "서울특별시 중랑구 신내역로3길 40-10",
}


class GMAOPService:
    """Google Maps API를 호출하는 서비스입니다."""

    def __init__(self):
        pass

    def extract_police_station(self) -> list[dict[str, str | float]]:
        """crime.csv의 자치구마다 대표 경찰서 한 곳의 주소, 좌표, 자치구를 구글맵에서 찾습니다."""
        # 두 번째 줄은 영문 컬럼명이라 제외합니다.
        crime = pd.read_csv(CRIME_PATH, skiprows=[1])
        stations = []
        for name in crime["시군구"].unique():
            # 강남구 → 서울강남경찰서. 중구만 경찰서 이름이 '중부'입니다.
            station_name = "서울" + ("중부" if name == "중구" else name[:-1]) + "경찰서"
            result = self._geocode(STATION_ADDRESSES.get(name, station_name))
            address = result["formatted_address"]
            location = result["geometry"]["location"]
            if name not in address.split():
                raise ValueError(f"{station_name}의 검색 결과가 {name}가 아닙니다: {address}")
            stations.append({
                "station_name": station_name,
                "address": address,
                "latitude": location["lat"],
                "longitude": location["lng"],
                "district": name,
            })
        return stations

    @staticmethod
    def _geocode(query: str) -> dict:
        """구글 Geocoding API의 첫 번째 검색 결과를 반환합니다. 실패하면 ValueError를 발생시킵니다."""
        api_key = os.getenv("GOOGLE_MAPS_API_KEY", "").strip()
        if not api_key:
            raise ValueError("백엔드에 GOOGLE_MAPS_API_KEY 설정이 없습니다.")
        params = urllib.parse.urlencode({"address": query, "language": "ko", "key": api_key})
        with urllib.request.urlopen(f"{GEOCODE_URL}?{params}", timeout=10) as response:
            data = json.load(response)
        if data["status"] != "OK":
            raise ValueError(f"{query} 검색 실패: {data['status']} {data.get('error_message', '')}")
        return data["results"][0]


def _text_width(text: str) -> int:
    """터미널에서 차지하는 칸 수입니다. 한글은 두 칸입니다."""
    return sum(2 if east_asian_width(char) in "WF" else 1 for char in text)


def print_stations(stations: list[dict[str, str | float]]) -> None:
    """경찰서 목록을 테두리가 있는 표로 터미널에 출력합니다."""
    header = ["구", "경찰서", "위도", "경도", "주소"]
    rows = [
        [
            station["district"],
            station["station_name"],
            str(round(station["latitude"], 7)),
            str(round(station["longitude"], 7)),
            station["address"].removeprefix("대한민국 서울특별시 "),
        ]
        for station in stations
    ]
    widths = [max(map(_text_width, column)) for column in zip(header, *rows)]
    lines = ["─" * (width + 2) for width in widths]

    titles = []
    for text, width in zip(header, widths):
        space = width - _text_width(text)
        titles.append(" " * (space // 2) + text + " " * (space - space // 2))
    print("┌" + "┬".join(lines) + "┐")
    print("│ " + " │ ".join(titles) + " │")
    for row in rows:
        cells = [text + " " * (width - _text_width(text)) for text, width in zip(row, widths)]
        print("├" + "┼".join(lines) + "┤")
        print("│ " + " │ ".join(cells) + " │")
    print("└" + "┴".join(lines) + "┘")


# backend 폴더에서 실행: python -m seoul.service.gmap_service
if __name__ == "__main__":
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parents[2] / ".env")
    print_stations(GMAOPService().extract_police_station())
