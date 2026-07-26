# ASE Strategic Delivery Dashboard

A local, read-only React prototype for strategic portfolio and team reporting.

## Run locally

Requirements:

- Node.js 22.13 or newer
- npm

From the `dashboard` folder:

1. Install dependencies with `npm install`
2. Start the prototype with `npm run dev`
3. Open `http://localhost:3000`

Run `npm test` to verify the production build and CSV validation.

## Three master datasets

The dashboard uses three independent CSV masters.

### 1. Initiative master

File: `public/sample-initiatives-timeline.csv`

One row per initiative. It contains initiative identity, strategic theme, owner, health, lifecycle, progress, start date, target date, forecast date, timeline status and management commentary.

### 2. Governance master

File: `public/sample-governance.csv`

One row per Risk, Decision, Milestone or Lifecycle Gate. Every row links to the Initiative master through `initiative_key`. Milestone rows hold their type, planned date, forecast date, actual date, status and criticality.

Every initiative must have seven Lifecycle Gate rows:

1. Discovery
2. Plan & Design
3. Pre-Build Gate
4. Build
5. Pre-Launch Gate
6. Launch
7. Monitor & Refine

Lifecycle Gate rows use `planned_date` as the approved baseline and also contain `forecast_date`, `actual_date`, `stage_status`, `confidence` and `variance_reason`.

The Governance importer rejects:

- References to an unknown initiative
- Missing lifecycle stages
- Duplicate or incorrect sequence numbers
- Planned or forecast dates that do not follow lifecycle order
- More than one active lifecycle stage
- Completed stages without an actual date
- Forecast movement without a variance reason

### 3. Team Delivery & Health master

File: `public/sample-team-weekly-metrics.csv`

One row per team per reporting period. It works for technology, change, project, operations, centre-of-excellence and corporate teams.

## Loading data

The three sample masters load automatically when the dashboard opens. After editing a sample locally, refresh the browser.

Each master also has a separate manual CSV upload control. Files are validated locally before the dashboard changes. Manual uploads remain in memory only and reset after a browser refresh.

The dashboard never ranks teams by work-item volume because teams define different kinds of work units.

## Timeline

The executive timeline uses the Initiative and Governance masters. It does not need a fourth CSV:

- The 12-month roadmap starts from `start_date` in the Initiative master and builds each coloured lifecycle segment from the linked Lifecycle Gate forecasts.
- The grey line shows the approved lifecycle baseline from `planned_date`.
- The final lifecycle forecast updates the Initiative forecast shown in the portfolio table.
- The 90-day outlook uses milestone rows from the Governance master.
- The existing portfolio filters also filter the roadmap.
- The timeline shows portfolio-level outcomes and gates, not task-level activity.
