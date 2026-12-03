// Core domain model for planning English lessons.
// Framework-agnostic: no React, no Supabase, no network. Reusable on any platform.

export type CEFRLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type Skill =
  | "listening" | "speaking" | "reading" | "writing"
  | "grammar" | "vocabulary" | "pronunciation";

/** Well-known lesson shapes teachers use for language classes. */
export type Framework =
  | "PPP"   // Present, Practise, Produce
  | "TTT"   // Test, Teach, Test
  | "TBL"   // Task-based learning
  | "ESA"   // Engage, Study, Activate
  | "EXAM"; // Exam skills (e.g. IELTS) practice

export type Interaction = "T-S" | "S-S" | "individual" | "group";

export type AgeGroup = "kids" | "teens" | "adults";

export interface Activity {
  id: string;
  title: string;
  skills: Skill[];
  levels: CEFRLevel[];
  minutes: number;
  interaction: Interaction;
  /** Works for one-to-one online lessons (no classmates). */
  oneToOne: boolean;
  online: boolean;
  ages: AgeGroup[];
  materials: string[];
  steps: string[];
  tags: string[];
}

export interface Stage {
  key: string;            // e.g. "present"
  name: string;           // display name
  purpose: string;        // why this stage exists
  minutes: number;
  interaction: Interaction;
  activityIds: string[];
  teacherNotes?: string;
}

export interface TargetLanguage {
  grammar: string[];      // e.g. ["present perfect for experience"]
  vocabulary: string[];   // e.g. ["travel words"]
  functions: string[];    // e.g. ["talking about past experiences"]
}

export interface Objective {
  skill: Skill;
  canDo: string;          // "Students can ..."
}

export interface LessonPlan {
  version: 1;
  title: string;
  level: CEFRLevel;
  framework: Framework;
  minutes: number;
  ages: AgeGroup;
  oneToOne: boolean;
  online: boolean;
  learnerNotes: string;   // needs, interests, weak points
  objectives: Objective[];
  target: TargetLanguage;
  stages: Stage[];
  materials: string[];
  homework: string;
  assessment: string;     // how the teacher checks the objectives were met
  createdAt: string;
}

export interface PlanInput {
  title: string;
  level: CEFRLevel;
  framework: Framework;
  minutes: number;
  ages: AgeGroup;
  oneToOne: boolean;
  online: boolean;
  focus: Skill[];
  target?: Partial<TargetLanguage>;
  learnerNotes?: string;
}

export interface PlanIssue {
  severity: "error" | "warning";
  message: string;
}
