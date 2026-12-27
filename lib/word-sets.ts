// Ready-made word sets for the Word Power course: one per lesson, 12 words each (A2–B1).
// Line format: word | part of speech | picture | meaning in simple English | example with the {word} marked | question for conversation
export type WordDraft = { word: string; pos: string; emoji: string; meaning: string; example: string; note: string; question: string };
export type ReadySet = { key: string; title: string; level: string; rolePlay: string; words: WordDraft[] };

const set = (key: string, title: string, level: string, rolePlay: string, text: string): ReadySet => ({
  key, title, level, rolePlay,
  words: text.trim().split("\n").map((l) => {
    const [word, pos, emoji, meaning, example, question = ""] = l.split("|").map((x) => x.trim());
    return { word, pos, emoji, meaning, example, note: "", question };
  }),
});

export const READY_SETS: ReadySet[] = [
  set("wp-1", "Personality adjectives", "A2–B1", "You are choosing one new person for a small team. | You think experience matters most. | You think personality matters most.", `
reliable|adjective|🤝|you can trust this person to do what they say|Ask Maya to help. She is very {reliable}.|Who is the most reliable person you know? What makes you trust them?
generous|adjective|🎁|happy to give money, time or help to others|My uncle is {generous}. He always pays for lunch.|What is the most generous thing someone has done for you?
patient|adjective|⏳|able to wait or explain without getting angry|A good teacher is {patient} with beginners.|When do you find it hard to be patient?
confident|adjective|😎|sure that you can do something well|I feel {confident} because I practised a lot.|What makes a person look confident, even when they are nervous?
curious|adjective|🔍|wanting to know or learn about things|Young children are {curious} and ask many questions.|What subject are you curious about at the moment?
lazy|adjective|🛋️|not wanting to work or do anything|I was too {lazy} to cook, so I ordered a pizza.|Is it sometimes good to be lazy? When?
honest|adjective|💬|telling the truth|Please be {honest}. Do you like my new haircut?|Is it always right to be honest with friends?
shy|adjective|🙈|nervous about talking to new people|He was {shy} at first, but now he talks to everyone.|Were you shy as a child? Are you different now?
hard-working|adjective|💪|putting a lot of effort into work or study|She is {hard-working}. She studies every evening.|Can a hard-working person still have a good work–life balance?
stubborn|adjective|🫏|not wanting to change your mind|My brother is {stubborn}. He never listens to advice.|Who is the most stubborn person in your family? Give an example.
cheerful|adjective|😄|happy and showing it|The {cheerful} waiter made everyone smile.|What helps you stay cheerful on a difficult day?
polite|adjective|🙏|speaking and acting in a respectful way|It is {polite} to say thank you.|What is polite in your country but may seem strange to visitors?`),
  set("wp-2", "Emotions & reactions", "A2–B1", "Two friends meet after a big day. | Something did not go as you hoped. Explain how you feel. | Listen, ask questions and share a similar experience.", `
nervous|adjective|😬|worried about something that is going to happen|I always feel {nervous} before a test.|What do you do to calm down when you feel nervous?
proud|adjective|🏅|pleased about something you or someone else did|Her parents were {proud} of her exam results.|What are you proud of from the last year?
disappointed|adjective|😞|sad because something was not as good as you hoped|We were {disappointed} when the trip was cancelled.|Tell me about a film, trip or meal that disappointed you.
embarrassed|adjective|😳|feeling shy or silly in front of people|I was {embarrassed} when I forgot his name.|What is a small mistake that made you feel embarrassed?
relieved|adjective|😮‍💨|happy because something bad did not happen|I was {relieved} to find my passport.|When did you last feel relieved? What happened?
jealous|adjective|😒|unhappy because someone has what you want|He was {jealous} of his friend's new phone.|Can being jealous ever push people to do better?
excited|adjective|🤩|very happy about something that will happen|The kids are {excited} about the beach trip.|What are you excited about this month?
confused|adjective|😕|not able to understand something|I'm {confused}. Can you explain it again?|What do you do when you are confused in a meeting or a class?
grateful|adjective|💐|wanting to say thank you for something|I am {grateful} for all your help.|Who are you grateful to, and why?
lonely|adjective|🌧️|sad because you are not with other people|She felt {lonely} in the new city.|Can people feel lonely in a big city? What helps?
annoyed|adjective|😤|a little angry|He was {annoyed} because the bus was late again.|What small things make you feel annoyed?
surprised|adjective|😲|feeling something unexpected happened|I was {surprised} to see snow in October.|What has surprised you recently?`),
  set("wp-3", "Daily routines & chores", "A2", "Two housemates need to share the housework fairly. | You work late and are often tired. | You do most of the housework and want a change.", `
wake up|phrasal verb|⏰|stop sleeping|I {wake up} at six thirty every day.|What time do you wake up on a perfect day?
get dressed|phrase|👕|put on your clothes|He had a shower and {got dressed}.|How long does it take you to get dressed in the morning?
do the laundry|phrase|🧺|wash your clothes|I {do the laundry} every Sunday.|Who does the laundry in your home? Is that fair?
sweep|verb|🧹|clean the floor with a broom|Please {sweep} the kitchen floor.|How often do you sweep or clean your floors?
tidy|verb|🧸|put things back in the right place|{Tidy} your room before you go out.|Are you a tidy person, or do you like some mess?
commute|verb|🚆|travel to work or school regularly|She {commutes} to work by train.|How do you commute, and what do you do on the way?
take out the rubbish|phrase|🗑️|carry the waste outside|It's your turn to {take out the rubbish}.|Which is worse: taking out the rubbish or washing the dishes?
water|verb|🪴|give water to plants|Don't forget to {water} the plants.|Do you water any plants? Are you good at keeping them alive?
nap|noun|😴|a short sleep during the day|I took a {nap} after lunch.|Should companies let people take a nap at work?
stay up|phrasal verb|🌙|go to bed later than usual|We {stayed up} late to watch the match.|What makes you stay up too late?
errand|noun|🛍️|a short trip to do a small job|I have to run an {errand} at the post office.|What errands do you have to do this week?
hardly ever|phrase|🙅|almost never|I {hardly ever} eat breakfast.|What is something you hardly ever do, but would like to do more?`),
  set("wp-4", "Food, cooking & eating out", "A2–B1", "You are at a busy restaurant. | You are the customer. There is a problem with your meal. | You work there. Solve the problem politely.", `
recipe|noun|📖|instructions for cooking something|This {recipe} is easy to follow.|Which recipe do you know by heart?
ingredient|noun|🧄|one of the foods you use to make a dish|Garlic is the main {ingredient} in this sauce.|What ingredient do you always have in your kitchen?
boil|verb|🫧|cook in very hot water|{Boil} the eggs for eight minutes.|What dishes from your country do you boil?
fry|verb|🍳|cook in hot oil|{Fry} the onions until they are brown.|Do you fry food often, or do you cook in a healthier way?
chop|verb|🔪|cut into small pieces|{Chop} the carrots before you cook them.|Which vegetable do you hate to chop?
spicy|adjective|🌶️|having a strong, hot taste|This curry is too {spicy} for me.|How spicy do you like your food?
sour|adjective|🍋|having a sharp taste like lemon|Green mangoes taste {sour}.|Do you enjoy sour food? What is your favourite?
leftovers|noun|🥡|food that remains after a meal|We ate the {leftovers} for lunch the next day.|What do you usually do with leftovers?
bill|noun|🧾|the paper that shows how much you must pay|Could we have the {bill}, please?|When friends eat out, who should pay the bill?
tip|noun|🪙|extra money you give for good service|We left a {tip} for the friendly waiter.|Do people leave a tip in your country? Is it a good idea?
book a table|phrase|📞|ask a restaurant to keep a table for you|I'd like to {book a table} for two.|For a special dinner, where would you book a table?
portion|noun|🍽️|the amount of food for one person|The {portions} here are huge!|Are restaurant portions too big or too small?`),
  set("wp-5", "Body & health", "A2–B1", "You are at a clinic. | You do not feel well. Describe the problem. | You are the doctor. Ask questions and give simple advice.", `
headache|noun|🤕|a pain in your head|I have a {headache} from looking at the screen.|What do people usually do when they have a headache?
fever|noun|🤒|a body temperature that is too high|She stayed in bed because she had a {fever}.|Should people stay home from work when they have a fever?
cough|verb|😷|push air from your throat with a sudden noise|He {coughed} all night and couldn't sleep.|What home remedies for a cough do you know?
sore|adjective|🦵|painful, often after exercise|My legs are {sore} after the long walk.|What activity makes people feel sore the next day?
injury|noun|🩹|damage to the body|He can't play because of a knee {injury}.|Which sports cause the most injuries, do you think?
recover|verb|🌤️|become healthy again|It took her a week to {recover} from the flu.|What helps people recover faster: rest, food or good company?
appointment|noun|📅|a time you agree to see someone, such as a doctor|I have a dentist {appointment} at ten.|Do you prefer to make an appointment online or by phone?
prescription|noun|📝|a doctor's note that lets you get medicine|Take this {prescription} to the pharmacy.|Why do some medicines need a prescription?
symptom|noun|🌡️|a sign that you are ill|A runny nose is a {symptom} of a cold.|Is it a good idea to look up symptoms on the internet?
stretch|verb|🧘|make your arms or legs as long as you can|Always {stretch} before you run.|When is the best time of day to stretch?
dizzy|adjective|😵‍💫|feeling that everything is turning around|I felt {dizzy} when I stood up quickly.|What could make someone feel dizzy on a hot day?
keep fit|phrase|🏃|stay healthy and strong|He swims twice a week to {keep fit}.|What is the easiest way to keep fit if you are busy?`),
  set("wp-6", "Jobs & workplaces", "B1", "You are at a job interview. | You want the job. Talk about your experience and skills. | You are the manager. Ask about deadlines, shifts and teamwork.", `
colleague|noun|👥|a person you work with|My {colleague} showed me how to use the printer.|What makes someone a good colleague?
deadline|noun|📆|the last day or time to finish something|The {deadline} for the report is Friday.|Do you work better with a deadline or without one?
salary|noun|💵|the money you get for your job each month or year|The job has a good {salary}.|Would you take a lower salary for a job you love?
apply for|phrasal verb|📨|ask officially for something, such as a job|She {applied for} three jobs last month.|What was the last thing you applied for?
experience|noun|🧰|knowledge you get from doing something|Do you have any {experience} in sales?|Which matters more, experience or education?
promotion|noun|📈|a move to a better job in the same company|He got a {promotion} after two years.|Is a promotion always a good thing?
overtime|noun|🌃|extra hours you work|I did two hours of {overtime} yesterday.|Should overtime always be paid?
resign|verb|👋|tell your employer you are leaving your job|She decided to {resign} and start a business.|What are good reasons to resign from a job?
shift|noun|🔁|a period of work, such as day or night|My {shift} starts at six in the morning.|Would you prefer a morning shift or a night shift?
in charge of|phrase|🧭|responsible for something|Who is {in charge of} the project?|Do you like being in charge of other people?
skill|noun|🎯|something you can do well|Good listening is an important {skill}.|What skill would you like to learn next year?
part-time|adjective|🕒|working only some of the day or week|He has a {part-time} job at a café.|Is a part-time job a good idea for students?`),
  set("wp-7", "Money & shopping", "A2–B1", "You are in a clothing shop. | You want to return a jacket, but you have lost the receipt. | You work there. Explain the rules and offer a solution.", `
afford|verb|💳|have enough money to buy something|I can't {afford} a new laptop right now.|What would you buy if you could afford anything?
bargain|noun|🏷️|something you buy for a very good price|These shoes were a {bargain}, only ten dollars!|What is the best bargain you have ever found?
refund|noun|💸|money you get back when you return something|The shop gave me a full {refund}.|Have you ever asked for a refund? What happened?
receipt|noun|🧾|a paper that shows what you paid|Keep the {receipt} in case you want to return it.|Do you keep your receipts? For how long?
save up|phrasal verb|🐷|keep money to buy something later|I'm {saving up} for a trip to Japan.|What are you saving up for, or what would you like to save up for?
borrow|verb|🤲|take something and give it back later|Can I {borrow} twenty dollars until Monday?|Is it a bad idea to borrow money from a friend?
lend|verb|🫴|give something to someone who will return it|She {lent} me her umbrella.|What would you never lend to anyone?
discount|noun|✂️|an amount taken off the price|Students get a ten percent {discount}.|Does a big discount make you buy things you don't need?
waste|verb|🚮|use too much of something in a bad way|Don't {waste} money on things you don't need.|What do people waste the most money on?
worth|adjective|💎|having a value of; good enough for|The ticket was expensive, but it was {worth} it.|What expensive thing is really worth the price?
try on|phrasal verb|🧥|put on clothes to see if they fit|Can I {try on} this jacket?|Do you try on clothes in shops or buy them online?
sold out|phrase|🚫|having no more left to sell|The concert tickets are {sold out}.|What do you do when something you want is sold out?`),
  set("wp-8", "Technology & social media", "B1", "Two colleagues plan a page for a small business. | You want to post every day and go viral. | You worry about privacy and quality.", `
download|verb|⬇️|copy something from the internet to your device|I {downloaded} the app this morning.|What is the most useful app you have downloaded?
password|noun|🔑|a secret word you use to sign in|Choose a strong {password} for your email.|How do you remember all your passwords?
charge|verb|🔋|put electricity into a battery|I need to {charge} my phone.|How long can you go without charging your phone?
update|noun|🔄|a newer version of a program|The {update} fixed the problem.|Do you install updates straight away or wait?
post|verb|📤|put something on a website or app|She {posted} a photo of her cat.|What kind of things do you post, if anything?
follow|verb|➕|choose to see someone's posts|I {follow} a few cooking channels.|Who is interesting to follow, and why?
device|noun|📱|a machine such as a phone or tablet|You can watch it on any {device}.|Which device could you not live without?
crash|verb|💥|suddenly stop working|My computer {crashed} before I saved the file.|What do you do when your computer crashes?
privacy|noun|🔒|keeping your personal life and information secret|Check your {privacy} settings.|How much privacy do people have online today?
scroll|verb|👆|move up or down on a screen|{Scroll} down to see the comments.|Do you scroll on your phone before you sleep?
go viral|phrase|🚀|spread very quickly on the internet|Her video {went viral} in one day.|Why do some videos go viral?
back up|phrasal verb|☁️|make a copy to keep your files safe|{Back up} your photos every month.|How do you back up your photos?`),
  set("wp-9", "Prefixes & suffixes", "B1", "Your group has to choose one new rule for the office or school. | You think the rule is useful. | You think the rule is unfair. Find a solution together.", `
unfair|adjective|⚖️|un- = not: not right or equal|It's {unfair} that he got two and I got one.|What rule do you think is unfair?
impossible|adjective|🧗|im- = not: that cannot be done|It's {impossible} to finish this in one hour.|What seemed impossible to you, but you did it?
disagree|verb|🙅|dis- = opposite: have a different opinion|I {disagree} with you about that film.|What do you and your friends disagree about?
rewrite|verb|✍️|re- = again: write again|Please {rewrite} this paragraph.|Have you ever had to rewrite something important?
misunderstand|verb|❓|mis- = wrongly: understand in the wrong way|Sorry, I {misunderstood} your question.|Tell me about a time when someone misunderstood you.
overcook|verb|🔥|over- = too much: cook for too long|Don't {overcook} the fish.|Which food is easy to overcook?
useful|adjective|🛠️|-ful = full of: helping you do something|This map is really {useful}.|What is the most useful advice you have ever had?
careless|adjective|🫗|-less = without: not thinking about what you do|He made a {careless} mistake.|What makes people careless at work?
happiness|noun|☀️|-ness makes a noun: the feeling of being happy|Money can't buy {happiness}.|Does happiness come from people, work or free time?
teamwork|noun|🚣|two words together: working well as a group|Good {teamwork} helped us win.|When is teamwork better than working alone?
decision|noun|🚦|-sion makes a noun from decide: a choice you make|It was a difficult {decision}.|What was the best decision you made this year?
enjoyable|adjective|🎉|-able = can be: giving pleasure|We had an {enjoyable} evening.|What is an enjoyable way to spend a rainy day?`),
  set("wp-10", "Phrasal verbs you need", "B1", "Two friends are planning a weekend trip, but the plan has changed. | Your car has broken down. Explain and suggest a new plan. | You have been looking forward to the trip. Help find a solution.", `
look after|phrasal verb|🧑‍🍼|take care of|Can you {look after} my dog this weekend?|Have you ever looked after a child or an animal? How was it?
find out|phrasal verb|🕵️|get information|I want to {find out} when the course starts.|How do you find out about events in your area?
give up|phrasal verb|🏳️|stop trying|Don't {give up}! You are nearly there.|What would be hard for you to give up?
run out of|phrasal verb|🥛|have no more of something|We have {run out of} milk.|What do you always run out of at home?
turn down|phrasal verb|🔉|make quieter, or say no to an offer|Could you {turn down} the music, please?|Have you ever turned down an invitation or an offer? Why?
get along|phrasal verb|👫|have a good relationship|I {get along} well with my neighbours.|What helps people get along at work?
put off|phrasal verb|🗓️|do something later than planned|We {put off} the picnic because of the rain.|What job do you always put off?
look forward to|phrasal verb|🤗|feel happy about something in the future|I {look forward to} meeting you.|What are you looking forward to?
pick up|phrasal verb|🚗|collect someone or something|I'll {pick up} the kids at four.|Who would you pick up from the airport at five in the morning?
figure out|phrasal verb|🧩|find the answer by thinking|I can't {figure out} this puzzle.|How do you figure out a problem that seems too difficult?
break down|phrasal verb|🛠️|stop working (a car or machine)|Our car {broke down} on the way home.|What would you do if your car broke down far from home?
show up|phrasal verb|🚪|arrive|He {showed up} an hour late.|What do you do when a friend shows up late?`),
];
export const readySetFor = (lessonTitle: string) => READY_SETS.find((s) => s.title === lessonTitle);

/** "word | meaning | example | question" per line, or columns pasted from Excel / Google Sheets. */
export function parseWords(text: string): WordDraft[] {
  return text.split(/\r?\n/).map((l) => (l.includes("\t") ? l.split("\t") : l.split("|")).map((x) => x.trim()))
    .filter((c) => c[0]).slice(0, 60).map(([word, meaning = "", example = "", question = ""]) => ({
      word: word.slice(0, 80), pos: "", emoji: "", meaning: meaning.slice(0, 300), note: "", question: question.slice(0, 300),
      example: markWord(example.slice(0, 300), word),
    }));
}
/** Marks the target word in the example when the teacher has not done it. */
export function markWord(example: string, word: string) {
  if (!example || /\{.+\}/.test(example)) return example;
  const i = example.toLowerCase().indexOf(word.toLowerCase());
  return i < 0 ? example : `${example.slice(0, i)}{${example.slice(i, i + word.length)}}${example.slice(i + word.length)}`;
}

/** "situation | role A | role B", with a general one for sets that have none. */
export function rolePlayOf(text: string) {
  const [situation, a, b] = text.split("|").map((x) => x.trim());
  return situation ? { situation, a: a ?? "", b: b ?? "" }
    : { situation: "Two people meet after a long time and have a lot to talk about.", a: "Tell some news from your life.", b: "Ask questions and give your opinion." };
}
export const questionOf = (w: { word: string; question: string }) => w.question || `What does “${w.word}” make you think of in your own life?`;

// ---- helpers shared by the class screen and home practice
export const plain = (example: string) => example.replace(/[{}]/g, "");
export const gapOf = (example: string) => example.match(/\{(.+?)\}/)?.[1] ?? "";
export const withGap = (example: string) => example.replace(/\{.+?\}/, "_____");
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
export const sameWord = (answer: string, w: { word: string; example: string }) => !!norm(answer) && [w.word, gapOf(w.example)].some((x) => norm(x) === norm(answer));
export const usesWord = (sentence: string, w: { word: string; example: string }) => [w.word, gapOf(w.example)].some((x) => !!norm(x) && ` ${norm(sentence)}`.includes(` ${norm(x)}`));
export const mix = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const s = window.speechSynthesis; s.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = 0.9;
  const v = s.getVoices().find((x) => x.lang.replace("_", "-").startsWith("en")); if (v) u.voice = v;
  s.speak(u);
}
