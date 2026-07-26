"use client";

import { useRef, useState } from "react";
import type {
  GovernanceMasterDataset,
  InitiativeMasterDataset,
} from "../data/portfolio";
import {
  parseGovernanceCsv,
  type GovernanceImportResult,
} from "../import/governanceCsv";
import {
  parseInitiativeCsv,
  type InitiativeImportResult,
} from "../import/initiativeCsv";

type Props = {
  initiativeKeys: Set<string>;
  governanceInitiativeKeys: Set<string>;
  onInitiativeImport: (dataset: InitiativeMasterDataset, fileName: string) => void;
  onGovernanceImport: (dataset: GovernanceMasterDataset, fileName: string) => void;
};

function ResultPanel({
  title,
  fileName,
  summary,
  errors,
  warnings,
  canApply,
  applyLabel,
  onApply,
  onDismiss,
}: {
  title: string;
  fileName: string;
  summary: string;
  errors: string[];
  warnings: string[];
  canApply: boolean;
  applyLabel: string;
  onApply: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      className={`import-result master-import-result ${errors.length ? "import-error" : "import-success"}`}
      role="status"
    >
      <div className="import-result-title">
        <strong>{errors.length ? `${title} needs correction` : `${title} is ready`}</strong>
        <span>{fileName} · {summary}</span>
      </div>
      {(errors.length > 0 || warnings.length > 0) && (
        <ul className="import-messages">
          {errors.slice(0, 6).map((message) => (
            <li className="message-error" key={message}>{message}</li>
          ))}
          {warnings.map((message) => (
            <li className="message-warning" key={message}>{message}</li>
          ))}
          {errors.length > 6 && (
            <li className="message-error">Plus {errors.length - 6} more errors.</li>
          )}
        </ul>
      )}
      <div className="import-result-actions">
        <button type="button" className="cancel-import" onClick={onDismiss}>
          Dismiss
        </button>
        {canApply && (
          <button type="button" className="confirm-import" onClick={onApply}>
            {applyLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function MasterDataImportPanel({
  initiativeKeys,
  governanceInitiativeKeys,
  onInitiativeImport,
  onGovernanceImport,
}: Props) {
  const initiativeInput = useRef<HTMLInputElement>(null);
  const governanceInput = useRef<HTMLInputElement>(null);
  const [initiativeResult, setInitiativeResult] =
    useState<InitiativeImportResult | null>(null);
  const [governanceResult, setGovernanceResult] =
    useState<GovernanceImportResult | null>(null);
  const [initiativeFileName, setInitiativeFileName] = useState("");
  const [governanceFileName, setGovernanceFileName] = useState("");
  const [reading, setReading] = useState<"initiative" | "governance" | null>(null);

  const readInitiatives = async (file?: File) => {
    if (!file) return;
    setReading("initiative");
    setInitiativeFileName(file.name);
    try {
      const result = await parseInitiativeCsv(file);
      if (result.dataset) {
        const uploadedKeys = new Set(
          result.dataset.initiatives.map((initiative) => initiative.key),
        );
        const missingReferences = [...governanceInitiativeKeys].filter(
          (key) => !uploadedKeys.has(key),
        );
        if (missingReferences.length) {
          result.errors.push(
            `The current governance master references missing initiatives: ${missingReferences.join(", ")}.`,
          );
          result.dataset = null;
        }
      }
      setInitiativeResult(result);
      setGovernanceResult(null);
    } catch {
      setInitiativeResult({
        dataset: null,
        errors: ["The initiative file could not be read as CSV."],
        warnings: [],
        rowCount: 0,
      });
    } finally {
      setReading(null);
      if (initiativeInput.current) initiativeInput.current.value = "";
    }
  };

  const readGovernance = async (file?: File) => {
    if (!file) return;
    setReading("governance");
    setGovernanceFileName(file.name);
    try {
      setGovernanceResult(await parseGovernanceCsv(file, initiativeKeys));
      setInitiativeResult(null);
    } catch {
      setGovernanceResult({
        dataset: null,
        errors: ["The governance file could not be read as CSV."],
        warnings: [],
        rowCount: 0,
        counts: { risks: 0, decisions: 0, milestones: 0, lifecycleGates: 0 },
      });
    } finally {
      setReading(null);
      if (governanceInput.current) governanceInput.current.value = "";
    }
  };

  return (
    <section className="import-panel master-import-panel" aria-labelledby="master-import-title">
      <div className="import-copy">
        <span className="import-mark">DATA</span>
        <div>
          <strong id="master-import-title">Three independent master datasets</strong>
          <span>Initiatives and governance validate separately. Team data is managed in its own section.</span>
        </div>
      </div>

      <div className="master-file-actions">
        <div>
          <strong>Initiative master</strong>
          <span>Identity, health, lifecycle and progress</span>
          <div>
            <a href="/sample-initiatives-timeline.csv" download>Sample</a>
            <label>
              {reading === "initiative" ? "Checking…" : "Choose CSV"}
              <input
                ref={initiativeInput}
                type="file"
                accept=".csv,text/csv"
                disabled={reading !== null}
                onChange={(event) => readInitiatives(event.target.files?.[0])}
              />
            </label>
          </div>
        </div>
        <div>
          <strong>Governance master</strong>
          <span>Risks, decisions, milestones and lifecycle gates</span>
          <div>
            <a href="/sample-governance.csv" download>Sample</a>
            <label>
              {reading === "governance" ? "Checking…" : "Choose CSV"}
              <input
                ref={governanceInput}
                type="file"
                accept=".csv,text/csv"
                disabled={reading !== null}
                onChange={(event) => readGovernance(event.target.files?.[0])}
              />
            </label>
          </div>
        </div>
      </div>

      {initiativeResult && (
        <ResultPanel
          title="Initiative master"
          fileName={initiativeFileName}
          summary={`${initiativeResult.rowCount} initiatives`}
          errors={initiativeResult.errors}
          warnings={initiativeResult.warnings}
          canApply={Boolean(initiativeResult.dataset)}
          applyLabel="Use initiatives"
          onDismiss={() => setInitiativeResult(null)}
          onApply={() => {
            if (initiativeResult.dataset) {
              onInitiativeImport(initiativeResult.dataset, initiativeFileName);
              setInitiativeResult(null);
            }
          }}
        />
      )}

      {governanceResult && (
        <ResultPanel
          title="Governance master"
          fileName={governanceFileName}
          summary={`${governanceResult.counts.risks} risks · ${governanceResult.counts.decisions} decisions · ${governanceResult.counts.milestones} milestones · ${governanceResult.counts.lifecycleGates} lifecycle gates`}
          errors={governanceResult.errors}
          warnings={governanceResult.warnings}
          canApply={Boolean(governanceResult.dataset)}
          applyLabel="Use governance"
          onDismiss={() => setGovernanceResult(null)}
          onApply={() => {
            if (governanceResult.dataset) {
              onGovernanceImport(governanceResult.dataset, governanceFileName);
              setGovernanceResult(null);
            }
          }}
        />
      )}
    </section>
  );
}
