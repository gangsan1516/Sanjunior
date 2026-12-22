from backend.spokes.workspace.titanic.use_cases.interactors.titanic_interactor import TitanicInteractor


class TestTitanic:
    """전처리 → 모델 선택 → 스코어링 → 후처리(예측)까지 검증합니다. 제출(submit)은 제외합니다."""

    def test_learning_scores_every_strategy(self):
        service = TitanicInteractor()
        service.preprocess()

        scores = service.learning()

        print(scores)
        # 모두 다수 클래스(사망)로 찍었을 때의 정확도보다는 높아야 합니다.
        baseline = service.label.value_counts(normalize=True).max()
        assert set(scores) == {strategy.name for strategy in service.strategies}
        for name, score in scores.items():
            assert baseline < score <= 1, f"{name}: {score}"

    def test_postprocessing_predicts_with_best_strategy(self):
        service = TitanicInteractor()
        service.preprocess()
        scores = service.learning()
        best = max(service.strategies, key=lambda strategy: scores[strategy.name])

        service.modeling(best)
        predictions = service.postprocessing()

        assert service.strategy is best
        assert service.predictions == predictions
        assert len(predictions) == len(service.test_ids) == len(service.test)
        assert set(predictions) == {0, 1}
