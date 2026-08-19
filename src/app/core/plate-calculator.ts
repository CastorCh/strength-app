/** Standard lb plates available per side, heaviest first. */
export const PLATE_SIZES = [45, 35, 25, 10, 5, 2.5];

export interface PlateLoad {
  /** Plate size -> count, per side of the bar. Empty when only the bar is needed. */
  plates: { size: number; count: number }[];
  /** Weight that could not be loaded with standard plates (0 when exact). */
  remainder: number;
}

/** Compute the plates needed per side of the bar for a given total weight. */
export function platesPerSide(totalWeight: number, barWeight: number): PlateLoad | null {
  if (totalWeight < barWeight) {
    return null;
  }
  let perSide = (totalWeight - barWeight) / 2;
  const plates: { size: number; count: number }[] = [];
  for (const size of PLATE_SIZES) {
    const count = Math.floor(perSide / size);
    if (count > 0) {
      plates.push({ size, count });
      perSide = Math.round((perSide - count * size) * 100) / 100;
    }
  }
  return { plates, remainder: perSide * 2 };
}
