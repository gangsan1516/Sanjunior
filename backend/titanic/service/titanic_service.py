import csv
from pathlib import Path


class TitanicService:
    
 def __init__(self):
  pass

 def extract_train_data(self):
  train_path = Path(__file__).resolve().parent.parent / "data" / "train.csv"
  with train_path.open(encoding="utf-8", newline="") as file:
   train_data = list(csv.DictReader(file))
  print(f"[TITANIC] train_data length={len(train_data)}", flush=True)
  return train_data


if __name__ == "__main__":
 data = TitanicService.extract_train_data()
 

 
 