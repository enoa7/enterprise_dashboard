export type TeamLoad = "Sustainable" | "Watch" | "Overloaded";
export type OutcomeConfidence = "High" | "Medium" | "Low";

export type TeamMetricSnapshot = {
  teamId: string;
  teamName: string;
  teamCategory: string;
  workModel: string;
  workUnit: string;
  periodStart: string;
  periodEnd: string;
  plannedItems: number;
  completedPlannedItems: number;
  unplannedCompletedItems: number;
  activeItems: number;
  blockedItems: number;
  overdueItems: number;
  returnedItems: number;
  loadStatus: TeamLoad;
  outcomeConfidence: OutcomeConfidence;
};

export type TeamMetricsDataset = {
  dataAsOf: string;
  snapshots: TeamMetricSnapshot[];
};

export const emptyTeamMetricsData: TeamMetricsDataset = {
  dataAsOf: "",
  snapshots: [],
};

export function commitmentReliability(snapshot: TeamMetricSnapshot): number {
  if (!snapshot.plannedItems) return 0;
  return Math.min(
    100,
    Math.round((snapshot.completedPlannedItems / snapshot.plannedItems) * 100),
  );
}

export function latestTeamSnapshots(
  snapshots: TeamMetricSnapshot[],
): TeamMetricSnapshot[] {
  const latest = new Map<string, TeamMetricSnapshot>();
  snapshots.forEach((snapshot) => {
    const current = latest.get(snapshot.teamId);
    if (!current || snapshot.periodEnd > current.periodEnd) {
      latest.set(snapshot.teamId, snapshot);
    }
  });
  return [...latest.values()].sort((a, b) => a.teamName.localeCompare(b.teamName));
}

export function previousTeamSnapshot(
  snapshots: TeamMetricSnapshot[],
  teamId: string,
  currentPeriodEnd: string,
): TeamMetricSnapshot | undefined {
  return snapshots
    .filter(
      (snapshot) =>
        snapshot.teamId === teamId && snapshot.periodEnd < currentPeriodEnd,
    )
    .sort((a, b) => b.periodEnd.localeCompare(a.periodEnd))[0];
}
