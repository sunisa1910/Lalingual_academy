import type { Activity, AgeGroup, CEFRLevel, Skill } from "./types.ts";

const ALL: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const ALL_AGES: AgeGroup[] = ["kids", "teens", "adults"];

/** Starter activity bank. Extend per platform; ids must stay stable. */
export const ACTIVITIES: Activity[] = [
  {
    id: "picture-talk", title: "Picture talk", skills: ["speaking", "vocabulary"], levels: ALL, minutes: 5,
    interaction: "T-S", oneToOne: true, online: true, ages: ALL_AGES, materials: ["One photo linked to the topic"],
    steps: ["Share a photo on screen", "Ask: What can you see? What is happening?", "Feed in 3–5 topic words"], tags: ["warmup", "engage"],
  },
  {
    id: "guided-discovery", title: "Guided discovery", skills: ["grammar"], levels: ["A2", "B1", "B2", "C1"], minutes: 10,
    interaction: "individual", oneToOne: true, online: true, ages: ["teens", "adults"], materials: ["Short text with the target form", "3 concept-check questions"],
    steps: ["Students read and underline the form", "Answer concept-check questions", "Elicit the rule together"], tags: ["present", "study", "teach"],
  },
  {
    id: "flashcard-drill", title: "Flashcards + drill", skills: ["vocabulary", "pronunciation"], levels: ["A1", "A2"], minutes: 8,
    interaction: "T-S", oneToOne: true, online: true, ages: ["kids", "teens"], materials: ["Picture flashcards (slides)"],
    steps: ["Show card, model the word", "Choral then individual repetition", "Hide-and-guess game"], tags: ["present", "study"],
  },
  {
    id: "gap-fill", title: "Gap-fill", skills: ["grammar", "vocabulary"], levels: ALL, minutes: 8,
    interaction: "individual", oneToOne: true, online: true, ages: ALL_AGES, materials: ["Worksheet (PDF)"],
    steps: ["Students complete alone", "Check answers, ask why", "Drill problem items"], tags: ["practise", "study"],
  },
  {
    id: "info-gap", title: "Information gap", skills: ["speaking", "listening"], levels: ["A2", "B1", "B2", "C1"], minutes: 12,
    interaction: "S-S", oneToOne: true, online: true, ages: ALL_AGES, materials: ["Card A / Card B with missing information"],
    steps: ["Teacher and student each hold one card", "Ask questions to fill the gaps", "Compare cards"], tags: ["produce", "activate", "task"],
  },
  {
    id: "role-play", title: "Role-play", skills: ["speaking"], levels: ["A2", "B1", "B2", "C1", "C2"], minutes: 12,
    interaction: "S-S", oneToOne: true, online: true, ages: ALL_AGES, materials: ["Role cards"],
    steps: ["Set the scene and goal", "Prepare 2 minutes", "Perform; teacher notes errors"], tags: ["produce", "activate", "task"],
  },
  {
    id: "listen-gist-detail", title: "Listen for gist, then detail", skills: ["listening"], levels: ALL, minutes: 12,
    interaction: "individual", oneToOne: true, online: true, ages: ALL_AGES, materials: ["Audio or video clip", "Gist question", "Detail questions"],
    steps: ["Predict from title", "Listen once for gist", "Listen again for detail", "Check and discuss"], tags: ["receptive", "pretask", "model"],
  },
  {
    id: "read-and-react", title: "Read and react", skills: ["reading", "speaking"], levels: ["A2", "B1", "B2", "C1", "C2"], minutes: 12,
    interaction: "individual", oneToOne: true, online: true, ages: ["teens", "adults"], materials: ["Short article"],
    steps: ["Skim for main idea (1 min)", "Scan for 3 facts", "Discuss opinion questions"], tags: ["receptive", "pretask"],
  },
  {
    id: "error-auction", title: "Error correction round", skills: ["grammar"], levels: ["A2", "B1", "B2", "C1"], minutes: 6,
    interaction: "T-S", oneToOne: true, online: true, ages: ["teens", "adults"], materials: ["5 sentences the student said in class"],
    steps: ["Show sentences, some wrong", "Student finds and fixes errors", "Praise correct ones"], tags: ["wrapup", "feedback"],
  },
  {
    id: "exit-ticket", title: "Exit ticket", skills: ["writing"], levels: ALL, minutes: 4,
    interaction: "individual", oneToOne: true, online: true, ages: ALL_AGES, materials: ["Chat box or slide"],
    steps: ["Student writes 2 sentences using today's language", "Teacher checks quickly"], tags: ["wrapup"],
  },
  {
    id: "timed-writing", title: "Timed writing (exam style)", skills: ["writing"], levels: ["B1", "B2", "C1", "C2"], minutes: 20,
    interaction: "individual", oneToOne: true, online: true, ages: ["teens", "adults"], materials: ["Exam prompt", "Timer"],
    steps: ["Plan for 3 minutes", "Write under time limit", "Self-check with checklist"], tags: ["timed", "exam"],
  },
  {
    id: "speaking-part2", title: "Long turn (IELTS Part 2 style)", skills: ["speaking"], levels: ["B1", "B2", "C1", "C2"], minutes: 10,
    interaction: "T-S", oneToOne: true, online: true, ages: ["teens", "adults"], materials: ["Cue card"],
    steps: ["1 minute to prepare notes", "Speak 1–2 minutes", "Teacher feedback on fluency, vocabulary, grammar, pronunciation"], tags: ["timed", "exam"],
  },
];

export function findActivities(f: { level?: CEFRLevel; skills?: Skill[]; oneToOne?: boolean; online?: boolean; ages?: AgeGroup; tag?: string; maxMinutes?: number }, bank = ACTIVITIES) {
  return bank.filter((a) =>
    (!f.level || a.levels.includes(f.level)) &&
    (!f.skills?.length || a.skills.some((s) => f.skills!.includes(s))) &&
    (f.oneToOne === undefined || !f.oneToOne || a.oneToOne) &&
    (f.online === undefined || !f.online || a.online) &&
    (!f.ages || a.ages.includes(f.ages)) &&
    (!f.tag || a.tags.includes(f.tag)) &&
    (!f.maxMinutes || a.minutes <= f.maxMinutes));
}
