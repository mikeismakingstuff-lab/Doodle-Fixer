/**
 * Deterministic weighted multiple-choice classification for low-confidence images.
 *
 * Weighted Score = (rawScore × 0.70) + (normalizedHistorical × 0.20) + (domainPrior × 0.10)
 *
 * When historical weights are all zero (uninitialized), the historical term falls
 * back to the raw score normalized across the candidate set, keeping the formula
 * fully deterministic with no random elements.
 */

export interface WeightedCandidate {
  label: string;
  rawScore: number;
  weightedScore: number;
  /** Display string, e.g. "73%" */
  pct: string;
}

// ── Domain / category prior weights ───────────────────────────────────────────
// Common subjects in children's drawings.  Values are prior probabilities in [0,1].
const DOMAIN_PRIORS: Record<string, number> = {
  // Domestic animals
  dog: 0.80, cat: 0.80, rabbit: 0.80, hamster: 0.78, bunny: 0.80,
  // Farm
  horse: 0.80, pig: 0.78, cow: 0.78, sheep: 0.76, goat: 0.76, chicken: 0.75, duck: 0.75,
  // Wild / zoo
  bird: 0.78, fish: 0.76, bear: 0.78, lion: 0.78, tiger: 0.78, elephant: 0.80,
  giraffe: 0.78, zebra: 0.76, monkey: 0.76, penguin: 0.76, parrot: 0.74,
  owl: 0.74, fox: 0.74, wolf: 0.74, deer: 0.74, frog: 0.72,
  snake: 0.70, turtle: 0.70, mouse: 0.72, rat: 0.68, pony: 0.76, donkey: 0.72,
  // Mythical / fantasy
  dragon: 0.75, unicorn: 0.75, mermaid: 0.73, fairy: 0.72, monster: 0.70,
  dinosaur: 0.75, alien: 0.68,
  // People / roles
  person: 0.70, boy: 0.70, girl: 0.70, man: 0.68, woman: 0.68,
  baby: 0.70, child: 0.70, princess: 0.72, prince: 0.70, knight: 0.72,
  wizard: 0.72, witch: 0.70, superhero: 0.72, pirate: 0.70, ninja: 0.70,
  // Vehicles
  car: 0.60, truck: 0.60, bus: 0.58, train: 0.60, airplane: 0.60,
  boat: 0.58, rocket: 0.65, bicycle: 0.56, helicopter: 0.60, submarine: 0.58,
  // Nature / scenery
  tree: 0.55, flower: 0.55, sun: 0.55, cloud: 0.52, moon: 0.52,
  rainbow: 0.55, mountain: 0.50, ocean: 0.50, star: 0.50,
  // Structures / objects
  house: 0.42, castle: 0.48, ball: 0.35, robot: 0.55,
};

function getDomainPrior(label: string): number {
  return DOMAIN_PRIORS[label.toLowerCase().trim()] ?? 0.30;
}

// ── Core scoring ──────────────────────────────────────────────────────────────

function applyWeightedScoring(
  items: Array<{ label: string; rawScore: number }>,
  historicalWeights: Record<string, number>,
): WeightedCandidate[] {
  if (items.length === 0) return [];

  // Normalize historical counts to [0, 1] across this candidate set
  const histTotal = items.reduce(
    (sum, { label }) => sum + (historicalWeights[label.toLowerCase()] ?? 0),
    0,
  );
  const useHistorical = histTotal > 0;

  // Normalize raw scores across this candidate set (for fallback)
  const rawTotal = items.reduce((sum, { rawScore }) => sum + rawScore, 0);

  const scored: WeightedCandidate[] = items.map(({ label, rawScore }) => {
    const normalizedRaw  = rawTotal > 0 ? rawScore / rawTotal : 1 / items.length;
    const normalizedHist = useHistorical
      ? (historicalWeights[label.toLowerCase()] ?? 0) / histTotal
      : normalizedRaw; // fallback: mirror normalized raw score

    const domainPrior   = getDomainPrior(label);
    const weightedScore = rawScore * 0.70 + normalizedHist * 0.20 + domainPrior * 0.10;

    return {
      label,
      rawScore,
      weightedScore,
      pct: `${Math.round(weightedScore * 100)}%`,
    };
  });

  // Deterministic sort: highest weighted score first; alpha tie-break
  scored.sort((a, b) =>
    b.weightedScore !== a.weightedScore
      ? b.weightedScore - a.weightedScore
      : a.label.localeCompare(b.label),
  );

  return scored;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Main entry point.  Accepts raw server output and returns deterministically
 * ordered weighted candidates.  Handles fewer than 4 candidates gracefully.
 */
export function handleLowConfidenceClassification(
  candidates: string[],
  rawScores: number[],
  historicalWeights: Record<string, number>,
): WeightedCandidate[] {
  if (!candidates || candidates.length === 0) return [];

  // Graceful fallback: if scores are missing, assign equal weight
  const equalShare = 1 / Math.max(candidates.length, 1);
  const items = candidates.slice(0, 4).map((label, i) => ({
    label,
    rawScore: rawScores[i] ?? equalShare,
  }));

  return applyWeightedScoring(items, historicalWeights);
}

/**
 * Increment the historical selection count for `label` and return the new map.
 * Counts are stored as raw integers; normalization happens at scoring time.
 */
export function incrementHistoricalWeight(
  current: Record<string, number>,
  label: string,
): Record<string, number> {
  const key = label.toLowerCase();
  return { ...current, [key]: (current[key] ?? 0) + 1 };
}
