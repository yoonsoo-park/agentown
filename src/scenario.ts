import type { Resident, World } from "./domain.ts";

function resident(
  id: string,
  name: string,
  personality: Resident["personality"],
  needs: Resident["needs"],
): Resident {
  return {
    id,
    name,
    location: "plaza",
    needs,
    personality,
    relationships: {},
    memories: [],
  };
}

export function createFishingDayWorld(seed: number): World {
  return {
    seed,
    tick: 0,
    day: 1,
    residents: [
      resident(
        "moss",
        "Moss",
        { curiosity: 0.92, sociability: 0.82, patience: 0.58 },
        { energy: 84, hunger: 75, social: 38, fun: 34 },
      ),
      resident(
        "pip",
        "Pip",
        { curiosity: 0.61, sociability: 0.74, patience: 0.79 },
        { energy: 76, hunger: 72, social: 44, fun: 42 },
      ),
      resident(
        "ember",
        "Ember",
        { curiosity: 0.49, sociability: 0.43, patience: 0.91 },
        { energy: 66, hunger: 69, social: 61, fun: 48 },
      ),
    ],
  };
}
