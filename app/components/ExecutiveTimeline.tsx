"use client";

import type {
  Initiative,
  Lifecycle,
  LifecycleGate,
  Milestone,
} from "../data/portfolio";
import {
  differenceInDays,
  formatTimelineDate,
  parseDashboardDate,
} from "../lib/dateUtils";

type ExecutiveTimelineProps = {
  initiatives: Initiative[];
  milestones: Milestone[];
  lifecycleGates: LifecycleGate[];
  dataAsOf: string;
};

function lifecycleClass(stage: Lifecycle) {
  return {
    Discovery: "discovery",
    "Plan & Design": "plan-design",
    "Pre-Build Gate": "pre-build",
    Build: "build",
    "Pre-Launch Gate": "pre-launch",
    Launch: "launch",
    "Monitor & Refine": "monitor-refine",
  }[stage];
}

function shortLifecycleLabel(stage: Lifecycle) {
  return {
    Discovery: "Discovery",
    "Plan & Design": "Plan",
    "Pre-Build Gate": "Build gate",
    Build: "Build",
    "Pre-Launch Gate": "Launch gate",
    Launch: "Launch",
    "Monitor & Refine": "Monitor",
  }[stage];
}

export function ExecutiveTimeline({
  initiatives,
  milestones,
  lifecycleGates,
  dataAsOf,
}: ExecutiveTimelineProps) {
  const reportingDate = parseDashboardDate(dataAsOf) ?? new Date();
  const windowStart = new Date(
    Date.UTC(reportingDate.getUTCFullYear(), reportingDate.getUTCMonth(), 1),
  );
  const windowEnd = new Date(
    Date.UTC(windowStart.getUTCFullYear(), windowStart.getUTCMonth() + 12, 1),
  );
  const windowDuration = windowEnd.getTime() - windowStart.getTime();
  const months = Array.from({ length: 12 }, (_, index) =>
    new Date(
      Date.UTC(windowStart.getUTCFullYear(), windowStart.getUTCMonth() + index, 1),
    ),
  );

  const roadmapRows = initiatives.flatMap((initiative) => {
    const initiativeStart = parseDashboardDate(initiative.startDate);
    const target = parseDashboardDate(initiative.targetDate);
    const gates = lifecycleGates
      .filter((gate) => gate.initiativeKey === initiative.key)
      .sort((a, b) => a.sequence - b.sequence);
    const finalForecast = parseDashboardDate(
      gates.at(-1)?.forecastDate ?? initiative.forecastDate,
    );
    if (
      !initiativeStart ||
      !target ||
      !finalForecast ||
      finalForecast < windowStart ||
      initiativeStart >= windowEnd ||
      !gates.length
    ) {
      return [];
    }

    const position = (date: Date) =>
      ((date.getTime() - windowStart.getTime()) / windowDuration) * 100;
    const makeSegment = (
      gate: LifecycleGate,
      previousDate: Date,
      dateField: "plannedDate" | "forecastDate",
    ) => {
      const end = parseDashboardDate(gate[dateField]);
      if (!end || end < windowStart || previousDate >= windowEnd) return null;
      const visibleStart = new Date(
        Math.max(previousDate.getTime(), windowStart.getTime()),
      );
      const visibleEnd = new Date(Math.min(end.getTime(), windowEnd.getTime()));
      if (visibleEnd <= visibleStart) return null;
      return {
        gate,
        left: position(visibleStart),
        width: Math.max(
          ((visibleEnd.getTime() - visibleStart.getTime()) / windowDuration) *
            100,
          0.75,
        ),
      };
    };

    let previousPlanned = initiativeStart;
    let previousForecast = initiativeStart;
    const plannedSegments = gates.flatMap((gate) => {
      const segment = makeSegment(gate, previousPlanned, "plannedDate");
      previousPlanned =
        parseDashboardDate(gate.plannedDate) ?? previousPlanned;
      return segment ? [segment] : [];
    });
    const forecastSegments = gates.flatMap((gate) => {
      const segment = makeSegment(gate, previousForecast, "forecastDate");
      previousForecast =
        parseDashboardDate(gate.forecastDate) ?? previousForecast;
      return segment ? [segment] : [];
    });
    const targetPosition =
      target >= windowStart && target < windowEnd ? position(target) : null;
    const forecastPosition =
      finalForecast >= windowStart && finalForecast < windowEnd
        ? position(finalForecast)
        : null;

    return [
      {
        initiative,
        plannedSegments,
        forecastSegments,
        targetPosition,
        forecastPosition,
        varianceDays: differenceInDays(finalForecast, target),
      },
    ];
  });

  const lateForecasts = roadmapRows.filter((row) => row.varianceDays > 0).length;
  const onTarget = roadmapRows.filter((row) => row.varianceDays <= 0).length;
  const initiativeKeysInView = new Set(
    roadmapRows.map((row) => row.initiative.key),
  );
  const lowConfidenceInitiatives = new Set(
    lifecycleGates
      .filter(
        (gate) =>
          gate.confidence === "Low" &&
          gate.status !== "Complete" &&
          initiativeKeysInView.has(gate.initiativeKey),
      )
      .map((gate) => gate.initiativeKey),
  ).size;
  const ninetyDayEnd = new Date(reportingDate.getTime() + 90 * 86_400_000);
  const milestoneOutlook = milestones
    .filter((milestone) => {
      const date = parseDashboardDate(milestone.forecastDate);
      return (
        milestone.milestoneStatus === "Overdue" ||
        Boolean(date && date >= reportingDate && date <= ninetyDayEnd)
      );
    })
    .sort((a, b) => {
      if (a.milestoneStatus === "Overdue" && b.milestoneStatus !== "Overdue") {
        return -1;
      }
      if (b.milestoneStatus === "Overdue" && a.milestoneStatus !== "Overdue") {
        return 1;
      }
      return (
        (parseDashboardDate(a.forecastDate)?.getTime() ?? 0) -
        (parseDashboardDate(b.forecastDate)?.getTime() ?? 0)
      );
    });

  return (
    <section className="panel timeline-panel" id="timeline">
      <div className="panel-heading timeline-heading">
        <div>
          <span className="section-number dark">03 / EXECUTIVE TIMELINE</span>
          <h3>Portfolio roadmap and milestone outlook</h3>
          <p>
            Baseline and forecast dates for every lifecycle stage, with
            leadership-relevant milestones.
          </p>
        </div>
        <div className="timeline-legend" aria-label="Timeline legend">
          <span><i className="legend-line lifecycle-line" />Approved baseline</span>
          <span><i className="legend-line forecast-line" />Lifecycle forecast</span>
          <span><i className="legend-line target-line" />Target</span>
          <span><i className="legend-line forecast-marker-line" />Forecast</span>
        </div>
      </div>

      <div className="timeline-summary" aria-label="Timeline summary">
        <div><span>Initiatives shown</span><strong>{roadmapRows.length}</strong></div>
        <div><span>Forecast on target</span><strong>{onTarget}</strong></div>
        <div className={lateForecasts ? "summary-alert" : ""}>
          <span>Forecast late</span><strong>{lateForecasts}</strong>
        </div>
        <div className={lowConfidenceInitiatives ? "summary-alert" : ""}>
          <span>Low confidence</span><strong>{lowConfidenceInitiatives}</strong>
        </div>
      </div>

      <div className="roadmap-scroll">
        <div className="roadmap" style={{ minWidth: "980px" }}>
          <div className="roadmap-header">
            <div className="roadmap-label-header">Initiative / forecast</div>
            <div className="timeline-months">
              {months.map((month) => (
                <span key={month.toISOString()}>
                  {month.toLocaleDateString("en-GB", {
                    month: "short",
                    year: "2-digit",
                    timeZone: "UTC",
                  })}
                </span>
              ))}
            </div>
          </div>

          {roadmapRows.map(
            ({
              initiative,
              plannedSegments,
              forecastSegments,
              targetPosition,
              forecastPosition,
              varianceDays,
            }) => (
              <div className="roadmap-row" key={initiative.key}>
                <div className="roadmap-label">
                  <strong>{initiative.name}</strong>
                  <span>
                    {initiative.key} · {initiative.stage} · {initiative.timelineStatus}
                    <b className={varianceDays > 0 ? "variance-late" : "variance-ok"}>
                      {varianceDays > 0
                        ? `+${varianceDays} days`
                        : varianceDays < 0
                          ? `${varianceDays} days`
                          : "On target"}
                    </b>
                  </span>
                </div>
                <div className="timeline-track">
                  <div className="timeline-grid" aria-hidden="true">
                    {months.map((month) => <i key={month.toISOString()} />)}
                  </div>
                  {plannedSegments.map((segment) => (
                    <span
                      className="lifecycle-baseline-segment"
                      style={{
                        left: `${segment.left}%`,
                        width: `${segment.width}%`,
                      }}
                      title={`${segment.gate.stage} baseline ends ${segment.gate.plannedDate}`}
                      key={`baseline-${segment.gate.key}`}
                    />
                  ))}
                  {forecastSegments.map((segment) => (
                    <span
                      className={`lifecycle-forecast-segment stage-${lifecycleClass(
                        segment.gate.stage,
                      )} segment-${segment.gate.status
                        .toLowerCase()
                        .replace(" ", "-")} confidence-${segment.gate.confidence.toLowerCase()}`}
                      style={{
                        left: `${segment.left}%`,
                        width: `${segment.width}%`,
                      }}
                      title={`${segment.gate.stage}: forecast ${segment.gate.forecastDate} · ${segment.gate.confidence} confidence${segment.gate.varianceReason ? ` · ${segment.gate.varianceReason}` : ""}`}
                      key={`forecast-${segment.gate.key}`}
                    >
                      <span>{shortLifecycleLabel(segment.gate.stage)}</span>
                    </span>
                  ))}
                  {targetPosition !== null && (
                    <span
                      className="target-marker"
                      style={{ left: `${targetPosition}%` }}
                      title={`Target: ${initiative.targetDate}`}
                    />
                  )}
                  {forecastPosition !== null && (
                    <span
                      className="forecast-marker"
                      style={{ left: `${forecastPosition}%` }}
                      title={`Forecast: ${initiative.forecastDate}`}
                    />
                  )}
                </div>
              </div>
            ),
          )}
          {!roadmapRows.length && (
            <div className="timeline-empty">No initiatives in this 12-month window.</div>
          )}
        </div>
      </div>

      <div className="milestone-outlook">
        <div className="milestone-outlook-heading">
          <div>
            <span className="section-number dark">NEXT 90 DAYS</span>
            <h4>Leadership milestone outlook</h4>
          </div>
          <span>{milestoneOutlook.length} milestones</span>
        </div>
        <div className="milestone-outlook-grid">
          {milestoneOutlook.map((milestone) => {
            const forecast = parseDashboardDate(milestone.forecastDate);
            const variance =
              parseDashboardDate(milestone.plannedDate) && forecast
                ? differenceInDays(
                    forecast,
                    parseDashboardDate(milestone.plannedDate) as Date,
                  )
                : 0;
            return (
              <article className="milestone-outlook-item" key={milestone.key}>
                <span
                  className={`milestone-status milestone-${milestone.milestoneStatus
                    .toLowerCase()
                    .replace(" ", "-")}`}
                >
                  {milestone.milestoneStatus}
                </span>
                <div>
                  <strong>{milestone.title}</strong>
                  <p>
                    {milestone.initiativeKey} · {milestone.milestoneType} ·{" "}
                    {milestone.criticality}
                  </p>
                </div>
                <div className="milestone-date">
                  <strong>
                    {forecast ? formatTimelineDate(forecast) : milestone.forecastDate}
                  </strong>
                  <span>
                    {milestone.daysOverdue > 0
                      ? `${milestone.daysOverdue} days overdue`
                      : variance > 0
                        ? `Forecast +${variance} days`
                        : "Forecast on plan"}
                  </span>
                </div>
              </article>
            );
          })}
          {!milestoneOutlook.length && (
            <p className="empty-state">No overdue or upcoming milestones.</p>
          )}
        </div>
      </div>
    </section>
  );
}
