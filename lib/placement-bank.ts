import "server-only";
import type { Level } from "@/lib/course-catalog";
import { LADDER, type PublicQuestion, type Scores, type TestSkill, type TestVersion } from "./placement";

// Authoring rule: the FIRST option is the correct one. Options are shuffled (always the same way) before display.
type Q = Omit<PublicQuestion, "id" | "level" | "skill">;
type Row = [TestSkill, Q];

const KIDS: Partial<Record<Level, Row[]>> = {
  PreA1: [
    ["vocabulary", { prompt: "What is it?", picture: "🐶", options: ["dog", "cat", "bird"] }],
    ["vocabulary", { prompt: "What colour is it?", picture: "🍌", options: ["yellow", "blue", "red"] }],
    ["vocabulary", { prompt: "How many apples?", picture: "🍎🍎🍎🍎", options: ["four", "three", "five"] }],
    ["listening", { prompt: "ฟังแล้วเลือกรูปที่ถูก", say: "It is a fish.", options: ["🐟", "🐸", "🐰"] }],
    ["listening", { prompt: "ฟังแล้วเลือกรูปที่ถูก", say: "I like ice cream.", options: ["🍦", "🍞", "🥕"] }],
    ["reading", { prompt: "Which word is this?", picture: "☀️", options: ["sun", "sit", "run"] }],
  ],
  A1: [
    ["grammar", { prompt: "She ___ my sister.", options: ["is", "are", "am"] }],
    ["grammar", { prompt: "There ___ two cats on the bed.", options: ["are", "is", "be"] }],
    ["vocabulary", { prompt: "You sleep in the ___.", picture: "🛏️", options: ["bedroom", "kitchen", "bathroom"] }],
    ["listening", { prompt: "ฟังแล้วตอบ: Where is the ball?", say: "The ball is under the table.", options: ["under the table", "on the table", "in the box"] }],
    ["listening", { prompt: "ฟังแล้วตอบ: What can Tom do?", say: "Tom can swim, but he can't ride a bike.", options: ["swim 🏊", "ride a bike 🚲", "swim and ride a bike"] }],
    ["reading", { prompt: "What does Ben eat for breakfast?", passage: "Ben gets up at seven o'clock. He eats eggs and drinks milk. Then he goes to school by bus.", options: ["eggs", "milk", "rice"] }],
  ],
  A2: [
    ["grammar", { prompt: "Yesterday we ___ to the zoo.", options: ["went", "go", "goed"] }],
    ["grammar", { prompt: "An elephant is ___ than a horse.", options: ["bigger", "big", "biggest"] }],
    ["vocabulary", { prompt: "A person who helps sick animals is a ___.", options: ["vet", "pilot", "farmer"] }],
    ["listening", { prompt: "ฟังแล้วตอบ: What are they going to do on Saturday?", say: "We wanted to go to the beach on Saturday, but it's going to rain, so we're going to the cinema.", options: ["go to the cinema", "go to the beach", "stay at home"] }],
    ["reading", { prompt: "Why was Mia happy?", passage: "Mia lost her cat on Monday. She looked for it in the park and in the street. On Wednesday, her neighbour knocked on the door. He was holding the cat!", options: ["She got her cat back.", "She got a new cat.", "She met a new neighbour."] }],
    ["reading", { prompt: "Where did the neighbour find Mia?", passage: "Mia lost her cat on Monday. She looked for it in the park and in the street. On Wednesday, her neighbour knocked on the door. He was holding the cat!", options: ["at her home", "in the park", "in the street"] }],
  ],
};

const STANDARD: Partial<Record<Level, Row[]>> = {
  A1: [
    ["grammar", { prompt: "My brother ___ coffee every morning.", options: ["drinks", "drink", "drinking", "is drink"] }],
    ["grammar", { prompt: "___ you like spicy food?", options: ["Do", "Are", "Does", "Is"] }],
    ["vocabulary", { prompt: "My mother's sister is my ___.", options: ["aunt", "uncle", "cousin", "niece"] }],
    ["vocabulary", { prompt: "It's very cold today. Please ___ the window.", options: ["close", "open", "wear", "turn"] }],
    ["listening", { prompt: "What time does the shop open?", say: "The shop opens at half past nine and closes at six.", options: ["9:30", "9:00", "6:00", "8:30"] }],
    ["reading", { prompt: "What does Nok want?", passage: "Hi Ann, I can't come to class today because I'm sick. Can you send me the homework, please? Thanks, Nok", options: ["the homework", "some medicine", "a lift to class", "a new book"] }],
  ],
  A2: [
    ["grammar", { prompt: "I ___ my keys yesterday, but I found them this morning.", options: ["lost", "lose", "have lost", "was losing"] }],
    ["grammar", { prompt: "This is ___ hotel in the city. Nothing costs more!", options: ["the most expensive", "more expensive", "most expensive", "the expensive"] }],
    ["vocabulary", { prompt: "Can I ___ your pen? I'll give it back in a minute.", options: ["borrow", "lend", "return", "keep"] }],
    ["vocabulary", { prompt: "We need to ___ the bus at the next stop. Our hotel is right there.", options: ["get off", "get up", "get on", "get over"] }],
    ["listening", { prompt: "How will the woman travel?", say: "I usually drive to work, but my car is at the garage this week. The bus is too slow, so I'll take the train tomorrow.", options: ["by train", "by car", "by bus", "on foot"] }],
    ["reading", { prompt: "What must guests do?", passage: "Check-out is at 11 a.m. Guests who need to stay longer should tell reception before 9 a.m. on the day they leave. There may be an extra charge.", options: ["Ask before 9 a.m. if they want to leave late", "Leave the hotel before 9 a.m.", "Pay an extra charge at 11 a.m.", "Call reception the day before"] }],
  ],
  B1: [
    ["grammar", { prompt: "She ___ in Sydney since 2020, and she still loves it.", options: ["has lived", "lived", "lives", "is living"] }],
    ["grammar", { prompt: "If I ___ more free time, I would learn to play the guitar.", options: ["had", "have", "will have", "would have"] }],
    ["vocabulary", { prompt: "The meeting has been ___ until next Friday because the manager is ill.", options: ["put off", "put on", "taken off", "given up"] }],
    ["vocabulary", { prompt: "I'm really looking forward to ___ you next week.", options: ["seeing", "see", "saw", "be seeing"] }],
    ["listening", { prompt: "Why did the man change his job?", say: "People think I left my old job because of the money. Actually, the new one pays a little less. But I was spending three hours a day travelling, and now I can walk to the office.", options: ["The journey to work was too long.", "He wanted a higher salary.", "He didn't like his manager.", "The old office closed."] }],
    ["reading", { prompt: "What does the writer say about learning online?", passage: "When I first tried online classes, I expected to miss the classroom. In fact, I found it easier to ask questions, because I wasn't worried about other people listening. The hard part was discipline: with nobody checking on me, I had to make my own timetable and stick to it.", options: ["It needs self-control.", "It is harder to ask questions.", "It is worse than a classroom.", "Teachers check your work more often."] }],
  ],
  B2: [
    ["grammar", { prompt: "If we had left earlier, we ___ the flight.", options: ["wouldn't have missed", "wouldn't miss", "hadn't missed", "won't have missed"] }],
    ["grammar", { prompt: "The report needs ___ before it is sent to the client.", options: ["to be checked", "to check", "be checking", "checked"] }],
    ["vocabulary", { prompt: "The new policy is likely to have a significant ___ on small businesses.", options: ["impact", "affect", "result", "cause"] }],
    ["vocabulary", { prompt: "Sales figures were disappointing; ___, the company decided to open two new branches.", options: ["nevertheless", "therefore", "moreover", "otherwise"] }],
    ["listening", { prompt: "What is the speaker's opinion of the plan?", say: "I'm not saying the plan is a bad one. The ideas are sound, and the team clearly knows the market. What worries me is the timing. Launching in December, when everyone else does, seems unnecessarily risky.", options: ["It is good, but the date is wrong.", "It is badly researched.", "It should be cancelled.", "It is perfect as it is."] }],
    ["reading", { prompt: "What is the main point of the text?", passage: "Tourism is often presented as an easy way for small towns to grow. Visitors bring money, and money creates jobs. Yet many of these jobs are seasonal and poorly paid, while rising rents push out the very residents who gave the town its character. Growth, in other words, is not the same as benefit.", options: ["Tourism's economic growth may not help local people.", "Small towns should stop tourism.", "Tourism creates well-paid jobs.", "Rents fall when tourists arrive."] }],
  ],
  C1: [
    ["grammar", { prompt: "Not only ___ the deadline, but they also went over budget.", options: ["did they miss", "they missed", "they did miss", "had they missing"] }],
    ["grammar", { prompt: "The board recommended that the proposal ___ immediately.", options: ["be withdrawn", "is withdrawn", "was withdrawing", "will withdraw"] }],
    ["vocabulary", { prompt: "Her argument was so ___ that even her critics changed their minds.", options: ["compelling", "compulsory", "comprehensive", "compliant"] }],
    ["vocabulary", { prompt: "The minister tried to ___ the seriousness of the problem, calling it 'a minor setback'.", options: ["play down", "break down", "turn down", "settle down"] }],
    ["listening", { prompt: "What does the speaker imply about the book?", say: "The reviews call it groundbreaking. Well, it's certainly readable. But anyone who has followed the field for the last ten years will find themselves nodding along rather than sitting up.", options: ["It contains little that is new.", "It is difficult to read.", "It will change the field.", "The reviews were too negative."] }],
    ["reading", { prompt: "What is the writer's attitude to productivity advice?", passage: "The productivity industry thrives on a flattering premise: that our failures are merely failures of method. Buy the right notebook, wake at the right hour, and the backlog will dissolve. It rarely occurs to its evangelists that the backlog itself might be unreasonable.", options: ["Sceptical: it ignores that workloads may be too heavy.", "Supportive: better methods solve most problems.", "Neutral: it only describes popular methods.", "Regretful: the writer started using it too late."] }],
  ],
};

const BANK: Record<TestVersion, Partial<Record<Level, Row[]>>> = { kids: KIDS, standard: STANDARD };

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const shuffled = (id: string, options: string[]) =>
  options.map((o, i) => ({ o, k: hash(`${id}:${i}:${o}`) })).sort((a, b) => a.k - b.k).map((x) => x.o);

const flat = (v: TestVersion) => LADDER.flatMap((level) =>
  (BANK[v][level] ?? []).map(([skill, q], i) => ({ id: `${v}-${level}-${i + 1}`, level, skill, q, answer: q.options[0] })));

export const publicQuestions = (v: TestVersion): PublicQuestion[] =>
  flat(v).map(({ id, level, skill, q }) => ({ ...q, id, level, skill, options: shuffled(id, q.options) }));

/** answers: question id → the option text the learner chose. */
export function score(v: TestVersion, answers: Record<string, string>): Scores {
  const rows = flat(v).map((r) => ({ ...r, ok: answers[r.id] === r.answer }));
  const tally = (list: typeof rows) => ({ correct: list.filter((r) => r.ok).length, total: list.length });
  const skills: TestSkill[] = ["vocabulary", "grammar", "reading", "listening"];
  return {
    levels: LADDER.filter((l) => BANK[v][l]).map((level) => ({ level, ...tally(rows.filter((r) => r.level === level)) })),
    skills: skills.map((skill) => ({ skill, ...tally(rows.filter((r) => r.skill === skill)) })),
    ...tally(rows),
  };
}
