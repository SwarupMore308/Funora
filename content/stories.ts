/** Couple story templates. Written by hand; blanks are filled with the creator's answers. */
export interface StoryParts { a: string; b: string; where: string; when: string; first: string; habit: string; joke: string; dream: string }
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const bare = (x: string) => x.trim().replace(/[.!]+$/, "");
export function tellStory(style: string, raw: StoryParts): { title: string; paragraphs: string[] } {
  const p = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, bare(v)])) as unknown as StoryParts;
  if (style === "fairytale") return { title: `The tale of ${p.a} and ${p.b}`, paragraphs: [
    `Once upon a time${p.when ? `, on ${p.when}` : ""}, two people walked into ${p.where} without the faintest idea that a story had been waiting there for them. One was called ${p.a}. The other was called ${p.b}.`,
    p.first && `The first thing anyone remembers is this: ${p.first}. No trumpets sounded. A pigeon may have looked up.`,
    p.habit && `As the seasons turned, small wonders were discovered. ${cap(p.habit)}. In a lesser tale this would have been a curse. Here it was the beginning of everything.`,
    p.joke && `There were storms, as there are in all good stories, but the two of them had a charm against every one of them: ${p.joke}. One mention, and the clouds gave up.`,
    `${p.dream ? `They say the next chapter holds ${p.dream}. ` : ""}And they lived, not perfectly, but happily, and with a great deal of tea, ever after.`].filter(Boolean) };
  if (style === "news") return { title: `Local pair ${p.a} and ${p.b} confirmed to be extremely in love`, paragraphs: [
    `${cap(p.where)}. Sources have confirmed what friends suspected for months: ${p.a} and ${p.b}, who first met here${p.when ? ` on ${p.when}` : ""}, are together and show no sign of stopping.`,
    p.first && `Witnesses recall the first sighting clearly. "${cap(p.first)}," said one onlooker, who asked not to be named because they have been telling this story at every dinner since.`,
    p.habit && `Our investigation has uncovered further details. ${cap(p.habit)}. When asked for comment, both parties laughed for a suspicious length of time.`,
    p.joke && `Experts believe the relationship is powered largely by one recurring subject: ${p.joke}. Attempts by reporters to understand why it is funny have failed.`,
    `${p.dream ? `Plans are said to be under way for ${p.dream}. ` : ""}This is a developing story. We expect it to develop for several decades.`].filter(Boolean) };
  return { title: `${p.a} and ${p.b}: a romantic comedy`, paragraphs: [
    `Open on ${p.where}${p.when ? `. It is ${p.when}` : ""}. The music is a little too cheerful. Enter ${p.a}, who is only here by accident. Enter ${p.b}, who will later claim to have noticed first.`,
    p.first && `The meet-cute, for the record: ${p.first}. Neither of them says anything clever. Both of them rehearse better lines all the way home.`,
    p.habit && `Cue the montage. Phone calls that go on too long, plans that were supposed to be casual, and a discovery: ${p.habit}. It should be annoying. It is, slightly. It is also the best part.`,
    p.joke && `Every romantic comedy needs a running gag, and theirs is ${p.joke}. It gets less funny to everyone else each year and more funny to them.`,
    `${p.dream ? `Final scene: ${p.dream}. ` : ""}Nobody runs through an airport. Nobody needs to. They are already home. Roll credits.`].filter(Boolean) };
}
