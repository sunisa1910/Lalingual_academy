// Ready-made word sets for the Word Power course: one per lesson, 12 words each (A2–B1).
// Line format: word | part of speech | picture | meaning in simple English | example with the {word} marked
export type WordDraft = { word: string; pos: string; emoji: string; meaning: string; example: string; note: string };
export type ReadySet = { key: string; title: string; level: string; words: WordDraft[] };

const set = (key: string, title: string, level: string, text: string): ReadySet => ({
  key, title, level,
  words: text.trim().split("\n").map((l) => {
    const [word, pos, emoji, meaning, example] = l.split("|").map((x) => x.trim());
    return { word, pos, emoji, meaning, example, note: "" };
  }),
});

export const READY_SETS: ReadySet[] = [
  set("wp-1", "Personality adjectives", "A2–B1", `
reliable|adjective|🤝|you can trust this person to do what they say|Ask Maya to help. She is very {reliable}.
generous|adjective|🎁|happy to give money, time or help to others|My uncle is {generous}. He always pays for lunch.
patient|adjective|⏳|able to wait or explain without getting angry|A good teacher is {patient} with beginners.
confident|adjective|😎|sure that you can do something well|I feel {confident} because I practised a lot.
curious|adjective|🔍|wanting to know or learn about things|Young children are {curious} and ask many questions.
lazy|adjective|🛋️|not wanting to work or do anything|I was too {lazy} to cook, so I ordered a pizza.
honest|adjective|💬|telling the truth|Please be {honest}. Do you like my new haircut?
shy|adjective|🙈|nervous about talking to new people|He was {shy} at first, but now he talks to everyone.
hard-working|adjective|💪|putting a lot of effort into work or study|She is {hard-working}. She studies every evening.
stubborn|adjective|🫏|not wanting to change your mind|My brother is {stubborn}. He never listens to advice.
cheerful|adjective|😄|happy and showing it|The {cheerful} waiter made everyone smile.
polite|adjective|🙏|speaking and acting in a respectful way|It is {polite} to say thank you.`),
  set("wp-2", "Emotions & reactions", "A2–B1", `
nervous|adjective|😬|worried about something that is going to happen|I always feel {nervous} before a test.
proud|adjective|🏅|pleased about something you or someone else did|Her parents were {proud} of her exam results.
disappointed|adjective|😞|sad because something was not as good as you hoped|We were {disappointed} when the trip was cancelled.
embarrassed|adjective|😳|feeling shy or silly in front of people|I was {embarrassed} when I forgot his name.
relieved|adjective|😮‍💨|happy because something bad did not happen|I was {relieved} to find my passport.
jealous|adjective|😒|unhappy because someone has what you want|He was {jealous} of his friend's new phone.
excited|adjective|🤩|very happy about something that will happen|The kids are {excited} about the beach trip.
confused|adjective|😕|not able to understand something|I'm {confused}. Can you explain it again?
grateful|adjective|💐|wanting to say thank you for something|I am {grateful} for all your help.
lonely|adjective|🌧️|sad because you are not with other people|She felt {lonely} in the new city.
annoyed|adjective|😤|a little angry|He was {annoyed} because the bus was late again.
surprised|adjective|😲|feeling something unexpected happened|I was {surprised} to see snow in October.`),
  set("wp-3", "Daily routines & chores", "A2", `
wake up|phrasal verb|⏰|stop sleeping|I {wake up} at six thirty every day.
get dressed|phrase|👕|put on your clothes|He had a shower and {got dressed}.
do the laundry|phrase|🧺|wash your clothes|I {do the laundry} every Sunday.
sweep|verb|🧹|clean the floor with a broom|Please {sweep} the kitchen floor.
tidy|verb|🧸|put things back in the right place|{Tidy} your room before you go out.
commute|verb|🚆|travel to work or school regularly|She {commutes} to work by train.
take out the rubbish|phrase|🗑️|carry the waste outside|It's your turn to {take out the rubbish}.
water|verb|🪴|give water to plants|Don't forget to {water} the plants.
nap|noun|😴|a short sleep during the day|I took a {nap} after lunch.
stay up|phrasal verb|🌙|go to bed later than usual|We {stayed up} late to watch the match.
errand|noun|🛍️|a short trip to do a small job|I have to run an {errand} at the post office.
hardly ever|phrase|🙅|almost never|I {hardly ever} eat breakfast.`),
  set("wp-4", "Food, cooking & eating out", "A2–B1", `
recipe|noun|📖|instructions for cooking something|This {recipe} is easy to follow.
ingredient|noun|🧄|one of the foods you use to make a dish|Garlic is the main {ingredient} in this sauce.
boil|verb|🫧|cook in very hot water|{Boil} the eggs for eight minutes.
fry|verb|🍳|cook in hot oil|{Fry} the onions until they are brown.
chop|verb|🔪|cut into small pieces|{Chop} the carrots before you cook them.
spicy|adjective|🌶️|having a strong, hot taste|This curry is too {spicy} for me.
sour|adjective|🍋|having a sharp taste like lemon|Green mangoes taste {sour}.
leftovers|noun|🥡|food that remains after a meal|We ate the {leftovers} for lunch the next day.
bill|noun|🧾|the paper that shows how much you must pay|Could we have the {bill}, please?
tip|noun|🪙|extra money you give for good service|We left a {tip} for the friendly waiter.
book a table|phrase|📞|ask a restaurant to keep a table for you|I'd like to {book a table} for two.
portion|noun|🍽️|the amount of food for one person|The {portions} here are huge!`),
  set("wp-5", "Body & health", "A2–B1", `
headache|noun|🤕|a pain in your head|I have a {headache} from looking at the screen.
fever|noun|🤒|a body temperature that is too high|She stayed in bed because she had a {fever}.
cough|verb|😷|push air from your throat with a sudden noise|He {coughed} all night and couldn't sleep.
sore|adjective|🦵|painful, often after exercise|My legs are {sore} after the long walk.
injury|noun|🩹|damage to the body|He can't play because of a knee {injury}.
recover|verb|🌤️|become healthy again|It took her a week to {recover} from the flu.
appointment|noun|📅|a time you agree to see someone, such as a doctor|I have a dentist {appointment} at ten.
prescription|noun|📝|a doctor's note that lets you get medicine|Take this {prescription} to the pharmacy.
symptom|noun|🌡️|a sign that you are ill|A runny nose is a {symptom} of a cold.
stretch|verb|🧘|make your arms or legs as long as you can|Always {stretch} before you run.
dizzy|adjective|😵‍💫|feeling that everything is turning around|I felt {dizzy} when I stood up quickly.
keep fit|phrase|🏃|stay healthy and strong|He swims twice a week to {keep fit}.`),
  set("wp-6", "Jobs & workplaces", "B1", `
colleague|noun|👥|a person you work with|My {colleague} showed me how to use the printer.
deadline|noun|📆|the last day or time to finish something|The {deadline} for the report is Friday.
salary|noun|💵|the money you get for your job each month or year|The job has a good {salary}.
apply for|phrasal verb|📨|ask officially for something, such as a job|She {applied for} three jobs last month.
experience|noun|🧰|knowledge you get from doing something|Do you have any {experience} in sales?
promotion|noun|📈|a move to a better job in the same company|He got a {promotion} after two years.
overtime|noun|🌃|extra hours you work|I did two hours of {overtime} yesterday.
resign|verb|👋|tell your employer you are leaving your job|She decided to {resign} and start a business.
shift|noun|🔁|a period of work, such as day or night|My {shift} starts at six in the morning.
in charge of|phrase|🧭|responsible for something|Who is {in charge of} the project?
skill|noun|🎯|something you can do well|Good listening is an important {skill}.
part-time|adjective|🕒|working only some of the day or week|He has a {part-time} job at a café.`),
  set("wp-7", "Money & shopping", "A2–B1", `
afford|verb|💳|have enough money to buy something|I can't {afford} a new laptop right now.
bargain|noun|🏷️|something you buy for a very good price|These shoes were a {bargain}, only ten dollars!
refund|noun|💸|money you get back when you return something|The shop gave me a full {refund}.
receipt|noun|🧾|a paper that shows what you paid|Keep the {receipt} in case you want to return it.
save up|phrasal verb|🐷|keep money to buy something later|I'm {saving up} for a trip to Japan.
borrow|verb|🤲|take something and give it back later|Can I {borrow} twenty dollars until Monday?
lend|verb|🫴|give something to someone who will return it|She {lent} me her umbrella.
discount|noun|✂️|an amount taken off the price|Students get a ten percent {discount}.
waste|verb|🚮|use too much of something in a bad way|Don't {waste} money on things you don't need.
worth|adjective|💎|having a value of; good enough for|The ticket was expensive, but it was {worth} it.
try on|phrasal verb|🧥|put on clothes to see if they fit|Can I {try on} this jacket?
sold out|phrase|🚫|having no more left to sell|The concert tickets are {sold out}.`),
  set("wp-8", "Technology & social media", "B1", `
download|verb|⬇️|copy something from the internet to your device|I {downloaded} the app this morning.
password|noun|🔑|a secret word you use to sign in|Choose a strong {password} for your email.
charge|verb|🔋|put electricity into a battery|I need to {charge} my phone.
update|noun|🔄|a newer version of a program|The {update} fixed the problem.
post|verb|📤|put something on a website or app|She {posted} a photo of her cat.
follow|verb|➕|choose to see someone's posts|I {follow} a few cooking channels.
device|noun|📱|a machine such as a phone or tablet|You can watch it on any {device}.
crash|verb|💥|suddenly stop working|My computer {crashed} before I saved the file.
privacy|noun|🔒|keeping your personal life and information secret|Check your {privacy} settings.
scroll|verb|👆|move up or down on a screen|{Scroll} down to see the comments.
go viral|phrase|🚀|spread very quickly on the internet|Her video {went viral} in one day.
back up|phrasal verb|☁️|make a copy to keep your files safe|{Back up} your photos every month.`),
  set("wp-9", "Prefixes & suffixes", "B1", `
unfair|adjective|⚖️|un- = not: not right or equal|It's {unfair} that he got two and I got one.
impossible|adjective|🧗|im- = not: that cannot be done|It's {impossible} to finish this in one hour.
disagree|verb|🙅|dis- = opposite: have a different opinion|I {disagree} with you about that film.
rewrite|verb|✍️|re- = again: write again|Please {rewrite} this paragraph.
misunderstand|verb|❓|mis- = wrongly: understand in the wrong way|Sorry, I {misunderstood} your question.
overcook|verb|🔥|over- = too much: cook for too long|Don't {overcook} the fish.
useful|adjective|🛠️|-ful = full of: helping you do something|This map is really {useful}.
careless|adjective|🫗|-less = without: not thinking about what you do|He made a {careless} mistake.
happiness|noun|☀️|-ness makes a noun: the feeling of being happy|Money can't buy {happiness}.
teamwork|noun|🚣|two words together: working well as a group|Good {teamwork} helped us win.
decision|noun|🚦|-sion makes a noun from decide: a choice you make|It was a difficult {decision}.
enjoyable|adjective|🎉|-able = can be: giving pleasure|We had an {enjoyable} evening.`),
  set("wp-10", "Phrasal verbs you need", "B1", `
look after|phrasal verb|🧑‍🍼|take care of|Can you {look after} my dog this weekend?
find out|phrasal verb|🕵️|get information|I want to {find out} when the course starts.
give up|phrasal verb|🏳️|stop trying|Don't {give up}! You are nearly there.
run out of|phrasal verb|🥛|have no more of something|We have {run out of} milk.
turn down|phrasal verb|🔉|make quieter, or say no to an offer|Could you {turn down} the music, please?
get along|phrasal verb|👫|have a good relationship|I {get along} well with my neighbours.
put off|phrasal verb|🗓️|do something later than planned|We {put off} the picnic because of the rain.
look forward to|phrasal verb|🤗|feel happy about something in the future|I {look forward to} meeting you.
pick up|phrasal verb|🚗|collect someone or something|I'll {pick up} the kids at four.
figure out|phrasal verb|🧩|find the answer by thinking|I can't {figure out} this puzzle.
break down|phrasal verb|🛠️|stop working (a car or machine)|Our car {broke down} on the way home.
show up|phrasal verb|🚪|arrive|He {showed up} an hour late.`),
];
export const readySetFor = (lessonTitle: string) => READY_SETS.find((s) => s.title === lessonTitle);

/** "word | meaning | example" per line, or columns pasted from Excel / Google Sheets. */
export function parseWords(text: string): WordDraft[] {
  return text.split(/\r?\n/).map((l) => (l.includes("\t") ? l.split("\t") : l.split("|")).map((x) => x.trim()))
    .filter((c) => c[0]).slice(0, 60).map(([word, meaning = "", example = "", note = ""]) => ({
      word: word.slice(0, 80), pos: "", emoji: "", meaning: meaning.slice(0, 300), note: note.slice(0, 200),
      example: markWord(example.slice(0, 300), word),
    }));
}
/** Marks the target word in the example when the teacher has not done it. */
export function markWord(example: string, word: string) {
  if (!example || /\{.+\}/.test(example)) return example;
  const i = example.toLowerCase().indexOf(word.toLowerCase());
  return i < 0 ? example : `${example.slice(0, i)}{${example.slice(i, i + word.length)}}${example.slice(i + word.length)}`;
}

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
