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


if __name__ == "__main__":
    TitanicService(model=None).extract_train_data(data=None)

 
 