/** Built-in question packs. Creators switch packs on and add their own cards on top. */
export type Level = "easy" | "medium" | "bold";
export interface DeckCard { id: string; text: string; kind?: string; level: Level }
type Pack<T> = { key: string; name: string; for: string; items: T[] };

const deck = (key: string, name: string, forKey: string, kind: string | undefined, easy: string[], medium: string[], bold: string[]): Pack<DeckCard> => ({
  key, name, for: forKey,
  items: ([["easy", easy], ["medium", medium], ["bold", bold]] as const).flatMap(([level, xs]) => xs.map((text, i) => ({ id: `${key}-${level}-${i}`, text, kind, level }))),
});

export const DECK_PACKS: Pack<DeckCard>[] = [
  deck("truths", "Truths", "truth-or-dare", "Truth",
    ["What is the last thing you searched on your phone?", "Which song do you play on repeat but never admit to?", "What is your most-used emoji, and why?", "What was your childhood nickname?", "Which food could you eat every single day?", "What is the oldest thing in your cupboard?"],
    ["What is a small lie you tell often?", "Who here would you call at 3 a.m., and why?", "What is something you pretended to understand?", "When did you last cry at a film?", "Which school memory still makes you cringe?", "What is a habit you hide from guests?"],
    ["What is the most embarrassing message you have sent to the wrong person?", "What is an opinion you have never said out loud in this group?", "What did you once blame on someone else?", "Which person here surprised you most when you got to know them?", "What would you change about your last big decision?"]),
  deck("dares", "Dares", "truth-or-dare", "Dare",
    ["Speak in rhymes until your next turn.", "Do your best impression of someone in the room.", "Say the alphabet backwards from M.", "Give a weather report for this room.", "Balance a book on your head for one round.", "Compliment every person here in one breath."],
    ["Let the person on your left choose your profile photo for an hour.", "Sing the chorus of the last song you heard.", "Call a friend and talk only in questions for thirty seconds.", "Dance with no music for twenty seconds.", "Read your last sent message in a news anchor's voice.", "Sell a spoon to the group as if it were a luxury car."],
    ["Send a voice note of you laughing to a family member.", "Let the group write your next status update.", "Do a dramatic farewell speech to your phone.", "Act out your morning routine in fast forward.", "Swap one item you are wearing with someone who agrees."]),
  deck("never", "Never have I ever", "never-have-i-ever", undefined,
    ["Never have I ever fallen asleep in class.", "Never have I ever laughed at a joke I did not get.", "Never have I ever eaten dessert before dinner.", "Never have I ever missed a train or bus by seconds.", "Never have I ever waved back at someone who was not waving at me.", "Never have I ever watched a whole series in one weekend."],
    ["Never have I ever pretended to be on a call to avoid someone.", "Never have I ever re-gifted a present.", "Never have I ever cancelled plans to sleep.", "Never have I ever forgotten a close friend's birthday.", "Never have I ever cut my own hair.", "Never have I ever got lost with the map open."],
    ["Never have I ever sent a message about someone to that same person.", "Never have I ever quit something on the first day.", "Never have I ever taken a trip with no plan and no booking.", "Never have I ever told a secret I promised to keep.", "Never have I ever cried at work or college."]),
  deck("rapid", "Rapid fire", "rapid-fire", undefined,
    ["Tea or coffee?", "Mountains or sea?", "First word when you hear 'Monday'?", "Window seat or aisle?", "Favourite street food?", "Early bird or night owl?", "One app you could delete today?", "Best season?"],
    ["Name three films in ten seconds.", "A teacher you still remember?", "Your perfect day in five words?", "One thing you always lose?", "A sound you cannot stand?", "Who in this room is the best cook?", "Describe your week with an animal."],
    ["One thing you would tell your sixteen-year-old self?", "Biggest risk you are glad you took?", "Something you are secretly good at?", "What do people get wrong about you?", "What are you putting off right now?"]),
  deck("sentences", "Finish the sentence", "finish-the-sentence", undefined,
    ["The best part of my day is…", "If I had a boat, I would name it…", "My superpower would be…", "The smell that takes me home is…", "On a free Sunday you will find me…"],
    ["I knew we would be friends when…", "People are always surprised that I…", "The advice I ignore the most is…", "I could talk for an hour about…", "The bravest thing I did this year was…"],
    ["I have never told this group that…", "I hope that in five years we…", "The thing I am most grateful to you for is…", "I wish I had said sorry when…"]),
  deck("likely", "Most likely to", "most-likely-game", undefined,
    ["Who is most likely to fall asleep at the party?", "Who is most likely to befriend every dog on the street?", "Who is most likely to be late to their own wedding?", "Who is most likely to order for everyone?", "Who is most likely to laugh at the wrong moment?", "Who is most likely to forget their own phone number?"],
    ["Who is most likely to become famous by accident?", "Who is most likely to survive a week with no phone?", "Who is most likely to start a business this year?", "Who is most likely to win a quiz show?", "Who is most likely to move to another country?", "Who is most likely to cry during an advert?"],
    ["Who is most likely to talk their way out of a fine?", "Who is most likely to write a book about this group?", "Who is most likely to go on a trip with one hour's notice?", "Who is most likely to keep the biggest secret?"]),
  deck("challenges", "Challenges", "random-challenge", undefined,
    ["Drink a full glass of water right now.", "Send a kind message to someone you have not spoken to this month.", "Draw the person next to you in thirty seconds.", "Learn to say 'thank you' in a new language.", "Stand on one leg until the next card.", "Name ten things in this room that are blue."],
    ["Go one hour without checking social media.", "Cook something you have never made before.", "Write down five good things about this week.", "Take a photo of something ordinary and make it look grand.", "Walk for fifteen minutes with no headphones.", "Tell a story using only six words."],
    ["Wake up an hour earlier tomorrow.", "Call a relative and ask for a story you have never heard.", "Give away one thing you do not use.", "Say yes to the next harmless idea someone suggests.", "Finish the task you have avoided the longest."]),
  deck("couple", "For couples", "couple-questions-deck", undefined,
    ["What was I wearing when we first met?", "Which song sounds like us?", "What meal would you make me on a bad day?"],
    ["What is a small thing I do that you love?", "Where should we go next, and why?", "When did you know this was serious?"],
    ["What should we do more often?", "What are you looking forward to in the next five years?", "What do you need from me on a hard day?"]),
];

export interface Pair { id: string; a: string; b: string }
const pairs = (key: string, name: string, forKey: string, xs: [string, string][]): Pack<Pair> => ({ key, name, for: forKey, items: xs.map(([a, b], i) => ({ id: `${key}-${i}`, a, b })) });
export const CHOICE_PACKS: Pack<Pair>[] = [
  pairs("wyr-classic", "Everyday dilemmas", "would-you-rather", [["Always be ten minutes late", "Always be an hour early"], ["Give up sweets for a year", "Give up spicy food for a year"], ["Read minds but never switch it off", "Turn invisible but only when alone"], ["Live by the sea with no internet", "Live in a big city with no balcony"], ["Speak every language", "Play every instrument"], ["Have a pause button", "Have a rewind button"], ["Never queue again", "Never lose anything again"], ["Eat the same dinner forever", "Never repeat a dinner"]]),
  pairs("wyr-silly", "Gloriously silly", "would-you-rather", [["Have spaghetti for hair", "Sweat mango juice"], ["Fight one goose the size of a bus", "Fight fifty buses the size of a goose"], ["Honk when you laugh", "Squeak when you walk"], ["Only whisper", "Only shout"], ["Have a tail", "Have antlers"], ["Be followed by a tiny brass band", "Have a narrator only you can hear"]]),
  pairs("wyr-big", "Big questions", "would-you-rather", [["Know how your story ends", "Change one thing in the past"], ["Be respected", "Be loved"], ["Travel for a year alone", "Travel for a month with friends"], ["Be the best at one thing", "Be good at everything"], ["Have more time", "Have more money"]]),
  pairs("tot-daily", "Daily life", "this-or-that", [["Tea", "Coffee"], ["Sunrise", "Sunset"], ["Call", "Text"], ["Window seat", "Aisle seat"], ["Book", "Film"], ["Sweet", "Salty"], ["Plan it", "Wing it"], ["Shower", "Bath"], ["Winter", "Summer"], ["Cats", "Dogs"]]),
  pairs("tot-food", "Food fight", "this-or-that", [["Vada pav", "Samosa"], ["Dosa", "Paratha"], ["Biryani", "Pulao"], ["Pizza", "Noodles"], ["Mango", "Strawberry"], ["Ice cream", "Gulab jamun"], ["Street food", "Home food"], ["Cooking", "Ordering in"]]),
  pairs("tot-travel", "Travel", "this-or-that", [["Mountains", "Beach"], ["Train", "Flight"], ["Backpack", "Suitcase"], ["Itinerary", "Get lost"], ["Museum", "Market"], ["Road trip", "City break"]]),
];

export interface Clue { id: string; clue: string; answer: string; hint: string }
const clues = (key: string, name: string, forKey: string, xs: [string, string, string][]): Pack<Clue> => ({ key, name, for: forKey, items: xs.map(([clue, answer, hint], i) => ({ id: `${key}-${i}`, clue, answer, hint })) });
export const GUESS_PACKS: Pack<Clue>[] = [
  clues("emoji-phrases", "Phrases", "guess-using-emojis", [["🐘🧠", "Memory like an elephant", "You never forget"], ["🌧️🐱🐶", "Raining cats and dogs", "Take an umbrella"], ["🍰🚶", "A piece of cake", "Very easy"], ["⏰✈️", "Time flies", "Where did the day go?"], ["❄️🦶", "Cold feet", "Second thoughts"], ["🐝🦵", "The bee's knees", "Simply the best"], ["🔥🌙🛢️", "Burn the midnight oil", "Late-night study"]]),
  clues("emoji-food", "Food", "guess-using-emojis", [["🫓🥔🌶️", "Aloo paratha", "A breakfast favourite"], ["🍞🥔🧄", "Vada pav", "Mumbai's own"], ["🍚🍗🌿", "Biryani", "Layered and slow cooked"], ["🥭🥛", "Mango lassi", "Summer in a glass"], ["🌽🔥🍋", "Roasted corn", "Best in the rain"], ["💧⚪🌿", "Pani puri", "One bite only"]]),
  clues("emoji-places", "Places", "guess-using-emojis", [["🗼🥐", "Paris", "City of light"], ["🕌🤍💔", "Taj Mahal", "Built for love, in Agra"], ["🗽🍎", "New York", "It never sleeps"], ["🏖️🥥🎉", "Goa", "Where the trip never leaves the group chat"], ["🐪🏜️🔺", "Egypt", "Very old, very pointy"], ["🌊🚤🏠🌴", "Kerala", "Backwaters"]]),
  clues("films-plot", "Films by plot", "guess-the-movie", [["Two friends take a road trip to find the classmate who changed their lives.", "3 Idiots", "All is well"], ["A village stakes its taxes on a cricket match.", "Lagaan", "2001"], ["A father trains his daughters to wrestle.", "Dangal", "Based on a real family"], ["A ship, an iceberg and a door with enough room for two.", "Titanic", "1997"], ["A lion cub runs from home and comes back a king.", "The Lion King", "Hakuna matata"], ["Two strangers miss a train in Europe and find each other in Punjab.", "Dilwale Dulhania Le Jayenge", "Palat"], ["A clownfish crosses the ocean for his son.", "Finding Nemo", "Just keep swimming"]]),
  clues("films-emoji", "Films by emoji", "guess-the-movie", [["👨‍🚀🌽⏳🕳️", "Interstellar", "Watch the clock"], ["🧙‍♂️⚡👓🚂", "Harry Potter", "Platform nine and three-quarters"], ["🦇🌃🃏", "The Dark Knight", "Why so serious?"], ["🐼🥋", "Kung Fu Panda", "Skadoosh"], ["🧊👭⛄", "Frozen", "Do not let the cold bother you"], ["🦖🏝️🚙", "Jurassic Park", "Life finds a way"]]),
  clues("songs-story", "Songs by description", "guess-the-song", [["A birthday tune nearly everyone on Earth can sing.", "Happy Birthday to You", "There is cake"], ["A bedtime song about a small, distant light.", "Twinkle Twinkle Little Star", "Look up"], ["A winter tune about bells on a one-horse sleigh.", "Jingle Bells", "Ha ha ha"], ["A New Year's Eve song from Scotland about old friends.", "Auld Lang Syne", "Everyone hums the second verse"], ["A round about rowing gently, merrily, down a stream.", "Row, Row, Row Your Boat", "Life is but a dream"], ["A six-minute rock epic from 1975 with an opera section.", "Bohemian Rhapsody", "Queen"], ["A 2017 Spanish-language hit whose title means 'slowly'.", "Despacito", "Luis Fonsi"], ["A 1998 A. R. Rahman song filmed on top of a moving train.", "Chaiyya Chaiyya", "Dil Se"]]),
];

export const LINE_PACKS: Pack<{ id: string; text: string; level: Level }>[] = [
  { key: "roast", name: "Friendly roast", for: "roast-generator", items: [
    ["easy", "{name} replies 'on my way' while still choosing socks."], ["easy", "{name} has 47 browser tabs open and one of them is playing music."], ["easy", "{name} says 'one last episode' the way pilots say 'slight turbulence'."],
    ["easy", "{name} takes 200 photos and says there isn't a single good one."], ["easy", "{name} orders 'nothing for me' and then eats half your fries."], ["medium", "{name}'s sense of direction is so bad the map asks for help."],
    ["medium", "{name} starts a diet every Monday. The calendar is getting tired."], ["medium", "{name} doesn't snore. {name} narrates."], ["medium", "{name} has never been wrong, only 'misquoted'."],
    ["medium", "{name}'s cooking brings people together, mostly outside, waiting for the smoke to clear."], ["bold", "If overthinking were a sport, {name} would think about entering, for a year."], ["bold", "{name} gives great advice. Shame {name} has never met anyone who follows it, including {name}."], ["bold", "{name} put 'good with people' on the CV and then muted the family group."],
  ].map(([level, text], i) => ({ id: `roast-${i}`, level: level as Level, text: text! })) },
  { key: "compliment", name: "Compliments", for: "compliment-generator", items: [
    ["easy", "{name} makes ordinary days worth telling stories about."], ["easy", "{name} listens like nobody else is in the room."], ["easy", "Everything is a little funnier when {name} is around."], ["easy", "{name} remembers the small things, and that is a big thing."],
    ["medium", "{name} is the person you want next to you when the plan falls apart."], ["medium", "{name} has a way of making people feel braver than they are."], ["medium", "If kindness had a handwriting, it would look like {name}'s."], ["medium", "{name} turns 'we should meet' into an actual date and time."],
    ["bold", "The world got lucky with {name}, and so did I."], ["bold", "{name} is proof that strength and softness fit in the same person."], ["bold", "I am a better person for having known {name}."],
  ].map(([level, text], i) => ({ id: `compliment-${i}`, level: level as Level, text: text! })) },
];

export const packsFor = (activityKey: string) => [
  ...DECK_PACKS.map((p) => ({ key: p.key, name: p.name, family: "deck", for: p.for })),
  ...CHOICE_PACKS.map((p) => ({ key: p.key, name: p.name, family: "choice", for: p.for })),
  ...GUESS_PACKS.map((p) => ({ key: p.key, name: p.name, family: "guess", for: p.for })),
].filter((p) => p.for === activityKey);

export function resolveDeck(packs: string[], level: string, own: { id: string; text?: string }[]): DeckCard[] {
  const built = DECK_PACKS.filter((p) => packs.includes(p.key)).flatMap((p) => p.items).filter((c) => level === "mixed" || !level || c.level === level);
  return [...own.filter((o) => o.text?.trim()).map((o) => ({ id: o.id, text: o.text!, level: "medium" as Level })), ...built];
}
export function resolvePairs(packs: string[], own: { id: string; a?: string; b?: string }[]): Pair[] {
  return [...own.filter((o) => o.a?.trim() && o.b?.trim()).map((o) => ({ id: o.id, a: o.a!, b: o.b! })), ...CHOICE_PACKS.filter((p) => packs.includes(p.key)).flatMap((p) => p.items)];
}
export function resolveClues(packs: string[], own: { id: string; clue?: string; answer?: string; hint?: string }[]): Clue[] {
  return [...own.filter((o) => o.clue?.trim() && o.answer?.trim()).map((o) => ({ id: o.id, clue: o.clue!, answer: o.answer!, hint: o.hint ?? "" })), ...GUESS_PACKS.filter((p) => packs.includes(p.key)).flatMap((p) => p.items)];
}
