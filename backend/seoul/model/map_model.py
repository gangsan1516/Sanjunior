from pydantic import BaseModel


class SeoulMapModel(BaseModel):
    """Folium으로 만든 서울 지도의 HTML 전체입니다."""

    html: str
