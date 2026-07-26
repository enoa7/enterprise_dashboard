"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { TeamCsvImportPanel } from "../components/TeamCsvImportPanel";
import {
  commitmentReliability,
  emptyTeamMetricsData,
  latestTeamSnapshots,
  previousTeamSnapshot,
  type TeamMetricSnapshot,
  type TeamMetricsDataset,
} from "../data/teamMetrics";
import { parseTeamMetricsCsvText } from "../import/teamMetricsCsv";

function TeamRow({
  item,
  previous,
}: {
  item: TeamMetricSnapshot;
  previous?: TeamMetricSnapshot;
}) {
  const reliability = commitmentReliability(item);
  const previousReliability = previous
    ? commitmentReliability(previous)
    : reliability;
  const delta = reliability - previousReliability;

  return (
    <tr>
      <td>
        <div className="team-name-cell">
          <span>{item.teamId}</span>
          <div>
            <strong>{item.teamName}</strong>
            <small>{item.teamCategory} · {item.workModel}</small>
          </div>
        </div>
      </td>
      <td>
        <div className="reliability-cell">
          <strong>{reliability}%</strong>
          <span className={delta > 0 ? "delta-up" : delta < 0 ? "delta-down" : "delta-flat"}>
            {delta > 0 ? "+" : ""}{delta} pts
          </span>
          <div><span style={{ width: `${reliability}%` }} /></div>
        </div>
      </td>
      <td>
        <strong>{item.completedPlannedItems}/{item.plannedItems}</strong>
        <small className="cell-note">{item.workUnit}s</small>
      </td>
      <td>{item.unplannedCompletedItems}</td>
      <td>{item.activeItems}</td>
      <td className={item.blockedItems ? "signal-number" : ""}>{item.blockedItems}</td>
      <td className={item.overdueItems ? "signal-number" : ""}>{item.overdueItems}</td>
      <td>
        <span className={`team-load load-${item.loadStatus.toLowerCase()}`}>
          {item.loadStatus}
        </span>
      </td>
      <td>
        <span className={`confidence confidence-${item.outcomeConfidence.toLowerCase()}`}>
          {item.outcomeConfidence}
        </span>
      </td>
    </tr>
  );
}

export default function TeamsPage() {
  const [dataset, setDataset] =
    useState<TeamMetricsDataset>(emptyTeamMetricsData);
  const [dataSource, setDataSource] = useState("Loading team CSV…");
  const [teamCategory, setTeamCategory] = useState("All team types");

  useEffect(() => {
    let cancelled = false;

    fetch("/sample-team-weekly-metrics.csv", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Team CSV was not found.");
        return response.text();
      })
      .then((csvText) => {
        const result = parseTeamMetricsCsvText(csvText);
        if (!cancelled && result.dataset) {
          setDataset(result.dataset);
          setDataSource("sample-team-weekly-metrics.csv");
        } else if (!cancelled) {
          setDataSource("Team sample CSV has errors");
        }
      })
      .catch(() => {
        if (!cancelled) setDataSource("Team sample CSV unavailable");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const allCurrentTeams = useMemo(
    () => latestTeamSnapshots(dataset.snapshots),
    [dataset.snapshots],
  );
  const categories = [...new Set(allCurrentTeams.map((team) => team.teamCategory))];
  const currentTeams = allCurrentTeams.filter(
    (team) =>
      teamCategory === "All team types" || team.teamCategory === teamCategory,
  );
  const blockedItems = currentTeams.reduce(
    (sum, team) => sum + team.blockedItems,
    0,
  );
  const overdueItems = currentTeams.reduce(
    (sum, team) => sum + team.overdueItems,
    0,
  );
  const overloadedTeams = currentTeams.filter(
    (team) => team.loadStatus === "Overloaded",
  ).length;
  const lowConfidenceTeams = currentTeams.filter(
    (team) => team.outcomeConfidence === "Low",
  ).length;

  const handleImport = (
    importedDataset: TeamMetricsDataset,
    fileName: string,
  ) => {
    setDataset(importedDataset);
    setDataSource(fileName);
    setTeamCategory("All team types");
  };

  return (
    <div className="app-shell">
      <aside className="side-rail" aria-label="Primary navigation">
        <Link className="brand-mark" href="/" aria-label="ASE dashboard home">
          <span>ASE</span>
          <small>COE</small>
        </Link>
        <nav>
          <Link href="/" title="Executive portfolio" aria-label="Executive portfolio">
            <span>⌂</span>
          </Link>
          <Link className="active" href="/teams" title="Teams" aria-label="Teams">
            <span>T</span>
          </Link>
        </nav>
        <div className="rail-footer" title="Read-only prototype">RO</div>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <span className="eyebrow">Strategy & Transformation</span>
            <h1>Team Delivery & Health</h1>
          </div>
          <div className="topbar-meta">
            <Link className="prototype-badge" href="/">Executive portfolio</Link>
            <div className="profile">
              <span>GP</span>
              <div><strong>ASE Team</strong><small>Team support view</small></div>
            </div>
          </div>
        </header>

        <section className="hero-band" id="overview">
          <div className="hero-copy">
            <span className="section-number">TEAM SUPPORT VIEW</span>
            <h2>Find pressure early.<br /><em>Support, do not rank.</em></h2>
            <p>Use plan reliability, blockers, load and confidence to guide support conversations.</p>
          </div>
          <div className="data-stamp">
            <span>Data as of</span>
            <strong>{dataset.dataAsOf || "Loading…"}</strong>
            <small><i /> {dataSource}</small>
          </div>
        </section>

        <div className="content">
          <section className="panel team-panel">
            <div className="panel-heading team-panel-heading">
              <div>
                <span className="section-number dark">CURRENT TEAM SIGNALS</span>
                <h3>Delivery pressure and outcome confidence</h3>
                <p>Plan reliability is a planning signal, not a measure of team value or business outcome.</p>
              </div>
              <TeamCsvImportPanel onImport={handleImport} />
            </div>

            <div className="team-context-bar">
              <div>
                <span>Team data</span>
                <strong>{dataSource}</strong>
                <small>As of {dataset.dataAsOf || "loading…"}</small>
              </div>
              <label>
                <span>Team type</span>
                <select
                  value={teamCategory}
                  onChange={(event) => setTeamCategory(event.target.value)}
                >
                  <option>All team types</option>
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="team-kpi-grid" aria-label="Team support summary">
              <div>
                <span>Teams in view</span>
                <strong>{currentTeams.length}</strong>
                <small>{categories.length} team categories</small>
              </div>
              <div>
                <span>Blocked work</span>
                <strong>{blockedItems}</strong>
                <small>Items needing support</small>
              </div>
              <div>
                <span>Overdue work</span>
                <strong>{overdueItems}</strong>
                <small>Across current periods</small>
              </div>
              <div>
                <span>Overloaded teams</span>
                <strong>{overloadedTeams}</strong>
                <small>Self-assessed pressure</small>
              </div>
              <div>
                <span>Low confidence</span>
                <strong>{lowConfidenceTeams}</strong>
                <small>Outcome delivery signal</small>
              </div>
            </div>

            <div className="table-wrap team-table-wrap">
              <table className="team-table">
                <thead>
                  <tr>
                    <th>Team</th>
                    <th>Plan reliability</th>
                    <th>Planned delivered</th>
                    <th>Unplanned done</th>
                    <th>Active</th>
                    <th>Blocked</th>
                    <th>Overdue</th>
                    <th>Load</th>
                    <th>Outcome confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {currentTeams.map((team) => (
                    <TeamRow
                      item={team}
                      previous={previousTeamSnapshot(
                        dataset.snapshots,
                        team.teamId,
                        team.periodEnd,
                      )}
                      key={team.teamId}
                    />
                  ))}
                </tbody>
              </table>
              {!currentTeams.length && (
                <div className="empty-table">
                  <strong>No team records found</strong>
                  <span>Check the team CSV or change the team-type filter.</span>
                </div>
              )}
            </div>
            <div className="team-principle">
              <strong>Interpretation rule</strong>
              <span>
                Use trends, blockers, load and confidence to identify support
                needs. Never rank teams by work-item volume or plan reliability.
              </span>
            </div>
          </section>

          <footer className="dashboard-footer">
            <div><strong>ASE Team Delivery & Health</strong><span>Local prototype · {dataSource}</span></div>
            <p>Team data is processed locally and is not stored after the page is closed.</p>
          </footer>
        </div>
      </main>
    </div>
  );
}
