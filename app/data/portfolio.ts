export type Health = "On Track" | "Attention" | "Critical";
export type Lifecycle =
  | "Discovery"
  | "Plan & Design"
  | "Pre-Build Gate"
  | "Build"
  | "Pre-Launch Gate"
  | "Launch"
  | "Monitor & Refine";
export type TimelineStatus = "Not Started" | "Active" | "Complete" | "On Hold";
export type LifecycleConfidence = "High" | "Medium" | "Low";
export type MilestoneStatus = "Upcoming" | "At Risk" | "Overdue" | "Complete";
export type MilestoneCriticality = "Critical" | "Major" | "Standard";

export type Initiative = {
  key: string;
  name: string;
  theme: string;
  owner: string;
  health: Health;
  stage: Lifecycle;
  progress: number;
  startDate: string;
  targetDate: string;
  forecastDate: string;
  timelineStatus: TimelineStatus;
  trend: number[];
  statusNote: string;
};

export type Risk = {
  key: string;
  initiativeKey: string;
  title: string;
  rating: "Critical" | "High";
  owner: string;
  due: string;
};

export type Decision = {
  key: string;
  initiativeKey: string;
  title: string;
  owner: string;
  due: string;
  urgency: "Overdue" | "Due soon";
};

export type Milestone = {
  key: string;
  initiativeKey: string;
  title: string;
  owner: string;
  due: string;
  daysOverdue: number;
  milestoneType: string;
  plannedDate: string;
  forecastDate: string;
  actualDate: string;
  milestoneStatus: MilestoneStatus;
  criticality: MilestoneCriticality;
};

export type LifecycleGate = {
  key: string;
  initiativeKey: string;
  stage: Lifecycle;
  sequence: number;
  owner: string;
  plannedDate: string;
  forecastDate: string;
  actualDate: string;
  status: TimelineStatus;
  confidence: LifecycleConfidence;
  varianceReason: string;
};

export type PortfolioDataset = {
  dataAsOf: string;
  initiatives: Initiative[];
  risks: Risk[];
  decisions: Decision[];
  milestones: Milestone[];
  lifecycleGates: LifecycleGate[];
};

export type InitiativeMasterDataset = {
  dataAsOf: string;
  initiatives: Initiative[];
};

export type GovernanceMasterDataset = {
  dataAsOf: string;
  risks: Risk[];
  decisions: Decision[];
  milestones: Milestone[];
  lifecycleGates: LifecycleGate[];
};

// This object is the prototype data adapter. A future CSV importer can validate
// an export and return the same PortfolioDataset shape without changing the UI.
export const fakePortfolioData: PortfolioDataset = {
  dataAsOf: "26 July 2026, 5:30 PM WIB",
  initiatives: [
    {
      key: "ASE-101",
      name: "Customer Onboarding Simplification",
      theme: "Customer Experience",
      owner: "Nur Aisyah",
      health: "On Track",
      stage: "Build",
      progress: 68,
      startDate: "01 Mar 2026",
      targetDate: "18 Dec 2026",
      forecastDate: "18 Dec 2026",
      timelineStatus: "Active",
      trend: [41, 47, 53, 61, 68],
      statusNote: "Pilot scope confirmed across three channels.",
    },
    {
      key: "ASE-102",
      name: "SME Credit Journey Redesign",
      theme: "Growth",
      owner: "Farid Rahman",
      health: "Attention",
      stage: "Plan & Design",
      progress: 37,
      startDate: "15 Apr 2026",
      targetDate: "12 Feb 2027",
      forecastDate: "05 Mar 2027",
      timelineStatus: "Active",
      trend: [24, 28, 31, 34, 37],
      statusNote: "Credit policy decision is holding the design baseline.",
    },
    {
      key: "ASE-103",
      name: "Branch Service Model 2.0",
      theme: "Operational Excellence",
      owner: "Mei Ling Tan",
      health: "On Track",
      stage: "Pre-Launch Gate",
      progress: 82,
      startDate: "05 Jan 2026",
      targetDate: "30 Sep 2026",
      forecastDate: "30 Sep 2026",
      timelineStatus: "Active",
      trend: [57, 64, 69, 76, 82],
      statusNote: "Readiness review completed for the first 20 branches.",
    },
    {
      key: "ASE-104",
      name: "Enterprise Ways of Working",
      theme: "Future Ready",
      owner: "Hakim Zulkifli",
      health: "Attention",
      stage: "Build",
      progress: 54,
      startDate: "01 Feb 2026",
      targetDate: "28 Nov 2026",
      forecastDate: "12 Dec 2026",
      timelineStatus: "Active",
      trend: [45, 48, 51, 52, 54],
      statusNote: "Adoption varies across TDTs; coaching capacity is constrained.",
    },
    {
      key: "ASE-105",
      name: "Digital Sales Acceleration",
      theme: "Growth",
      owner: "Siti Hajar",
      health: "Critical",
      stage: "Build",
      progress: 43,
      startDate: "10 Jan 2026",
      targetDate: "15 Oct 2026",
      forecastDate: "20 Nov 2026",
      timelineStatus: "Active",
      trend: [34, 38, 41, 42, 43],
      statusNote: "Vendor integration delay threatens the launch window.",
    },
    {
      key: "ASE-106",
      name: "Process Simplification Factory",
      theme: "Operational Excellence",
      owner: "Daniel Wong",
      health: "On Track",
      stage: "Monitor & Refine",
      progress: 91,
      startDate: "01 Nov 2025",
      targetDate: "22 Aug 2026",
      forecastDate: "22 Aug 2026",
      timelineStatus: "Active",
      trend: [70, 76, 81, 87, 91],
      statusNote: "Benefits tracking is active for six redesigned processes.",
    },
    {
      key: "ASE-107",
      name: "Strategic Workforce Capability",
      theme: "Future Ready",
      owner: "Amira Khalid",
      health: "Attention",
      stage: "Discovery",
      progress: 18,
      startDate: "01 Jul 2026",
      targetDate: "31 Mar 2027",
      forecastDate: "30 Apr 2027",
      timelineStatus: "Active",
      trend: [6, 9, 12, 15, 18],
      statusNote: "Role taxonomy needs alignment before capability assessment.",
    },
    {
      key: "ASE-108",
      name: "Sustainability Data Foundation",
      theme: "Responsible Banking",
      owner: "Raj Kumar",
      health: "On Track",
      stage: "Plan & Design",
      progress: 29,
      startDate: "01 Jun 2026",
      targetDate: "30 Apr 2027",
      forecastDate: "30 Apr 2027",
      timelineStatus: "Active",
      trend: [8, 13, 18, 24, 29],
      statusNote: "Data ownership and priority use cases have been agreed.",
    },
  ],
  risks: [
    {
      key: "RSK-041",
      initiativeKey: "ASE-105",
      title: "Vendor API certification may miss launch window",
      rating: "Critical",
      owner: "Siti Hajar",
      due: "02 Aug",
    },
    {
      key: "RSK-039",
      initiativeKey: "ASE-104",
      title: "Insufficient coaching capacity across TDTs",
      rating: "High",
      owner: "Hakim Zulkifli",
      due: "09 Aug",
    },
    {
      key: "RSK-036",
      initiativeKey: "ASE-102",
      title: "Credit policy scope may extend design cycle",
      rating: "High",
      owner: "Farid Rahman",
      due: "12 Aug",
    },
  ],
  decisions: [
    {
      key: "DEC-024",
      initiativeKey: "ASE-102",
      title: "Approve SME credit policy exceptions for pilot",
      owner: "Credit Committee",
      due: "24 Jul",
      urgency: "Overdue",
    },
    {
      key: "DEC-027",
      initiativeKey: "ASE-105",
      title: "Select fallback launch scope",
      owner: "SteerCo",
      due: "29 Jul",
      urgency: "Due soon",
    },
    {
      key: "DEC-029",
      initiativeKey: "ASE-107",
      title: "Confirm enterprise role taxonomy owner",
      owner: "People Council",
      due: "01 Aug",
      urgency: "Due soon",
    },
  ],
  milestones: [
    {
      key: "MLS-118",
      initiativeKey: "ASE-105",
      title: "Complete partner integration test",
      owner: "Digital Sales",
      due: "18 Jul",
      daysOverdue: 8,
      milestoneType: "Gate",
      plannedDate: "18 Jul 2026",
      forecastDate: "18 Jul 2026",
      actualDate: "",
      milestoneStatus: "Overdue",
      criticality: "Critical",
    },
    {
      key: "MLS-111",
      initiativeKey: "ASE-104",
      title: "Wave 2 TDT adoption baseline",
      owner: "Transformation Office",
      due: "21 Jul",
      daysOverdue: 5,
      milestoneType: "Review",
      plannedDate: "21 Jul 2026",
      forecastDate: "21 Jul 2026",
      actualDate: "",
      milestoneStatus: "Overdue",
      criticality: "Major",
    },
    {
      key: "MLS-107",
      initiativeKey: "ASE-102",
      title: "Agree future-state credit journey",
      owner: "SME Banking",
      due: "23 Jul",
      daysOverdue: 3,
      milestoneType: "Approval",
      plannedDate: "23 Jul 2026",
      forecastDate: "23 Jul 2026",
      actualDate: "",
      milestoneStatus: "Overdue",
      criticality: "Major",
    },
  ],
  lifecycleGates: [],
};
