import type {
  Initiative,
  Lifecycle,
  LifecycleGate,
} from "./portfolio";

export const lifecycleSequence: Lifecycle[] = [
  "Discovery",
  "Plan & Design",
  "Pre-Build Gate",
  "Build",
  "Pre-Launch Gate",
  "Launch",
  "Monitor & Refine",
];

export function applyLifecycleForecasts(
  initiatives: Initiative[],
  lifecycleGates: LifecycleGate[],
) {
  const finalForecastByInitiative = new Map<string, string>();
  lifecycleGates.forEach((gate) => {
    if (gate.sequence === lifecycleSequence.length) {
      finalForecastByInitiative.set(gate.initiativeKey, gate.forecastDate);
    }
  });

  return initiatives.map((initiative) => ({
    ...initiative,
    forecastDate:
      finalForecastByInitiative.get(initiative.key) ?? initiative.forecastDate,
  }));
}
