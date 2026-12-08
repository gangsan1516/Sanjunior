from pydantic import BaseModel


class TitanicModel():

 pass


class DatasetSummaryItem(BaseModel):
    label: str
    value: int


class DatasetSummaryResponse(BaseModel):
    datasetSummary: list[DatasetSummaryItem]
