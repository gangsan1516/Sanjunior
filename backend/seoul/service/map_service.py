from pathlib import Path

from seoul.model.map_model import SeoulMapModel

MAP_PATH = Path(__file__).resolve().parents[1] / "data" / "derived.data" / "seoul_map.html"


class MapService:
    def get_map(self) -> SeoulMapModel:
        """미리 만들어 둔 seoul_map.html을 읽어 반환합니다."""
        return SeoulMapModel(html=MAP_PATH.read_text(encoding="utf-8"))
