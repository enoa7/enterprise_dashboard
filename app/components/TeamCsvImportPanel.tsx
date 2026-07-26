"use client";

import { useRef, useState } from "react";
import type { TeamMetricsDataset } from "../data/teamMetrics";
import {
  parseTeamMetricsCsv,
  type TeamMetricsImportResult,
} from "../import/teamMetricsCsv";

type Props = {
  onImport: (dataset: TeamMetricsDataset, fileName: string) => void;
};

export function TeamCsvImportPanel({ onImport }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<TeamMetricsImportResult | null>(null);
  const [fileName, setFileName] = useState("");
  const [isReading, setIsReading] = useState(false);

  const readFile = async (file?: File) => {
    if (!file) return;
    setIsReading(true);
    setFileName(file.name);
    try {
      setResult(await parseTeamMetricsCsv(file));
    } catch {
      setResult({
        dataset: null,
        errors: ["The selected file could not be read as a team metrics CSV."],
        warnings: [],
        rowCount: 0,
        teamCount: 0,
      });
    } finally {
      setIsReading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const applyImport = () => {
    if (!result?.dataset) return;
    onImport(result.dataset, fileName);
    setResult(null);
  };

  return (
    <div className="team-import-wrapper">
      <div className="team-import-controls">
        <a href="/sample-team-weekly-metrics.csv" download>
          Download team sample
        </a>
        <label>
          {isReading ? "Checking…" : "Choose team CSV"}
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            disabled={isReading}
            onChange={(event) => readFile(event.target.files?.[0])}
          />
        </label>
      </div>
      {result && (
        <div
          className={`import-result team-import-result ${result.errors.length ? "import-error" : "import-success"}`}
          role="status"
        >
          <div className="import-result-title">
            <strong>{result.errors.length ? "Team file needs correction" : "Team file is ready"}</strong>
            <span>{fileName} · {result.rowCount} rows · {result.teamCount} teams</span>
          </div>
          {(result.errors.length > 0 || result.warnings.length > 0) && (
            <ul className="import-messages">
              {result.errors.slice(0, 6).map((message) => (
                <li className="message-error" key={message}>{message}</li>
              ))}
              {result.warnings.map((message) => (
                <li className="message-warning" key={message}>{message}</li>
              ))}
              {result.errors.length > 6 && (
                <li className="message-error">
                  Plus {result.errors.length - 6} more errors.
                </li>
              )}
            </ul>
          )}
          <div className="import-result-actions">
            <button type="button" className="cancel-import" onClick={() => setResult(null)}>
              Dismiss
            </button>
            {result.dataset && (
              <button type="button" className="confirm-import" onClick={applyImport}>
                Use team data
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
