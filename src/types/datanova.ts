export type UserRole = 'ADMIN' | 'JUDGE';
export type JudgeId = 'judge_1' | 'judge_2';
export type JudgeLabel = 'Judge 1' | 'Judge 2';
export type RegistrationMethod = 'ONLINE_QR' | 'MANUAL';
export type RegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type PptStatus = 'NOT_SUBMITTED' | 'SUBMITTED' | 'VERIFIED';
export type EvaluationStatus = 'DRAFT' | 'SUBMITTED';

export interface AuthUser {
  uid: string;
  email: string;
  role: UserRole;
  displayName: string;
  isActive: boolean;
}

export interface EventCriterion {
  key: 'technicalDepth' | 'innovation' | 'problemIdentification' | 'resultsDemonstration' | 'presentationQA';
  label: string;
  description: string;
  maxMarks: number;
}

export const EVALUATION_CRITERIA: EventCriterion[] = [
  {
    key: 'technicalDepth',
    label: 'Technical Depth & Implementation',
    description: 'Architecture quality, algorithmic rigor, engineering execution, and technical complexity.',
    maxMarks: 25,
  },
  {
    key: 'innovation',
    label: 'Innovation & Creativity',
    description: 'Originality of the concept, creative problem-solving approach, and novelty.',
    maxMarks: 20,
  },
  {
    key: 'problemIdentification',
    label: 'Problem Identification & Practical Application',
    description: 'Clarity of problem statement, real-world relevance, and practical viability.',
    maxMarks: 20,
  },
  {
    key: 'resultsDemonstration',
    label: 'Results & Demonstration',
    description: 'Live physical demonstration quality, accuracy of outcomes, and validation.',
    maxMarks: 20,
  },
  {
    key: 'presentationQA',
    label: 'Presentation & Q&A Performance',
    description: 'Clarity within the 3-minute presentation and accuracy during the 1-minute Q&A.',
    maxMarks: 15,
  },
];

export const PRESENTATION_FORMAT = [
  { phase: 'Technical Preparation', duration: '1 minute' },
  { phase: 'Project Presentation', duration: '3 minutes' },
  { phase: 'Questions and Answers', duration: '1 minute' },
];

export interface PublicEventInfo {
  eventName: string;
  eventCategory: string;
  eventStartTime: string;
  eventEndTime: string;
  presentationStartTime: string;
  presentationEndTime: string;
  maximumTeamSize: number;
  registrationOpen: boolean;
  pptMaximumFileSizeMb: number;
  eventInformation: string;
}

export interface EventSettings extends PublicEventInfo {
  registrationUrl: string;
  resultsFinalized: boolean;
  resultsFinalizedAt: string | null;
  updatedAt: string;
}

export interface ParticipantRecord {
  name: string;
  mobile: string;
  email: string;
}

export interface TeamRecord {
  teamId: string;
  teamName: string;
  collegeName: string;
  department: string;
  projectTitle: string;
  participant1: ParticipantRecord;
  participant2: ParticipantRecord;
  registrationMethod: RegistrationMethod;
  registrationStatus: RegistrationStatus;
  pptStatus: PptStatus;
  pptFileName: string | null;
  pptFileSize: number | null;
  pptUploadedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CriteriaFeedback {
  technicalDepth?: string;
  innovation?: string;
  problemIdentification?: string;
  resultsDemonstration?: string;
  presentationQA?: string;
}

export interface EvaluationRecord {
  evaluationId: string;
  teamId: string;
  judgeId: JudgeId;
  judgeLabel: JudgeLabel;
  technicalDepth: number;
  innovation: number;
  problemIdentification: number;
  resultsDemonstration: number;
  presentationQA: number;
  totalScore: number;
  feedback: string;
  criteriaFeedback: CriteriaFeedback;
  status: EvaluationStatus;
  createdAt: string;
  submittedAt: string | null;
  updatedAt: string;
}

export interface JudgeAccountSummary {
  uid: JudgeId;
  displayName: JudgeLabel;
  email: string | null;
  isProvisioned: boolean;
  isActive: boolean;
  totalAssignedTeams: number;
  completedEvaluations: number;
  pendingEvaluations: number;
  draftEvaluations: number;
  updatedAt: string;
}

export interface AdminEvaluationSummaryRow {
  team: TeamRecord;
  judge1: EvaluationRecord | null;
  judge2: EvaluationRecord | null;
  averageScore: number | null;
}

export interface ResultRow {
  rank: number | null;
  isTied: boolean;
  teamId: string;
  teamName: string;
  collegeName: string;
  department: string;
  projectTitle: string;
  judge1Score: number | null;
  judge1Status: EvaluationStatus | 'PENDING';
  judge2Score: number | null;
  judge2Status: EvaluationStatus | 'PENDING';
  finalAverage: number | null;
  resultStatus: 'READY' | 'PENDING';
  judge1Feedback: string | null;
  judge2Feedback: string | null;
}

export interface AuditLogEntry {
  id: number;
  action: string;
  actorId: string;
  actorLabel: string;
  targetType: string;
  targetId: string;
  description: string;
  timestamp: string;
}

export interface AdminDashboardData {
  stats: {
    totalTeams: number;
    totalParticipants: number;
    approvedTeams: number;
    pendingRegistrations: number;
    rejectedTeams: number;
    pptsSubmitted: number;
    pptsVerified: number;
    pptsPending: number;
    evaluationsCompleted: number;
  };
  judge1Progress: {
    judgeLabel: 'Judge 1';
    assignedTeams: number;
    completedEvaluations: number;
    pendingEvaluations: number;
    isProvisioned: boolean;
    isActive: boolean;
  };
  judge2Progress: {
    judgeLabel: 'Judge 2';
    assignedTeams: number;
    completedEvaluations: number;
    pendingEvaluations: number;
    isProvisioned: boolean;
    isActive: boolean;
  };
  recentRegistrations: TeamRecord[];
  eventSettings: EventSettings;
}

export interface JudgeTeamRow {
  team: TeamRecord;
  myEvaluation: EvaluationRecord | null;
}

export interface JudgeDashboardData {
  judgeId: JudgeId;
  judgeLabel: JudgeLabel;
  stats: {
    totalParticipatingTeams: number;
    completedEvaluations: number;
    pendingEvaluations: number;
  };
  teams: JudgeTeamRow[];
}
