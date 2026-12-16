export const TITANIC_SECTIONS = [
  { id: "exploration", number: "01", title: "데이터 탐색", group: "데이터 준비" },
  { id: "preprocessing", number: "02", title: "데이터 진단 및 전처리", group: "데이터 준비" },
  { id: "preprocess_result", number: "03", title: "전처리 결과", group: "데이터 준비" },
  { id: "training", number: "04", title: "모델 학습", group: "모델 학습과 예측" },
  { id: "prediction", number: "05", title: "생존 예측", group: "모델 학습과 예측" },
] as const;

// 목차에서 단계를 고르면 이동할 본문 요소의 id입니다.
export const TITANIC_CONTENT_ID = "titanic-content";

export type TitanicSectionId = (typeof TITANIC_SECTIONS)[number]["id"];
