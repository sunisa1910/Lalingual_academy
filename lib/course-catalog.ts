// laLingual course system: the taxonomy every course is tagged with, plus ready-made course
// blueprints a teacher can turn into a real course in one click.
//
// Structure:  Track (goal)  ›  Course (one level band, one age band)  ›  Unit (3–4 lessons, one theme)  ›  Lesson
// A course does NOT need every skill. It picks 1–3 focus skills; the catalogue's filters
// (age × level × skill × goal) let every learner find their course.

export type AgeBand = "little" | "young" | "junior" | "teen" | "senior_teen" | "adult";
export type Level = "PreA1" | "A1" | "A2" | "B1" | "B2" | "C1";
export type SkillKey =
  | "phonics" | "pronunciation" | "vocabulary" | "grammar"
  | "speaking" | "listening" | "reading" | "writing" | "exam";
export type TrackKey =
  | "phonics" | "kids" | "school" | "speaking" | "foundations" | "writing" | "ielts" | "work" | "life";
export type Format = "one_to_one" | "group" | "self_paced" | "hybrid";

export const AGE_BANDS: { key: AgeBand; label: string; th: string; min: number; max: number }[] = [
  { key: "little", label: "Little Learners", th: "อนุบาล 3–6 ปี", min: 3, max: 6 },
  { key: "young", label: "Young Learners", th: "ป.1–3 (7–9 ปี)", min: 7, max: 9 },
  { key: "junior", label: "Juniors", th: "ป.4–6 (10–12 ปี)", min: 10, max: 12 },
  { key: "teen", label: "Teens", th: "ม.ต้น (13–15 ปี)", min: 13, max: 15 },
  { key: "senior_teen", label: "Senior Teens", th: "ม.ปลาย (16–18 ปี)", min: 16, max: 18 },
  { key: "adult", label: "Adults", th: "มหาวิทยาลัย / วัยทำงาน 18+", min: 18, max: 99 },
];

/** CEFR ladder with the Thai and exam equivalents parents and adults recognise. */
export const LEVELS: { key: Level; label: string; th: string; kids: string; ielts: string }[] = [
  { key: "PreA1", label: "Starter (Pre-A1)", th: "เริ่มต้นจากศูนย์ รู้จักตัวอักษร คำง่ายๆ", kids: "Cambridge Pre A1 Starters", ielts: "—" },
  { key: "A1", label: "Beginner (A1)", th: "พูดประโยคสั้นๆ เรื่องตัวเองได้", kids: "Cambridge A1 Movers", ielts: "2–3" },
  { key: "A2", label: "Elementary (A2)", th: "สื่อสารเรื่องในชีวิตประจำวันได้", kids: "Cambridge A2 Flyers / KET", ielts: "3.5–4" },
  { key: "B1", label: "Intermediate (B1)", th: "เล่าเรื่อง ให้เหตุผล เอาตัวรอดในต่างประเทศได้", kids: "Cambridge PET", ielts: "4.5–5.5" },
  { key: "B2", label: "Upper-Intermediate (B2)", th: "ถกเถียง เขียนเรียงความ ใช้ในงานได้มั่นใจ", kids: "Cambridge FCE", ielts: "6–6.5" },
  { key: "C1", label: "Advanced (C1)", th: "ใช้ภาษาได้คล่อง เป็นธรรมชาติ ระดับวิชาการ", kids: "Cambridge CAE", ielts: "7+" },
];

export const SKILLS: { key: SkillKey; label: string; th: string }[] = [
  { key: "phonics", label: "Phonics", th: "โฟนิกส์ เสียงตัวอักษร" },
  { key: "pronunciation", label: "Pronunciation", th: "ออกเสียง" },
  { key: "vocabulary", label: "Vocabulary", th: "คำศัพท์" },
  { key: "grammar", label: "Grammar", th: "ไวยากรณ์" },
  { key: "speaking", label: "Speaking", th: "การพูด" },
  { key: "listening", label: "Listening", th: "การฟัง" },
  { key: "reading", label: "Reading", th: "การอ่าน" },
  { key: "writing", label: "Writing", th: "การเขียน" },
  { key: "exam", label: "Exam skills", th: "เทคนิคสอบ" },
];

export const TRACKS: { key: TrackKey; label: string; th: string; who: string }[] = [
  { key: "phonics", label: "Phonics & Early Reading", th: "โฟนิกส์และการอ่านเริ่มต้น", who: "เด็ก 4–9 ปี ที่เริ่มอ่าน" },
  { key: "kids", label: "Kids English", th: "ภาษาอังกฤษสำหรับเด็ก", who: "เด็ก 3–12 ปี เรียนผ่านเพลง เกม เรื่องเล่า" },
  { key: "school", label: "School & Thai Exams", th: "เสริมโรงเรียนและสอบเข้า", who: "นักเรียน ป.–ม. หลักสูตรไทย/EP, TGAT, A-Level" },
  { key: "speaking", label: "Speaking & Pronunciation", th: "พูดและออกเสียง", who: "ทุกวัยที่อยากพูดได้มั่นใจ" },
  { key: "foundations", label: "Grammar & Vocabulary", th: "ไวยากรณ์และคำศัพท์", who: "ปูพื้นฐานให้แน่น" },
  { key: "writing", label: "Writing", th: "การเขียน", who: "วัยรุ่นและผู้ใหญ่ที่ต้องเขียนงาน" },
  { key: "ielts", label: "IELTS", th: "เตรียมสอบ IELTS", who: "ม.ปลายขึ้นไป เรียนต่อ ทำงาน ย้ายประเทศ" },
  { key: "work", label: "English for Work", th: "ภาษาอังกฤษเพื่อการทำงาน", who: "วัยทำงาน สัมภาษณ์งาน ธุรกิจ งานบริการ" },
  { key: "life", label: "Life & Travel", th: "ชีวิตประจำวันและเดินทาง", who: "เที่ยว ย้ายไปอยู่ต่างประเทศ Working Holiday" },
];

export const FORMATS: { key: Format; th: string }[] = [
  { key: "one_to_one", th: "ตัวต่อตัว (1:1)" },
  { key: "group", th: "กลุ่มเล็ก 2–6 คน" },
  { key: "self_paced", th: "เรียนเองตามจังหวะ" },
  { key: "hybrid", th: "ผสม: เรียนสด + เรียนเอง" },
];

const by = <T extends { key: string }>(list: T[]) => (k: string | null | undefined) => list.find((x) => x.key === k);
export const ageBand = by(AGE_BANDS);
export const level = by(LEVELS);
export const skill = by(SKILLS);
export const track = by(TRACKS);
export const format = by(FORMATS);

/** Age bands a course's age range touches. */
export const bandsFor = (min: number, max: number) => AGE_BANDS.filter((b) => b.min <= max && b.max >= min);
export const levelIndex = (l: string | null | undefined) => LEVELS.findIndex((x) => x.key === l);
export const levelRange = (from?: string | null, to?: string | null) => {
  const a = level(from), b = level(to);
  if (!a) return "";
  return !b || a.key === b.key ? a.label : `${a.label.split(" (")[1].replace(")", "")}→${b.label.split(" (")[1].replace(")", "")}`;
};
export const ageRange = (min?: number | null, max?: number | null) =>
  min == null ? "ทุกวัย" : max == null || max >= 99 ? `${min} ปีขึ้นไป` : `${min}–${max} ปี`;

// ------------------------------------------------------------------ blueprints

export type UnitBlueprint = { title: string; goal: string; skills: SkillKey[]; lessons: string[] };
export type CourseBlueprint = {
  key: string;
  track: TrackKey;
  title: string;
  subtitle: string;
  ages: [number, number];
  levels: [Level, Level];
  skills: SkillKey[];
  format: Format;
  minutes: number;
  weeks: number;
  /** Suggested price per learner per hour (THB). Basis: claude/course-pricing.md, Dec 2026. */
  rate: number;
  description: string;
  outcomes: string[];
  units: UnitBlueprint[];
};

const U = (title: string, goal: string, skills: SkillKey[], lessons: string[]): UnitBlueprint => ({ title, goal, skills, lessons });

export const BLUEPRINTS: CourseBlueprint[] = [
  // ---------------- Phonics
  {
    key: "phonics-1", track: "phonics", title: "Phonics Explorers 1", subtitle: "Letters & Sounds",
    ages: [4, 7], levels: ["PreA1", "PreA1"], skills: ["phonics", "pronunciation", "reading"], format: "one_to_one", minutes: 30, weeks: 12, rate: 500,
    description: "เรียนเสียงของตัวอักษรทั้ง 42 เสียงผ่านเพลง ท่าทาง และเกม แล้วผสมเสียงอ่านคำสั้นๆ ได้เอง เหมาะกับเด็กที่เพิ่งเริ่มอ่านภาษาอังกฤษ",
    outcomes: ["บอกเสียงของตัวอักษรทั้ง 26 ตัวได้", "ผสมเสียงอ่านคำ 3 ตัวอักษร (CVC) เช่น cat, pig ได้", "เขียนตัวอักษรตามเสียงที่ได้ยิน"],
    units: [
      U("Sounds s a t p i n", "ผสมเสียงคำแรกๆ เช่น sat, pin", ["phonics"], ["s & a: snake and apple", "t & p: tap, pat, sat", "i & n: pin, tin, nap", "Blend it! s-a-t, p-i-n"]),
      U("Sounds c k e h r m d", "อ่านคำ CVC ที่ยาวขึ้น", ["phonics", "reading"], ["c/k & e: cat, kid, pen", "h & r: hat, red, run", "m & d: mad, dim, mud", "Word builder game"]),
      U("Sounds g o u l f b", "อ่านประโยคสั้น", ["phonics", "reading"], ["g & o: dog, got, hop", "u & l: sun, lip, bug", "f & b: fan, bed, fun", "My first sentences"]),
      U("Two-letter sounds ai oa ee or ng sh ch th", "รู้จักเสียงคู่ (digraphs)", ["phonics", "pronunciation"], ["ai & oa: rain, boat", "ee & or: tree, fork", "sh & ch: ship, chip", "th & ng: thin, ring — review game"]),
    ],
  },
  {
    key: "phonics-2", track: "phonics", title: "Phonics Explorers 2", subtitle: "Blends, Long Vowels & First Books",
    ages: [6, 9], levels: ["PreA1", "A1"], skills: ["phonics", "reading", "writing"], format: "one_to_one", minutes: 45, weeks: 12, rate: 500,
    description: "ต่อยอดจาก Phonics 1: อ่านคำควบกล้ำ สระเสียงยาว magic e และคำที่ต้องจำ (tricky words) จนอ่านนิทานเล่มเล็กได้เองและสะกดคำได้แม่นขึ้น",
    outcomes: ["อ่านคำควบกล้ำ เช่น frog, stop, milk ได้", "อ่านสระเสียงยาว เช่น cake, kite, bone ได้", "อ่านนิทานสั้นระดับเริ่มต้นได้เอง"],
    units: [
      U("Blends", "อ่านคำควบกล้ำต้นและท้ายคำ", ["phonics"], ["bl cl fl: block, clap, flag", "br cr fr: brush, crab, frog", "st sp sn: stop, spot, snail", "-nd -st -mp: hand, nest, jump"]),
      U("Magic e", "แยกสระเสียงสั้น/ยาว", ["phonics", "reading"], ["a_e: cap → cape", "i_e: kit → kite", "o_e & u_e: hop → hope, cub → cube", "Magic e story time"]),
      U("Vowel teams", "อ่านกลุ่มสระที่พบบ่อย", ["phonics", "reading"], ["ay & ai: play, rain", "ee & ea: see, sea", "oo & ou & ow: moon, cloud, cow", "ar & er & ir: car, her, bird"]),
      U("Tricky words & first books", "อ่านและเขียนประโยคได้เอง", ["reading", "writing"], ["Tricky words: the, said, was, you", "Reading a decodable book", "Writing my own sentences", "Show & read: final reading"]),
    ],
  },

  // ---------------- Kids
  {
    key: "little-stars", track: "kids", title: "Little Stars English", subtitle: "Songs, Play & First Words",
    ages: [3, 6], levels: ["PreA1", "PreA1"], skills: ["listening", "speaking", "vocabulary"], format: "one_to_one", minutes: 30, weeks: 12, rate: 500,
    description: "เด็กเล็กได้ฟังและพูดภาษาอังกฤษอย่างเป็นธรรมชาติผ่านเพลง เกม และนิทาน เรียนสั้น 30 นาที สนุก ไม่กดดัน ผู้ปกครองนั่งเรียนด้วยได้",
    outcomes: ["รู้จักคำศัพท์ใกล้ตัว 150+ คำ", "ตอบคำถามง่ายๆ เช่น What's your name? How old are you?", "กล้าพูดและร้องเพลงภาษาอังกฤษ"],
    units: [
      U("Hello me!", "แนะนำตัว ทักทาย", ["speaking", "listening"], ["Hello song & my name", "How old are you?", "Feelings: happy, sad, sleepy"]),
      U("My colourful world", "สี รูปร่าง ตัวเลข 1–10", ["vocabulary", "listening"], ["Colours hunt", "Shapes all around", "Count 1–10 with songs"]),
      U("Animals & food", "สัตว์ อาหารที่ชอบ", ["vocabulary", "speaking"], ["Farm animals", "Zoo animals & actions", "Yummy! I like / I don't like"]),
      U("My family & home", "ครอบครัว บ้าน ของเล่น", ["vocabulary", "speaking"], ["This is my family", "My toys", "Show & tell"]),
    ],
  },
  {
    key: "young-starters", track: "kids", title: "Young Learners: Starters", subtitle: "Everyday English for ป.1–3",
    ages: [7, 9], levels: ["PreA1", "A1"], skills: ["vocabulary", "speaking", "listening"], format: "group", minutes: 50, weeks: 16, rate: 250,
    description: "ปูพื้นภาษาอังกฤษสำหรับเด็กประถมต้น เรียนคำศัพท์และประโยคใช้จริงตามหัวข้อ ควบคู่การฟัง-พูด เนื้อหาสอดคล้องระดับ Cambridge Pre A1 Starters และหลักสูตรโรงเรียน",
    outcomes: ["ใช้คำศัพท์ระดับ Starters ได้ 300+ คำ", "พูดประโยคง่ายเกี่ยวกับตัวเอง ครอบครัว โรงเรียน", "ฟังคำสั่งและเรื่องสั้นแล้วเข้าใจ"],
    units: [
      U("Me & my school", "แนะนำตัว ของใช้ในห้องเรียน", ["vocabulary", "speaking"], ["Hello, I'm…", "In my school bag", "Classroom instructions", "Review game"]),
      U("Around my house", "ห้องในบ้าน there is/are", ["vocabulary", "grammar"], ["Rooms of the house", "There is / there are", "Where is the cat? (in, on, under)", "Draw & describe my room"]),
      U("Food & shopping", "อาหาร can I have…?", ["speaking", "listening"], ["Fruit & vegetables", "Breakfast, lunch, dinner", "At the shop: Can I have…?", "Role-play market day"]),
      U("Animals & actions", "can / can't, present continuous เบื้องต้น", ["speaking", "grammar"], ["Animal can / can't", "What is it doing?", "My favourite animal", "Starters mini-test"]),
    ],
  },
  {
    key: "junior-flyers", track: "kids", title: "Junior English: Movers → Flyers", subtitle: "Read, Talk & Tell Stories",
    ages: [10, 12], levels: ["A1", "A2"], skills: ["reading", "speaking", "grammar"], format: "group", minutes: 60, weeks: 16, rate: 250,
    description: "สำหรับเด็ก ป.4–6 ที่อยากอ่าน เล่าเรื่อง และพูดได้ยาวขึ้น เรียนไวยากรณ์ที่ต้องใช้ในชั้นมัธยมผ่านเรื่องราวและโปรเจกต์ เตรียมพร้อมสอบ Cambridge Movers/Flyers และเข้า ม.1",
    outcomes: ["เล่าเหตุการณ์ในอดีตด้วย past simple", "อ่านเรื่องสั้นแล้วตอบคำถามได้", "เขียนย่อหน้าสั้น 5–6 ประโยค"],
    units: [
      U("Daily life", "present simple, routines", ["grammar", "speaking"], ["My day: present simple", "How often? adverbs of frequency", "Hobbies survey", "Write: my weekend"]),
      U("Stories from the past", "past simple", ["grammar", "reading"], ["Yesterday I… (regular verbs)", "Irregular verbs game", "Read: a short adventure story", "Tell your story"]),
      U("Comparing things", "comparatives & superlatives", ["grammar", "speaking"], ["Bigger, faster, better", "The best in the world", "Animal facts quiz", "Project: record book"]),
      U("Plans & the future", "going to, will", ["speaking", "writing"], ["Holiday plans: going to", "Predictions: will", "Flyers speaking practice", "Final presentation"]),
    ],
  },

  // ---------------- School & Thai exams
  {
    key: "school-mor-ton", track: "school", title: "School English Booster ม.ต้น", subtitle: "Grammar & Reading for Grades 7–9",
    ages: [12, 15], levels: ["A2", "B1"], skills: ["grammar", "reading", "vocabulary"], format: "group", minutes: 60, weeks: 16, rate: 220,
    description: "เสริมเกรดภาษาอังกฤษ ม.1–3 ตามหลักสูตรแกนกลาง เน้นไวยากรณ์ที่ออกสอบบ่อย การอ่านจับใจความ และคำศัพท์ พร้อมเทคนิคทำข้อสอบโรงเรียนและสอบเข้า ม.4",
    outcomes: ["ใช้ tenses หลักได้ถูกต้อง", "อ่านบทความ 300 คำแล้วจับใจความได้", "ทำข้อสอบแนวโรงเรียน/สอบเข้า ม.4 ได้มั่นใจขึ้น"],
    units: [
      U("Tenses that matter", "present / past / future", ["grammar"], ["Present simple vs continuous", "Past simple vs continuous", "Present perfect", "Tense mix exam practice"]),
      U("Reading skills", "main idea, detail, inference", ["reading"], ["Finding the main idea", "Scanning for details", "Guessing words from context", "Timed reading practice"]),
      U("Grammar for exams", "passive, conditionals, modals", ["grammar", "exam"], ["Passive voice", "If-clauses type 0–2", "Modals: must, should, might", "Error-spotting practice"]),
      U("Vocabulary & test day", "word families, collocations", ["vocabulary", "exam"], ["Word families (-tion, -ful, -ly)", "Common collocations", "Mock test", "Review & exam strategy"]),
    ],
  },
  {
    key: "tgat-alevel", track: "school", title: "TGAT & A-Level English Prep", subtitle: "University Entrance English",
    ages: [16, 18], levels: ["B1", "B2"], skills: ["exam", "reading", "grammar"], format: "group", minutes: 90, weeks: 12, rate: 250,
    description: "ติวภาษาอังกฤษเข้ามหาวิทยาลัย TGAT1 (การสื่อสารภาษาอังกฤษ) และ A-Level English ครบทั้งบทสนทนา คำศัพท์ การอ่าน และไวยากรณ์ พร้อมทำข้อสอบเสมือนจริงและวิเคราะห์จุดอ่อน",
    outcomes: ["รู้รูปแบบข้อสอบและบริหารเวลาได้", "อ่านบทความวิชาการระดับ B2 ได้เร็วขึ้น", "คะแนนข้อสอบจำลองเพิ่มขึ้นจากครั้งแรก"],
    units: [
      U("Know the test", "รูปแบบข้อสอบและ diagnostic", ["exam"], ["Exam format & scoring", "Diagnostic mock test", "Study plan from your results"]),
      U("Conversation & speaking skills", "บทสนทนา ฟังก์ชันภาษา", ["exam", "speaking"], ["Functional language in dialogues", "Short conversations practice", "Long conversation completion"]),
      U("Reading & vocabulary", "อ่านจับใจความ คำศัพท์วิชาการ", ["reading", "vocabulary"], ["Academic word list part 1", "Academic word list part 2", "Reading passages: science & society", "Text completion"]),
      U("Grammar & final mocks", "ไวยากรณ์ที่ออกบ่อย ข้อสอบจำลอง", ["grammar", "exam"], ["Sentence structure & error ID", "Mock test 1 + review", "Mock test 2 + review"]),
    ],
  },

  // ---------------- Speaking & pronunciation
  {
    key: "speak-confidence", track: "speaking", title: "Speak with Confidence", subtitle: "Real Conversations, No Fear",
    ages: [13, 99], levels: ["A2", "B1"], skills: ["speaking", "listening"], format: "one_to_one", minutes: 60, weeks: 10, rate: 500,
    description: "สำหรับคนที่เรียนมาหลายปีแต่ยังไม่กล้าพูด ฝึกพูดจริงทุกคาบ 70% ของเวลา ด้วยหัวข้อใช้จริง ครูแก้คำผิดและสอนประโยคที่เจ้าของภาษาใช้ จนคุยต่อเนื่องได้ 3–5 นาที",
    outcomes: ["คุยเรื่องทั่วไปต่อเนื่องได้ 3–5 นาที", "ใช้ประโยคเริ่ม/ต่อ/จบบทสนทนาได้เป็นธรรมชาติ", "ลดการแปลไทยในหัวก่อนพูด"],
    units: [
      U("Small talk", "เริ่มบทสนทนาได้", ["speaking"], ["Introducing yourself naturally", "Asking follow-up questions", "Keeping the conversation going"]),
      U("Everyday situations", "เอาตัวรอดในสถานการณ์จริง", ["speaking", "listening"], ["Ordering & asking for help", "Making plans & invitations", "Complaining politely"]),
      U("Tell me more", "เล่าเรื่องและให้ความเห็น", ["speaking"], ["Telling a story about your past", "Giving opinions & reasons", "Agreeing & disagreeing"]),
      U("Fluency challenge", "พูดยาวและคล่องขึ้น", ["speaking"], ["2-minute talks", "Discussion: hot topics"]),
    ],
  },
  {
    key: "pron-clinic", track: "speaking", title: "Pronunciation Clinic for Thai Speakers", subtitle: "Sound Clear, Be Understood",
    ages: [12, 99], levels: ["A2", "B2"], skills: ["pronunciation", "speaking"], format: "one_to_one", minutes: 45, weeks: 8, rate: 550,
    description: "แก้ปัญหาการออกเสียงที่คนไทยเจอบ่อย: เสียงท้ายคำ s/ed, th, r/l, v/w, สระยาว-สั้น, การเน้นเสียงและทำนองประโยค ฝึกทีละจุดพร้อมอัดเสียงเปรียบเทียบก่อน-หลัง",
    outcomes: ["ออกเสียงท้ายคำ -s, -ed และพยัญชนะท้ายชัดเจน", "ออกเสียง th, r/l, v/w ได้ถูกต้อง", "เน้นเสียงในคำและประโยคได้เป็นธรรมชาติ"],
    units: [
      U("Ending sounds", "เสียงท้ายที่คนไทยมักหาย", ["pronunciation"], ["Final consonants: -t -d -k -s", "-s / -es endings", "-ed endings: /t/ /d/ /ɪd/"]),
      U("Tricky consonants", "เสียงที่ไม่มีในภาษาไทย", ["pronunciation"], ["th: think vs this", "r vs l, v vs w", "Consonant clusters: street, asked"]),
      U("Vowels & stress", "สระและการเน้นเสียง", ["pronunciation"], ["Long vs short vowels: ship/sheep", "Word stress patterns"]),
      U("Music of English", "ทำนองและการเชื่อมเสียง", ["pronunciation", "speaking"], ["Sentence stress & linking", "Intonation + before/after recording"]),
    ],
  },

  // ---------------- Grammar & vocabulary
  {
    key: "grammar-fix", track: "foundations", title: "Grammar Fix for Thai Learners", subtitle: "Stop the Common Mistakes",
    ages: [13, 99], levels: ["A2", "B1"], skills: ["grammar", "writing", "speaking"], format: "one_to_one", minutes: 60, weeks: 10, rate: 500,
    description: "แก้จุดผิดที่คนไทยพลาดบ่อยที่สุด เช่น ลืม s/ed, ใช้ a/the ไม่ถูก, tense สับสน, แปลตรงตัวจากไทย เรียนแบบเข้าใจหลักสั้นๆ แล้วใช้จริงทั้งพูดและเขียน",
    outcomes: ["ใช้ tenses หลัก 6 แบบได้ถูกบริบท", "ใช้ articles และพหูพจน์ถูกต้อง", "ลดข้อผิดพลาดแบบ 'แปลจากไทย'"],
    units: [
      U("Verbs & time", "tense ที่ใช้จริง", ["grammar"], ["He/She + s: present simple", "Past simple: did / was / -ed", "Present perfect vs past simple", "Future: will, going to, present continuous"]),
      U("Nouns & articles", "a / an / the / ไม่มี", ["grammar"], ["Countable vs uncountable", "a, an, the, or nothing?", "Plurals & quantities"]),
      U("Thai-to-English traps", "ประโยคที่แปลตรงแล้วผิด", ["grammar", "speaking"], ["Have vs there is", "Adjective order & 'very' vs 'so'", "Questions & word order"]),
    ],
  },
  {
    key: "word-power", track: "foundations", title: "Word Power 1000", subtitle: "Vocabulary You'll Actually Use",
    ages: [12, 99], levels: ["A2", "B1"], skills: ["vocabulary", "speaking"], format: "hybrid", minutes: 45, weeks: 10, rate: 450,
    description: "เพิ่มคำศัพท์ใช้บ่อย 1,000 คำ แบ่งตามหัวข้อ เรียนเป็นวลีและ collocations ไม่ท่องเป็นคำเดี่ยว มีแบบทบทวนแบบ spaced repetition ระหว่างสัปดาห์ และใช้คำใหม่ในการพูดทุกคาบ",
    outcomes: ["รู้และใช้คำศัพท์ใหม่ 1,000 คำในบริบท", "ใช้ collocations ที่เป็นธรรมชาติ", "มีวิธีจำศัพท์ด้วยตัวเองต่อหลังจบคอร์ส"],
    units: [
      U("People & feelings", "บุคลิก อารมณ์", ["vocabulary"], ["Personality adjectives", "Emotions & reactions"]),
      U("Home, food & health", "ชีวิตประจำวัน", ["vocabulary"], ["Daily routines & chores", "Food, cooking & eating out", "Body & health"]),
      U("Work, money & tech", "งานและเทคโนโลยี", ["vocabulary"], ["Jobs & workplaces", "Money & shopping", "Technology & social media"]),
      U("Word building", "ขยายคำศัพท์ด้วยตัวเอง", ["vocabulary"], ["Prefixes & suffixes", "Phrasal verbs you need"]),
    ],
  },

  // ---------------- Writing
  {
    key: "writing-lab", track: "writing", title: "Writing Lab", subtitle: "From Sentence to Essay",
    ages: [13, 99], levels: ["B1", "B2"], skills: ["writing", "grammar"], format: "one_to_one", minutes: 60, weeks: 10, rate: 550,
    description: "ฝึกเขียนตั้งแต่ประโยคที่ถูกต้อง ย่อหน้าที่มีโครงสร้าง จนถึงเรียงความ อีเมล และรายงาน ส่งงานทุกสัปดาห์และได้ feedback ละเอียดทีละจุด",
    outcomes: ["เขียนย่อหน้าที่มี topic sentence และเหตุผลสนับสนุน", "เขียนเรียงความ 250 คำได้อย่างมีโครงสร้าง", "ตรวจและแก้งานเขียนของตัวเองได้"],
    units: [
      U("Strong sentences", "ประโยคถูกและหลากหลาย", ["writing", "grammar"], ["Simple, compound, complex sentences", "Linking words", "Fixing run-ons & fragments"]),
      U("Paragraphs", "โครงสร้างย่อหน้า", ["writing"], ["Topic sentence & support", "Descriptive & narrative paragraphs"]),
      U("Essays & real writing", "เรียงความและงานเขียนจริง", ["writing"], ["Opinion essay", "Formal & informal emails", "Editing your own work"]),
    ],
  },

  // ---------------- IELTS
  {
    key: "ielts-foundation", track: "ielts", title: "IELTS Foundation", subtitle: "Band 4.5 → 5.5",
    ages: [15, 99], levels: ["B1", "B1"], skills: ["exam", "listening", "reading", "writing", "speaking"], format: "group", minutes: 90, weeks: 12, rate: 350,
    description: "ปูพื้นก่อนลงสนาม IELTS ครบ 4 ทักษะ เข้าใจรูปแบบข้อสอบ ทั้ง Academic และ General Training เพิ่มคำศัพท์และไวยากรณ์ที่จำเป็น เหมาะกับคนที่ยังไม่เคยสอบหรือได้ต่ำกว่า 5",
    outcomes: ["เข้าใจรูปแบบข้อสอบทั้ง 4 พาร์ท", "ทำ Listening และ Reading ได้ตามเวลา", "เขียน Task 1 และ Task 2 ได้ครบโครงสร้าง"],
    units: [
      U("Know IELTS", "รูปแบบ เกณฑ์ diagnostic", ["exam"], ["Test format & band descriptors", "Diagnostic test"]),
      U("Listening & Reading", "เทคนิคพื้นฐาน", ["listening", "reading", "exam"], ["Listening sections 1–2", "Listening sections 3–4", "Reading: skimming & scanning", "Reading: T/F/NG & matching"]),
      U("Writing basics", "โครงสร้าง Task 1 / Task 2", ["writing", "exam"], ["Task 1: describing charts", "Task 2: essay structure", "Grammar for a higher band"]),
      U("Speaking basics", "Part 1–3", ["speaking", "exam"], ["Speaking Part 1 & 2", "Speaking Part 3 + mock test"]),
    ],
  },
  {
    key: "ielts-speaking", track: "ielts", title: "IELTS Speaking Booster", subtitle: "Band 5.5 → 6.5+",
    ages: [15, 99], levels: ["B1", "B2"], skills: ["speaking", "exam", "pronunciation"], format: "one_to_one", minutes: 60, weeks: 8, rate: 700,
    description: "ฝึกพูดตัวต่อตัวตามเกณฑ์จริง 4 ข้อ (Fluency, Vocabulary, Grammar, Pronunciation) ทำ mock test พร้อมให้คะแนนและวิธีขยับแบนด์ทุกคาบ",
    outcomes: ["ตอบ Part 1 ได้ขยายความเป็นธรรมชาติ", "พูด Part 2 ได้เต็ม 2 นาที", "ตอบ Part 3 แบบมีเหตุผลและตัวอย่าง"],
    units: [
      U("Part 1", "ตอบสั้นแต่ขยายความ", ["speaking", "exam"], ["Band descriptors & diagnostic", "Common Part 1 topics"]),
      U("Part 2", "พูดยาว 2 นาที", ["speaking", "exam"], ["Planning in 1 minute", "Describing people, places, events"]),
      U("Part 3", "อภิปรายและให้เหตุผล", ["speaking", "exam"], ["Opinions, reasons, examples", "Comparing & speculating"]),
      U("Mock tests", "สอบจำลองเต็มรูปแบบ", ["speaking", "pronunciation"], ["Full mock test 1 + feedback", "Full mock test 2 + feedback"]),
    ],
  },
  {
    key: "ielts-writing", track: "ielts", title: "IELTS Writing Intensive", subtitle: "Task 1 & Task 2 — Band 6.5+",
    ages: [15, 99], levels: ["B1", "B2"], skills: ["writing", "exam", "grammar"], format: "one_to_one", minutes: 60, weeks: 8, rate: 700,
    description: "เน้น Writing ซึ่งเป็นพาร์ทที่คนไทยได้คะแนนต่ำที่สุด ฝึกทุกประเภทโจทย์ ส่งงานเขียนทุกครั้งพร้อมตรวจตามเกณฑ์จริง (TR/TA, CC, LR, GRA) และแผนแก้จุดอ่อน",
    outcomes: ["เขียน Task 1 ได้ครบทุกประเภทกราฟ/ไดอะแกรม", "เขียน Task 2 ได้ทุกประเภทโจทย์ภายใน 40 นาที", "รู้จุดอ่อนของตัวเองตามเกณฑ์ให้คะแนน"],
    units: [
      U("Task 1 (Academic)", "รายงานข้อมูล", ["writing", "exam"], ["Line & bar charts", "Tables & pie charts", "Maps & processes"]),
      U("Task 2", "เรียงความ 250 คำ", ["writing", "exam"], ["Opinion essays", "Discussion & advantage/disadvantage", "Problem–solution & two-part questions"]),
      U("Language for higher bands", "ไวยากรณ์และคำศัพท์", ["grammar", "writing"], ["Complex sentences & accuracy", "Timed full test + feedback"]),
    ],
  },

  // ---------------- Work
  {
    key: "job-interview", track: "work", title: "Job Interview English", subtitle: "Get the Job in English",
    ages: [18, 99], levels: ["A2", "B2"], skills: ["speaking", "vocabulary"], format: "one_to_one", minutes: 60, weeks: 4, rate: 650,
    description: "เตรียมสัมภาษณ์งานภาษาอังกฤษแบบเร่งรัด ปรับ resume และ self-introduction ฝึกตอบคำถามยอดฮิตด้วยเทคนิค STAR และสัมภาษณ์จำลองตามตำแหน่งงานจริงของคุณ",
    outcomes: ["แนะนำตัวและเล่าประสบการณ์ทำงานได้มั่นใจ", "ตอบคำถามพฤติกรรมด้วย STAR ได้", "ถาม-ตอบเรื่องเงินเดือนและคำถามปิดท้ายได้"],
    units: [
      U("Your story", "แนะนำตัวและ resume", ["speaking", "writing"], ["Tell me about yourself", "Resume & cover letter language"]),
      U("Common questions", "คำถามยอดฮิต", ["speaking"], ["Strengths, weaknesses, why us?", "STAR answers: behavioural questions"]),
      U("Mock interviews", "สัมภาษณ์จำลอง", ["speaking"], ["Mock interview 1 + feedback", "Mock interview 2: your target job"]),
    ],
  },
  {
    key: "business-english", track: "work", title: "Business English Essentials", subtitle: "Emails, Meetings & Presentations",
    ages: [18, 99], levels: ["B1", "B2"], skills: ["speaking", "writing", "vocabulary"], format: "one_to_one", minutes: 60, weeks: 10, rate: 650,
    description: "ภาษาอังกฤษที่ใช้ในออฟฟิศจริง: เขียนอีเมลสุภาพและชัด ประชุม คุยโทรศัพท์ นำเสนองาน และต่อรอง ใช้ตัวอย่างจากงานของผู้เรียนเอง",
    outcomes: ["เขียนอีเมลงานได้เหมาะกับสถานการณ์", "เข้าร่วมและนำประชุมสั้นๆ ได้", "นำเสนองาน 5 นาทีได้อย่างมั่นใจ"],
    units: [
      U("Emails", "อีเมลงาน", ["writing"], ["Clear & polite emails", "Requests, follow-ups, apologies"]),
      U("Meetings & calls", "ประชุม โทรศัพท์ video call", ["speaking", "listening"], ["Small talk at work", "Meetings: opinions & agreeing", "Phone & video calls"]),
      U("Presenting & negotiating", "นำเสนอ ต่อรอง", ["speaking"], ["Presentation structure & signposting", "Handling Q&A", "Negotiating basics"]),
    ],
  },
  {
    key: "service-english", track: "work", title: "Service & Hospitality English", subtitle: "Hotels, Cafés, Retail & Healthcare Front Desk",
    ages: [16, 99], levels: ["A2", "B1"], skills: ["speaking", "listening", "vocabulary"], format: "group", minutes: 60, weeks: 8, rate: 250,
    description: "สำหรับคนทำงานบริการ โรงแรม ร้านอาหาร คาเฟ่ ร้านค้า สปา และเคาน์เตอร์โรงพยาบาล ฝึกประโยคบริการลูกค้าต่างชาติแบบสุภาพผ่าน role-play ตามหน้างานจริง",
    outcomes: ["ต้อนรับและให้บริการลูกค้าต่างชาติได้สุภาพ", "ตอบคำถามและแก้ปัญหาลูกค้าได้", "รับมือคำร้องเรียนได้อย่างมืออาชีพ"],
    units: [
      U("Welcome", "ต้อนรับ แนะนำ", ["speaking"], ["Greeting & offering help", "Taking orders & bookings"]),
      U("Help & information", "อธิบายและแนะนำ", ["speaking", "listening"], ["Giving directions & recommendations", "Prices, payment & bills"]),
      U("Problems", "ปัญหาและคำร้องเรียน", ["speaking"], ["Handling complaints", "Role-play test day"]),
    ],
  },

  // ---------------- Life & travel
  {
    key: "travel-abroad", track: "life", title: "Travel & Life Abroad", subtitle: "Holidays, Study or Working Holiday",
    ages: [16, 99], levels: ["A2", "B1"], skills: ["speaking", "listening", "vocabulary"], format: "one_to_one", minutes: 60, weeks: 8, rate: 500,
    description: "เตรียมใช้ชีวิตและเดินทางต่างประเทศ ตั้งแต่สนามบิน ที่พัก การเดินทาง ไปจนถึงหาบ้าน เปิดบัญชี หางาน (เช่น Working Holiday ออสเตรเลีย) สอนโดยครูที่ใช้ชีวิตในออสเตรเลียจริง",
    outcomes: ["ผ่านสนามบินและตม.ได้อย่างมั่นใจ", "จัดการเรื่องที่พัก เดินทาง ซื้อของได้เอง", "สื่อสารเรื่องงานและเอกสารพื้นฐานในต่างประเทศได้"],
    units: [
      U("Getting there", "สนามบินและที่พัก", ["speaking", "listening"], ["Airport & immigration", "Hotels & check-in"]),
      U("Getting around", "เดินทาง ซื้อของ กิน", ["speaking"], ["Transport & directions", "Shopping & eating out"]),
      U("Living there", "ใช้ชีวิตระยะยาว", ["speaking", "vocabulary"], ["Renting a room & bills", "Bank, phone & doctor", "Finding a job & workplace English"]),
    ],
  },

  // ---------------- Gaps found in market research: adult beginners, TOEIC, C1
  {
    key: "english-zero", track: "foundations", title: "English from Zero", subtitle: "เริ่มใหม่ตั้งแต่ศูนย์ สำหรับวัยรุ่นและผู้ใหญ่",
    ages: [11, 99], levels: ["PreA1", "A1"], skills: ["speaking", "vocabulary", "grammar"], format: "one_to_one", minutes: 60, weeks: 8, rate: 500,
    description: "สำหรับคนที่ไม่มีพื้นฐานหรือทิ้งภาษาอังกฤษไปนาน เริ่มจากการอ่านออกเสียง คำที่ใช้ทุกวัน และประโยคสั้นๆ ที่พูดได้จริง ครูอธิบายเป็นภาษาไทย ไปตามจังหวะของผู้เรียน",
    outcomes: ["แนะนำตัวและคุยเรื่องใกล้ตัวด้วยประโยคสั้นๆ ได้", "ใช้คำศัพท์พื้นฐาน 300+ คำ", "แต่งประโยคบอกเล่า ปฏิเสธ และคำถามพื้นฐานได้"],
    units: [
      U("Sounds & first words", "อ่านออกเสียงและทักทาย", ["speaking", "vocabulary"], ["Letters, sounds & spelling your name", "Greetings & introductions", "Numbers, time & dates"]),
      U("Me & my day", "เล่าเรื่องตัวเอง", ["grammar", "speaking"], ["I am / you are / he is", "My family & my job", "My daily routine: present simple", "Likes & dislikes"]),
      U("Getting things done", "ใช้ในสถานการณ์จริง", ["speaking", "vocabulary"], ["Asking questions: what, where, how much", "Ordering food & shopping", "Asking for directions"]),
      U("Put it together", "ทบทวนและคุยจริง", ["speaking"], ["Talking about yesterday", "My first 5-minute conversation"]),
    ],
  },
  {
    key: "toeic-600", track: "work", title: "TOEIC Target 600+", subtitle: "Listening & Reading for Work",
    ages: [17, 99], levels: ["A2", "B1"], skills: ["exam", "listening", "reading"], format: "one_to_one", minutes: 60, weeks: 10, rate: 600,
    description: "เตรียมสอบ TOEIC Listening & Reading สำหรับสมัครงานและปรับตำแหน่ง ฝึกครบ 7 พาร์ท เน้นไวยากรณ์และคำศัพท์ธุรกิจที่ออกบ่อย พร้อมข้อสอบจำลองจับเวลาและวิเคราะห์จุดอ่อนรายพาร์ท",
    outcomes: ["รู้รูปแบบข้อสอบทั้ง 7 พาร์ทและบริหารเวลาได้", "จับใจความบทสนทนาและประกาศในที่ทำงานได้", "มีแผนแก้จุดอ่อนจากผลข้อสอบจำลอง"],
    units: [
      U("Know the test", "รูปแบบข้อสอบและจุดเริ่มต้น", ["exam"], ["Test format & diagnostic", "Your score plan"]),
      U("Listening Parts 1–4", "รูปภาพ ถามตอบ บทสนทนา ประกาศ", ["listening", "exam"], ["Part 1: photographs", "Part 2: question–response", "Part 3: conversations", "Part 4: talks & announcements"]),
      U("Reading Parts 5–7", "ไวยากรณ์ ศัพท์ การอ่าน", ["reading", "grammar", "exam"], ["Part 5: grammar patterns", "Part 5: business vocabulary", "Part 6: text completion", "Part 7: single passages", "Part 7: multiple passages"]),
      U("Mock tests", "จับเวลาจริง", ["exam"], ["Mock test 1 + review", "Mock test 2 + review", "Final strategy & weak points"]),
    ],
  },
  {
    key: "advanced-fluency", track: "speaking", title: "Advanced Fluency & IELTS 7+", subtitle: "Precise, Natural, Persuasive",
    ages: [15, 99], levels: ["B2", "C1"], skills: ["speaking", "writing", "vocabulary"], format: "one_to_one", minutes: 60, weeks: 10, rate: 700,
    description: "สำหรับคนที่สื่อสารได้ดีแล้วและอยากพูด-เขียนให้แม่น เป็นธรรมชาติ และโน้มน้าวได้ เหมาะกับการเรียนต่อ ทำงานต่างประเทศ หรือเป้าหมาย IELTS 7 ขึ้นไป",
    outcomes: ["อภิปรายประเด็นซับซ้อนได้คล่องและมีน้ำหนัก", "ใช้สำนวนและ collocations ได้เป็นธรรมชาติ", "เขียนงานเชิงวิชาการที่ชัดและกระชับ"],
    units: [
      U("Precision", "เลือกคำและโครงสร้างให้ตรง", ["vocabulary", "speaking"], ["Diagnostic & personal goals", "Collocations & nuance", "Inversion, cleft sentences & emphasis"]),
      U("Persuasion", "โต้แย้งอย่างมีน้ำหนัก", ["speaking"], ["Structuring an argument", "Conceding & countering", "Debate: a current issue"]),
      U("Advanced writing", "เขียนเชิงวิชาการ", ["writing"], ["Academic style & hedging", "Band 7+ essay workshop", "Editing for concision"]),
      U("Perform", "นำเสนอและประเมินผล", ["speaking"], ["Presentation & Q&A", "Full speaking mock + feedback"]),
    ],
  },
];

export const blueprint = (key: string) => BLUEPRINTS.find((b) => b.key === key);
export const lessonCount = (b: CourseBlueprint) => b.units.reduce((n, u) => n + u.lessons.length, 0);

export const blueprintHours = (b: CourseBlueprint) => (lessonCount(b) * b.minutes) / 60;
/** Suggested course price, rounded to a ฿…90 price point. */
export const suggestedPrice = (b: CourseBlueprint) => Math.round((blueprintHours(b) * b.rate) / 100) * 100 - 10;
