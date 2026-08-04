export type ScoreInput = {
  cScores: number[];
  fScores: number[];
  wScore: number;
  evidenceConfidence: number;
};

export type ScoreResult = {
  cTotal: number;
  fTotal: number;
  probability: number;
  zone: "赢单区" | "观察区" | "风险区";
  confidence: "高" | "中" | "低";
};

export function calculateScore(input: ScoreInput): ScoreResult {
  const cTotal = input.cScores.reduce((sum, value) => sum + value, 0) / 2;
  const fTotal = input.fScores.reduce((sum, value) => sum + value, 0) / 2;
  const w = input.wScore / 2;
  const evidence = Math.min(5, Math.max(1, input.evidenceConfidence));

  let probability = Math.round(
    5 + (cTotal / 9) * 30 + (fTotal / 3) * 25 + w * 25 + (evidence / 5) * 10,
  );

  if (w === 0) probability = Math.min(probability, 69);
  if (cTotal < 4.5) probability = Math.min(probability, 55);
  if (evidence <= 2) probability = Math.min(probability, 60);
  probability = Math.max(8, Math.min(95, probability));

  const zone =
    w >= 1 && cTotal >= 6 && fTotal >= 1
      ? "赢单区"
      : w === 0 && (cTotal <= 6 || fTotal < 1)
        ? "风险区"
        : "观察区";

  return {
    cTotal,
    fTotal,
    probability,
    zone,
    confidence: evidence >= 4 ? "高" : evidence === 3 ? "中" : "低",
  };
}

export function getProgressLabel(momentum: number) {
  if (momentum >= 8) return "明显推进";
  if (momentum >= 3) return "稳步推进";
  if (momentum <= -8) return "明显倒退";
  if (momentum <= -3) return "轻微倒退";
  return "基本持平";
}
