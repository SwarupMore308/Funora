import type { Lang } from "@/types";

/**
 * Words visitors see around a creation. The creator picks the language per page.
 * Hindi and Marathi were written for this interface, not machine-translated from festival text,
 * and should still be read once by a native speaker before launch.
 */
const en = {
  open: "Tap to open", dear: "For", from: "From", reply: "Write back", yourName: "Your name", yourMessage: "Your message", send: "Send", sent: "Sent", sentPrivate: "Only the person who made this page can read it.",
  start: "Start", next: "Next", back: "Back", finish: "See my result", again: "Play again", score: "You got", outOf: "out of", match: "match", leaderboard: "Leaderboard", rightAnswer: "Right answer", yourAnswer: "Your answer",
  typeAnswer: "Type your answer", nameNeeded: "Add your name first.", answerAll: "Choose an answer to continue.", vote: "Vote", voted: "Thanks, your vote is in.", votes: "votes", anonymous: "Anonymous", stayAnonymous: "Send without my name", waiting: "Thanks! It will show here once approved.",
  coming: "I am coming", maybe: "Maybe", notComing: "I cannot come", guests: "How many people?", days: "days to go", today: "It is today!", map: "Open map", hostedBy: "Hosted by", hint: "Hint", reveal: "Show answer", gotIt: "Got it", missed: "Missed it",
  draw: "Next card", spin: "Spin", spinning: "Spinning…", bingo: "Bingo!", sealed: "Sealed until", error: "That did not go through. Check your connection and try again.", already: "You have already answered from this device.", guess: "Who do you think it is?", done: "Done", wall: "Messages", empty: "No messages yet. Be the first.", music: "Music", stop: "Stop music", suggest: "Suggest an idea", imIn: "Save my picks", progress: "Save my progress", repliedBy: "Reply",
};
export type Dict = Record<keyof typeof en, string>;
const hi: Dict = {
  open: "खोलने के लिए छुएँ", dear: "के लिए", from: "की ओर से", reply: "जवाब लिखें", yourName: "आपका नाम", yourMessage: "आपका संदेश", send: "भेजें", sent: "भेज दिया", sentPrivate: "इसे केवल यह पेज बनाने वाला पढ़ सकता है।",
  start: "शुरू करें", next: "आगे", back: "पीछे", finish: "नतीजा देखें", again: "फिर से खेलें", score: "आपके सही जवाब", outOf: "में से", match: "मेल", leaderboard: "लीडरबोर्ड", rightAnswer: "सही जवाब", yourAnswer: "आपका जवाब",
  typeAnswer: "अपना जवाब लिखें", nameNeeded: "पहले अपना नाम लिखें।", answerAll: "आगे बढ़ने के लिए एक जवाब चुनें।", vote: "वोट दें", voted: "धन्यवाद, आपका वोट मिल गया।", votes: "वोट", anonymous: "गुमनाम", stayAnonymous: "बिना नाम के भेजें", waiting: "धन्यवाद! मंज़ूरी के बाद यह यहाँ दिखेगा।",
  coming: "मैं आ रहा/रही हूँ", maybe: "शायद", notComing: "मैं नहीं आ पाऊँगा/पाऊँगी", guests: "कितने लोग?", days: "दिन बाकी", today: "आज ही है!", map: "नक्शा खोलें", hostedBy: "मेज़बान", hint: "संकेत", reveal: "जवाब दिखाएँ", gotIt: "पता था", missed: "नहीं पता था",
  draw: "अगला कार्ड", spin: "घुमाएँ", spinning: "घूम रहा है…", bingo: "बिंगो!", sealed: "तब तक बंद", error: "भेजा नहीं जा सका। इंटरनेट देखकर फिर कोशिश करें।", already: "इस डिवाइस से जवाब दिया जा चुका है।", guess: "आपके ख़याल से कौन है?", done: "हो गया", wall: "संदेश", empty: "अभी कोई संदेश नहीं। पहला आप लिखें।", music: "संगीत", stop: "संगीत बंद करें", suggest: "एक सुझाव दें", imIn: "मेरी पसंद सहेजें", progress: "मेरी प्रगति सहेजें", repliedBy: "जवाब",
};
const mr: Dict = {
  open: "उघडण्यासाठी स्पर्श करा", dear: "साठी", from: "कडून", reply: "उत्तर लिहा", yourName: "तुमचे नाव", yourMessage: "तुमचा संदेश", send: "पाठवा", sent: "पाठवले", sentPrivate: "हे फक्त पान बनवणारी व्यक्ती वाचू शकते.",
  start: "सुरू करा", next: "पुढे", back: "मागे", finish: "निकाल पाहा", again: "पुन्हा खेळा", score: "तुमची बरोबर उत्तरे", outOf: "पैकी", match: "जुळणी", leaderboard: "गुणफलक", rightAnswer: "बरोबर उत्तर", yourAnswer: "तुमचे उत्तर",
  typeAnswer: "तुमचे उत्तर लिहा", nameNeeded: "आधी तुमचे नाव लिहा.", answerAll: "पुढे जाण्यासाठी एक उत्तर निवडा.", vote: "मत द्या", voted: "धन्यवाद, तुमचे मत मिळाले.", votes: "मते", anonymous: "निनावी", stayAnonymous: "नावाशिवाय पाठवा", waiting: "धन्यवाद! मंजुरीनंतर ते इथे दिसेल.",
  coming: "मी येणार", maybe: "कदाचित", notComing: "मला जमणार नाही", guests: "किती जण?", days: "दिवस बाकी", today: "आजच आहे!", map: "नकाशा उघडा", hostedBy: "निमंत्रक", hint: "सूचना", reveal: "उत्तर दाखवा", gotIt: "माहीत होते", missed: "माहीत नव्हते",
  draw: "पुढचे कार्ड", spin: "फिरवा", spinning: "फिरत आहे…", bingo: "बिंगो!", sealed: "तोपर्यंत बंद", error: "पाठवता आले नाही. इंटरनेट तपासून पुन्हा प्रयत्न करा.", already: "या डिव्हाइसवरून आधीच उत्तर दिले आहे.", guess: "तुम्हाला कोण वाटते?", done: "झाले", wall: "संदेश", empty: "अजून संदेश नाहीत. पहिला तुम्ही लिहा.", music: "संगीत", stop: "संगीत थांबवा", suggest: "एक कल्पना सुचवा", imIn: "माझी निवड जतन करा", progress: "माझी प्रगती जतन करा", repliedBy: "उत्तर",
};
export const DICT: Record<Lang, Dict> = { en, hi, mr };
export const LANGS: { value: Lang; label: string }[] = [{ value: "en", label: "English" }, { value: "hi", label: "हिन्दी" }, { value: "mr", label: "मराठी" }];
