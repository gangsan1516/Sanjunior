import csv
from pathlib import Path


class TitanicService:
    def __init__(self, model):
      pass



    def extract_train_data(self, data):
        train_path = Path(__file__).resolve().parent.parent / "data" / "train.csv"
        with train_path.open(encoding="utf-8", newline="") as file:
            train_data = list(csv.DictReader(file))
        print(f"[TITANIC] train_data length={len(train_data)}", flush=True)
        return train_data

    def extract_test_data(self, data):
        test_path = Path(__file__).resolve().parent.parent / "data" / "test.csv"
        with test_path.open(encoding="utf-8", newline="") as file:
            test_data = list(csv.DictReader(file))
        print(f"[TITANIC] test_data length={len(test_data)}", flush=True)
        return test_data

    def summarize_data(self) -> dict[str, int | float]:
        """프론트엔드 DATA_SUMMARY의 key와 동일한 영어 키로 요약을 반환합니다."""
        train_data = self.extract_train_data(data=None)
        test_data = self.extract_test_data(data=None)
        count = len(train_data)
        survivor_count = sum(1 for row in train_data if row["Survived"] == "1")
        summary = {
            "count": count,
            "test_count": len(test_data),
            "survivor_count": survivor_count,
            "survival_rate": round(survivor_count / count * 100, 1),
        }
        print(f"[TITANIC] summary={summary}", flush=True)
        return summary


if __name__ == "__main__":
    TitanicService(model=None).extract_train_data(data=None)

 
 