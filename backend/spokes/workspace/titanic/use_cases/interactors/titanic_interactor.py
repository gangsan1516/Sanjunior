from pathlib import Path

import pandas as pd

from backend.spokes.workspace.titanic.adapter.outbound.repository.csv_titanic_repository import CsvTitanicRepository
from backend.spokes.workspace.titanic.domain.entities.titanic_model import TitanicModel
from backend.spokes.workspace.titanic.use_cases.ports.titanic_input_port import TitanicInputPort
from backend.spokes.workspace.titanic.use_cases.ports.titanic_repository_port import TitanicRepositoryPort

from backend.spokes.workspace.titanic.domain.strategy.learning_strategy import LearningStrategy
from backend.spokes.workspace.titanic.domain.strategy.decision_tree_strategy import DecisionTreeStrategy
from backend.spokes.workspace.titanic.domain.strategy.random_forest_strategy import RandomForestStrategy
from backend.spokes.workspace.titanic.domain.strategy.logistic_regression_strategy import LogisticRegressionStrategy
from backend.spokes.workspace.titanic.domain.strategy.naive_bayes_strategy import NaiveBayesStrategy
from backend.spokes.workspace.titanic.domain.strategy.knn_strategy import KNNStrategy
from backend.spokes.workspace.titanic.domain.strategy.svm_strategy import SVMStrategy
from backend.spokes.workspace.titanic.domain.strategy.xgboost_strategy import XGBoostStrategy


class TitanicInteractor(TitanicInputPort):
    """Context: organizes the workflow and delegates algorithms to strategies."""

    FEATURE_COLUMNS = [
        "Pclass", "Gender", "Title", "AgeGroup", "FareBand", "Embarked",
    ]

    def __init__(self, repository: TitanicRepositoryPort | None = None):
        self.repository = repository or CsvTitanicRepository()
        self.train: pd.DataFrame | None = None
        self.label: pd.Series | None = None
        self.test: pd.DataFrame | None = None
        self.test_ids: list[int] = []

        self.strategy: LearningStrategy | None = None
        self.estimator = None
        self.predictions: list[int] | None = None

        self.strategies = [
            DecisionTreeStrategy(),
            RandomForestStrategy(),
            LogisticRegressionStrategy(),
            NaiveBayesStrategy(),
            KNNStrategy(),
            SVMStrategy(),
            XGBoostStrategy(),
        ]

    @staticmethod
    def encode_row(row: dict[str, str]) -> dict[str, int]:
        return TitanicModel.from_row(row).to_features()

    def preprocess(self) -> None:
        """Load CSV files and encode each passenger."""
        train_rows = self.repository.read_rows("train.csv", required_columns=["Survived"])
        test_rows = self.repository.read_rows("test.csv", required_columns=[])

        train = pd.DataFrame(
            [self.encode_row(row) for row in train_rows],
            columns=self.FEATURE_COLUMNS,
        )
        test = pd.DataFrame(
            [self.encode_row(row) for row in test_rows],
            columns=self.FEATURE_COLUMNS,
        )
        label = pd.Series(
            [int(row["Survived"]) for row in train_rows],
            name="Survived",
        )
        test_ids = [int(row["PassengerId"]) for row in test_rows]

        self.train, self.test, self.label, self.test_ids = (
            train, test, label, test_ids
        )
        self.estimator = None
        self.predictions = None

    def modeling(self, strategy: LearningStrategy) -> None:
        """Select or replace the learning strategy."""
        self.strategy = strategy
        self.estimator = None
        self.predictions = None

    def learning(
        self, strategy: LearningStrategy | None = None
    ) -> dict[str, float]:
        """Evaluate one strategy, or all strategies if none has been selected."""
        self._require_preprocessed()

        selected = strategy if strategy is not None else self.strategy
        strategies = [selected] if selected is not None else self.strategies

        return {
            strategy.name: float(strategy.execute(self.train, self.label))
            for strategy in strategies
        }

    def summarize_learning(self) -> dict:
        """모든 전략을 교차검증하고 정확도가 높은 순서의 응답 데이터로 가공합니다."""
        self.preprocess()
        ranked = sorted(
            self.learning().items(), key=lambda item: item[1], reverse=True
        )
        baseline = float(self.label.value_counts(normalize=True).max())
        result = {
            "train_count": len(self.train),
            "baseline_accuracy": round(baseline * 100, 1),
            "scores": [
                {
                    "name": name,
                    "accuracy": round(score * 100, 1),
                    "is_best": rank == 0,
                }
                for rank, (name, score) in enumerate(ranked)
            ],
        }
        print(f"[TITANIC] learning={result}", flush=True)
        return result

    def postprocessing(
        self, strategy: LearningStrategy | None = None
    ) -> list[int]:
        """Fit the selected strategy on the full train set and predict."""
        self._require_preprocessed()

        selected = strategy if strategy is not None else self.strategy
        if selected is None:
            raise RuntimeError("modeling()으로 학습 전략을 먼저 선택하세요.")

        estimator = selected.create_pipeline()
        estimator.fit(self.train, self.label)
        predictions = [int(value) for value in estimator.predict(self.test)]

        self.strategy = selected
        self.estimator = estimator
        self.predictions = predictions

        return predictions

    def submit(
        self, output_path: str | Path | None = None
    ) -> list[dict[str, int]]:
        """Return Kaggle submission data; optionally save it to a local CSV."""
        if self.predictions is None:
            raise RuntimeError("postprocessing()을 먼저 실행하세요.")

        rows = [
            {"PassengerId": passenger_id, "Survived": survived}
            for passenger_id, survived in zip(self.test_ids, self.predictions)
        ]

        if output_path is not None:
            self.repository.write_rows(output_path, ["PassengerId", "Survived"], rows)

        return rows

    def _require_preprocessed(self) -> None:
        if self.train is None or self.test is None or self.label is None:
            raise RuntimeError("preprocess()를 먼저 실행하세요.")