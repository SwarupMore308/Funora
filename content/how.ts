import type { Activity, Faq } from "@/types";

/** Step-by-step instructions, written per engine mode because that is what differs in use. */
const HOW: Record<string, [string, string, string]> = {
  "greeting:card": ["Write their name, a headline and your message", "Pick a theme, font and animation, and add a photo if you like", "Publish and send the link, or download the card as an image"],
  "greeting:letter": ["Write the line on the envelope and the letter inside", "Choose paper, handwriting and music", "Publish and send. They tap the seal to open it"],
  "greeting:site": ["Start with a main photo and an opening message", "Add moments, a gallery and a countdown", "Publish to get a small website with its own link"],
  "greeting:proposal": ["Write what leads up to the question", "Edit the question and the three answers", "Send the link and watch your dashboard, if you can bear to"],
  "greeting:invite": ["Fill in the date, time, venue and map link", "Choose a design and turn on RSVP", "Share one link or QR code and see replies in your dashboard"],
  "quiz:scored": ["Write your questions and mark the right answers", "Set the messages for high and low scores", "Share the link. Scores and names arrive in your dashboard"],
  "quiz:match": ["Answer each question yourself", "Send the link to your partner", "Compare your match percentage and talk about the differences"],
  "quiz:personality": ["Write the results people can get", "Add questions and link each option to a result", "Share it and see which result is most common"],
  "quiz:vote": ["List the people in your group", "Write the prompts", "Share the link and watch the votes add up"],
  "quiz:open": ["Write the questions you want to ask", "Send the link", "Read their answers privately in your dashboard"],
  "game:deck": ["Choose card packs and a difficulty level", "Add your own cards if you have some", "Play on one phone, or publish your version and share it"],
  "game:choice": ["Choose packs or write your own pairs", "Tap an option in each round", "See how everyone else who played answered"],
  "game:guess": ["Read the clue and guess out loud", "Tap for a hint, then reveal the answer", "Mark whether you got it and see your score"],
  "game:bingo": ["Edit the 24 squares to fit your group", "Tap the ones you have done", "Get five in a row, then download the card"],
  "game:wheel": ["Write between three and twelve slices", "Tap the wheel to spin", "Do what it says"],
  "studio:chat": ["Name the contact and write both sides", "Add times and a photo if you want", "Download the chat or share it as a page"],
  "studio:collage": ["Add up to nine photos", "Choose an arrangement and a caption", "Download the collage or share its link"],
  "studio:award": ["Write the title, the name and the reason", "Choose a certificate, rosette or trophy", "Download a PNG or PDF, or share the page"],
  "studio:nameart": ["Type a name", "Choose blocks, kites, a garland or an outline", "Download it"],
  "studio:lines": ["Type their name", "Shuffle until a line fits, then edit it", "Download the card or send the link"],
  "studio:book": ["Give it a title and a cover photo", "Add pages with dates, stories and pictures", "Choose a style and share the link"],
  "studio:story": ["Answer the prompts about the two of you", "Choose how it should be told", "Read the story and share it"],
  "studio:wrapped": ["Add both names and the year", "Write your numbers, serious or not", "Share the slides"],
  "studio:letters": ["Write a letter for each moment", "Seal some until a date, if you like", "Send one link that holds all of them"],
  "studio:quote": ["Write the quote and who said it", "Choose a font and theme", "Download it or share the link"],
  "studio:photocard": ["Add a photo", "Write a line and place it below or over the picture", "Download the card or share the link"],
  "board:inbox": ["Write your prompt or questions", "Share the link in your bio or group", "Read, reply, approve or delete in your dashboard"],
  "board:poll": ["Add questions and options", "Share the link", "Watch the results change as people vote"],
  "board:wall": ["Write a title and a short invitation", "Share the link or print the QR code", "Approve notes, or let them appear straight away"],
  "board:bucket": ["Start the list", "Share it with the group", "See which ideas have the most people in"],
  "board:admirer": ["Write something kind", "Add a few clues", "Send the link and wait for their guess"],
  "board:challenge": ["List the tasks", "Invite people with one link", "Follow everyone's progress on the page"],
};
export const howFor = (a: Activity) => HOW[`${a.engine}:${a.mode}`]!;

const RESPONDS: Faq = { q: "Do people need an account to open it?", a: "No. Anyone with the link can open it and take part. Only the person who creates and publishes needs a free account." };
const COMMON: Record<string, Faq> = {
  greeting: { q: "Can I edit it after sending?", a: "Yes. Edit it from your dashboard and publish again. The link stays the same." },
  quiz: { q: "How do I see who played?", a: "Open Responses in your dashboard for names, scores and each person's answers." },
  game: { q: "Is it free?", a: "Yes. You can play here without an account. You only need one to save and share your own version." },
  studio: { q: "Can I download what I make?", a: "Single-picture designs download as PNG or PDF. Page-style creations such as scrapbooks are shared as a link." },
  board: { q: "Can I remove a message?", a: "Yes. You can hide or delete any response, and unpublish the page at any time." },
};
export const faqsFor = (a: Activity): Faq[] => [...a.faqs, COMMON[a.engine]!, RESPONDS];
