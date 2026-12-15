from xgboost import XGBClassifier

from .learning_strategy import LearningStrategy


class XGBoostStrategy(LearningStrategy):
    name = "XGBoost"

    def create_model(self):
        return XGBClassifier(random_state=42)
