"use client";

import { useEffect, useMemo, useState } from "react";
import {
  fakePortfolioData,
  type GovernanceMasterDataset,
  type Health,
  type Initiative,
  type InitiativeMasterDataset,
  type PortfolioDataset,
} from "./data/portfolio";
import { MasterDataImportPanel } from "./components/MasterDataImportPanel";
import { ExecutiveTimeline } from "./components/ExecutiveTimeline";
import { parseGovernanceCsvText } from "./import/governanceCsv";
import { parseInitiativeCsvText } from "./import/initiativeCsv";
import { applyLifecycleForecasts } from "./data/lifecycle";
import { differenceInDays, parseDashboardDate } from "./lib/dateUtils";

const navItems = [
  { label: "Overview", mark: "⌂", href: "#overview" },
  { label: "Actions", mark: "!", href: "#actions" },
  { label: "Portfolio", mark: "▤", href: "#portfolio" },
  { label: "Timeline", mark: "TL", href: "#timeline" },
  { label: "Teams", mark: "T", href: "/teams" },
];

function StatusPill({ health }: { health: Health }) {
  return (
    <span className={`status-pill status-${health.toLowerCase().replace(" ", "-")}`}>
      <span className="status-dot" />
      {health}
    </span>
  );
}

function KpiCard({
  label,
  value,
  detail,
  tone = "neutral",
  index,
}: {
  label: string;
  value: string | number;
  detail: string;
  tone?: "neutral" | "positive" | "warning" | "critical";
  index: string;
}) {
  return (
    <article className={`kpi-card kpi-${tone}`}>
      <div className="kpi-top">
        <span>{label}</span>
        <span className="kpi-index">{index}</span>
      </div>
      <strong>{value}</strong>
      <p>{detail}</p>
    </article>
  );
}

function PortfolioRow({ item }: { item: Initiative }) {
  const target = parseDashboardDate(item.targetDate);
  const forecast = parseDashboardDate(item.forecastDate);
  const variance = target && forecast ? differenceInDays(forecast, target) : 0;

  return (
    <tr>
      <td>
        <div className="initiative-cell">
          <span className="initiative-key">{item.key}</span>
          <div>
            <strong>{item.name}</strong>
            <span>{item.statusNote}</span>
          </div>
        </div>
      </td>
      <td>{item.owner}</td>
      <td><StatusPill health={item.health} /></td>
      <td className="date-cell">{item.targetDate}</td>
      <td className="date-cell forecast-date-cell">{item.forecastDate}</td>
      <td className={variance > 0 ? "text-critical date-cell" : "variance-ok date-cell"}>
        {variance > 0 ? `+${variance} days` : variance < 0 ? `${variance} days` : "On target"}
      </td>
    </tr>
  );
}

export default function Home() {
  const [dataset, setDataset] = useState<PortfolioDataset>(fakePortfolioData);
  const [dataSource, setDataSource] = useState("Loading sample CSV…");
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState("All themes");
  const [owner, setOwner] = useState("All owners");
  const [health, setHealth] = useState("All health");

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetch("/sample-initiatives-timeline.csv", { cache: "no-store" }),
      fetch("/sample-governance.csv", { cache: "no-store" }),
    ])
      .then(async ([initiativeResponse, governanceResponse]) => {
        if (!initiativeResponse.ok || !governanceResponse.ok) {
          throw new Error("A master CSV was not found.");
        }
        return Promise.all([
          initiativeResponse.text(),
          governanceResponse.text(),
        ]);
      })
      .then(([initiativeCsv, governanceCsv]) => {
        const initiativeResult = parseInitiativeCsvText(initiativeCsv);
        const initiativeKeys = new Set(
          initiativeResult.dataset?.initiatives.map((item) => item.key) ?? [],
        );
        const governanceResult = parseGovernanceCsvText(
          governanceCsv,
          initiativeKeys,
        );
        if (
          !cancelled &&
          initiativeResult.dataset &&
          governanceResult.dataset
        ) {
          setDataset({
            dataAsOf: initiativeResult.dataset.dataAsOf,
            initiatives: applyLifecycleForecasts(
              initiativeResult.dataset.initiatives,
              governanceResult.dataset.lifecycleGates,
            ),
            risks: governanceResult.dataset.risks,
            decisions: governanceResult.dataset.decisions,
            milestones: governanceResult.dataset.milestones,
            lifecycleGates: governanceResult.dataset.lifecycleGates,
          });
          setDataSource("Initiative + Governance masters");
        } else if (!cancelled) {
          setDataSource("Fake data · a master CSV has errors");
        }
      })
      .catch(() => {
        if (!cancelled) setDataSource("Fake data · master CSV unavailable");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const themes = [...new Set(dataset.initiatives.map((item) => item.theme))];
  const owners = [...new Set(dataset.initiatives.map((item) => item.owner))];

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return dataset.initiatives.filter((item) => {
      const matchesQuery =
        !normalized ||
        item.name.toLowerCase().includes(normalized) ||
        item.key.toLowerCase().includes(normalized) ||
        item.owner.toLowerCase().includes(normalized);
      return (
        matchesQuery &&
        (theme === "All themes" || item.theme === theme) &&
        (owner === "All owners" || item.owner === owner) &&
        (health === "All health" || item.health === health)
      );
    });
  }, [dataset.initiatives, health, owner, query, theme]);

  const healthCounts = {
    onTrack: filtered.filter((item) => item.health === "On Track").length,
    attention: filtered.filter((item) => item.health === "Attention").length,
    critical: filtered.filter((item) => item.health === "Critical").length,
  };
  const hasFilters =
    query || theme !== "All themes" || owner !== "All owners" || health !== "All health";
  const initiativeKeys = new Set(
    dataset.initiatives.map((initiative) => initiative.key),
  );
  const governanceInitiativeKeys = new Set(
    [
      ...dataset.risks,
      ...dataset.decisions,
      ...dataset.milestones,
      ...dataset.lifecycleGates,
    ].map(
      (record) => record.initiativeKey,
    ),
  );
  const overdueMilestones = dataset.milestones.filter(
    (milestone) => milestone.milestoneStatus === "Overdue",
  );
  const overdueDecisions = dataset.decisions.filter(
    (decision) => decision.urgency === "Overdue",
  );
  const lateForecasts = filtered.filter((initiative) => {
    const target = parseDashboardDate(initiative.targetDate);
    const forecast = parseDashboardDate(initiative.forecastDate);
    return target && forecast ? forecast > target : false;
  });

  const resetFilters = () => {
    setQuery("");
    setTheme("All themes");
    setOwner("All owners");
    setHealth("All health");
  };

  const handleInitiativeImport = (
    importedDataset: InitiativeMasterDataset,
    fileName: string,
  ) => {
    setDataset((current) => ({
      ...current,
      dataAsOf: importedDataset.dataAsOf,
      initiatives: applyLifecycleForecasts(
        importedDataset.initiatives,
        current.lifecycleGates,
      ),
    }));
    setDataSource(`${fileName} + current Governance master`);
    resetFilters();
  };

  const handleGovernanceImport = (
    importedDataset: GovernanceMasterDataset,
    fileName: string,
  ) => {
    setDataset((current) => ({
      ...current,
      risks: importedDataset.risks,
      decisions: importedDataset.decisions,
      milestones: importedDataset.milestones,
      lifecycleGates: importedDataset.lifecycleGates,
      initiatives: applyLifecycleForecasts(
        current.initiatives,
        importedDataset.lifecycleGates,
      ),
    }));
    setDataSource(`current Initiative master + ${fileName}`);
  };

  return (
    <div className="app-shell">
      <aside className="side-rail" aria-label="Primary navigation">
        <a className="brand-mark" href="#overview" aria-label="ASE dashboard home">
          <span>ASE</span>
          <small>COE</small>
        </a>
        <nav>
          {navItems.map((item, index) => (
            <a
              className={index === 0 ? "active" : ""}
              href={item.href}
              key={item.label}
              title={item.label}
              aria-label={item.label}
            >
              <span>{item.mark}</span>
            </a>
          ))}
        </nav>
        <div className="rail-footer" title="Read-only prototype">RO</div>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <span className="eyebrow">Strategy & Transformation</span>
            <h1>Strategic Delivery Portfolio</h1>
          </div>
          <div className="topbar-meta">
            <span className="prototype-badge">Prototype</span>
            <div className="profile">
              <span>GP</span>
              <div><strong>ASE Team</strong><small>Portfolio view</small></div>
            </div>
          </div>
        </header>

        <section className="hero-band" id="overview">
          <div className="hero-copy">
            <span className="section-number">01 / EXECUTIVE OVERVIEW</span>
            <h2>Clarity on delivery.<br /><em>Focus on intervention.</em></h2>
            <p>Portfolio health, movement and management attention in one view.</p>
          </div>
          <div className="data-stamp">
            <span>Data as of</span>
            <strong>{dataset.dataAsOf}</strong>
            <small><i /> {dataSource} · Manual snapshot</small>
          </div>
        </section>

        <section className="filter-bar" aria-label="Portfolio filters">
          <label className="search-field">
            <span>⌕</span>
            <input
              aria-label="Search initiatives"
              placeholder="Search initiative, key or owner"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label>
            <span className="sr-only">Theme</span>
            <select value={theme} onChange={(event) => setTheme(event.target.value)}>
              <option>All themes</option>
              {themes.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Owner</span>
            <select value={owner} onChange={(event) => setOwner(event.target.value)}>
              <option>All owners</option>
              {owners.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Health</span>
            <select value={health} onChange={(event) => setHealth(event.target.value)}>
              <option>All health</option>
              <option>On Track</option>
              <option>Attention</option>
              <option>Critical</option>
            </select>
          </label>
          <button className="reset-button" onClick={resetFilters} disabled={!hasFilters}>
            Reset
          </button>
        </section>

        <div className="content">
          <section className="kpi-grid" aria-label="Portfolio KPI cards">
            <KpiCard
              label="Leadership attention"
              value={healthCounts.attention + healthCounts.critical}
              detail={`${healthCounts.attention} attention · ${healthCounts.critical} critical`}
              tone="warning"
              index="01"
            />
            <KpiCard
              label="Critical initiatives"
              value={healthCounts.critical}
              detail="Immediate intervention required"
              tone="critical"
              index="02"
            />
            <KpiCard
              label="Overdue decisions"
              value={overdueDecisions.length}
              detail={`${dataset.decisions.length} open leadership decisions`}
              tone={overdueDecisions.length ? "critical" : "positive"}
              index="03"
            />
            <KpiCard
              label="Forecast late"
              value={lateForecasts.length}
              detail={`${filtered.length - lateForecasts.length} initiatives on target`}
              tone={lateForecasts.length ? "warning" : "positive"}
              index="04"
            />
          </section>

          <section className="attention-grid" id="actions" aria-label="Leadership action queue">
            <article className="attention-card" id="decisions">
              <div className="attention-heading">
                <div><span className="section-number dark">02 / DECISION</span><h3>Leadership decisions</h3></div>
                <span className="count-badge">{dataset.decisions.length}</span>
              </div>
              <div className="attention-list">
                {dataset.decisions.map((decision) => (
                  <div className="attention-item" key={decision.key}>
                    <span className={`decision-mark ${decision.urgency === "Overdue" ? "overdue" : ""}`}>
                      {decision.urgency === "Overdue" ? "!" : "→"}
                    </span>
                    <div><strong>{decision.title}</strong><p>{decision.initiativeKey} · {decision.owner}</p></div>
                    <span className={`due-date ${decision.urgency === "Overdue" ? "text-critical" : ""}`}>{decision.due}</span>
                  </div>
                ))}
              </div>
              <div className="card-foot">{overdueDecisions.length} overdue · leadership action required</div>
            </article>

            <article className="attention-card" id="risks">
              <div className="attention-heading">
                <div><span className="section-number dark">03 / RISK</span><h3>Critical portfolio risks</h3></div>
                <span className="count-badge">{dataset.risks.length}</span>
              </div>
              <div className="attention-list">
                {dataset.risks.map((risk) => (
                  <div className="attention-item" key={risk.key}>
                    <span className={`severity severity-${risk.rating.toLowerCase()}`}>{risk.rating}</span>
                    <div><strong>{risk.title}</strong><p>{risk.initiativeKey} · {risk.owner}</p></div>
                    <span className="due-date">Due {risk.due}</span>
                  </div>
                ))}
              </div>
              <div className="card-foot">High and critical risks with named owners</div>
            </article>

            <article className="attention-card">
              <div className="attention-heading">
                <div><span className="section-number dark">04 / MILESTONE</span><h3>Overdue milestones</h3></div>
                <span className="count-badge">{overdueMilestones.length}</span>
              </div>
              <div className="attention-list">
                {overdueMilestones.map((milestone) => (
                  <div className="attention-item" key={milestone.key}>
                    <span className="days-late">{milestone.daysOverdue}<small>days</small></span>
                    <div><strong>{milestone.title}</strong><p>{milestone.initiativeKey} · {milestone.owner}</p></div>
                    <span className="due-date">{milestone.due}</span>
                  </div>
                ))}
              </div>
              <div className="card-foot">Ordered by days overdue</div>
            </article>
          </section>

          <section className="panel portfolio-panel" id="portfolio">
            <div className="panel-heading portfolio-heading">
              <div>
                <span className="section-number dark">05 / PORTFOLIO</span>
                <h3>Initiatives requiring oversight</h3>
                <p>Accountability, health and delivery-date movement in one compact view.</p>
              </div>
              <div className="result-count"><strong>{filtered.length}</strong><span>results</span></div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Initiative</th>
                    <th>Owner</th>
                    <th>Health</th>
                    <th>Target</th>
                    <th>Forecast</th>
                    <th>Variance</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => <PortfolioRow item={item} key={item.key} />)}
                </tbody>
              </table>
              {!filtered.length && (
                <div className="empty-table">
                  <strong>No initiatives found</strong>
                  <span>Adjust the filters or reset the view.</span>
                </div>
              )}
            </div>
          </section>

          <ExecutiveTimeline
            initiatives={filtered}
            milestones={dataset.milestones}
            lifecycleGates={dataset.lifecycleGates}
            dataAsOf={dataset.dataAsOf}
          />

          <details className="data-admin-panel">
            <summary>Data administration</summary>
            <p>Upload validated initiative and governance files. This control is intentionally kept outside the leadership view.</p>
            <MasterDataImportPanel
              initiativeKeys={initiativeKeys}
              governanceInitiativeKeys={governanceInitiativeKeys}
              onInitiativeImport={handleInitiativeImport}
              onGovernanceImport={handleGovernanceImport}
            />
          </details>

          <footer className="dashboard-footer">
            <div><strong>ASE Strategic Delivery Portfolio</strong><span>Local prototype · {dataSource}</span></div>
            <p>CSV files are processed locally in the browser and are not stored after the page is closed.</p>
          </footer>
        </div>
      </main>
    </div>
  );
}
