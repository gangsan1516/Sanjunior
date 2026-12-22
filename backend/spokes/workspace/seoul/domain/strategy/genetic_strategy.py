import random

from backend.spokes.workspace.seoul.domain.model.allocation_request import AllocationRequest
from backend.spokes.workspace.seoul.domain.strategy.allocation_strategy import AllocationStrategy

POPULATION_SIZE = 40
GENERATIONS = 150
MUTATION_MOVES = 10
ELITE_COUNT = 4
SEED = 42  # 같은 조건이면 항상 같은 결과가 나오도록 난수를 고정합니다.


class GeneticStrategy(AllocationStrategy):
    """여러 배분안을 교차·변이시키며 목적함수가 큰 배분안을 찾습니다.

    배분안 하나는 25개 구의 신규 대수 목록입니다. 교차는 두 부모의 평균을 내고, 변이는 한 구에서
    다른 구로 몇 대를 옮깁니다. 매 세대 최소·최대·합계 제약을 다시 맞추며, 최적해를 보장하지 않는
    근사 해법입니다.
    """

    def __init__(self):
        super().__init__()

    def allocate(self, request: AllocationRequest) -> list[int]:
        rng = random.Random(SEED)
        districts = request.districts
        count = len(districts)

        def repair(plan: list[int]) -> list[int]:
            """범위를 벗어난 값을 자르고, 합계가 맞을 때까지 한 대씩 더하거나 뺍니다."""
            plan = [
                min(max(value, request.minimum_per_district), request.maximum_per_district)
                for value in plan
            ]
            while sum(plan) < request.total_cctv:
                i = rng.choice([k for k in range(count) if plan[k] < request.maximum_per_district])
                plan[i] += 1
            while sum(plan) > request.total_cctv:
                i = rng.choice([k for k in range(count) if plan[k] > request.minimum_per_district])
                plan[i] -= 1
            return plan

        def mutate(plan: list[int]) -> list[int]:
            plan = plan[:]
            for _ in range(rng.randint(1, MUTATION_MOVES)):
                give = rng.randrange(count)
                take = rng.randrange(count)
                units = rng.randint(1, 5)
                if give != take and plan[give] - units >= request.minimum_per_district:
                    if plan[take] + units <= request.maximum_per_district:
                        plan[give] -= units
                        plan[take] += units
            return plan

        def fitness(plan: list[int]) -> float:
            return self.score(districts, plan)

        population = [
            repair([rng.randint(request.minimum_per_district, request.maximum_per_district) for _ in range(count)])
            for _ in range(POPULATION_SIZE)
        ]
        for _ in range(GENERATIONS):
            population.sort(key=fitness, reverse=True)
            next_population = population[:ELITE_COUNT]
            parents = population[: POPULATION_SIZE // 2]
            while len(next_population) < POPULATION_SIZE:
                mother, father = rng.sample(parents, 2)
                child = [(a + b) // 2 for a, b in zip(mother, father)]
                next_population.append(repair(mutate(child)))
            population = next_population
        return max(population, key=fitness)
