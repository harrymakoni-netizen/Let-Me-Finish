import { msg } from "../i18n";
import type { AgeGroup } from "../types";
import type { Scenario } from "./scenarios";

/**
 * What children get: scenes to try out, games, and stories, all spoken aloud.
 *
 * Nothing listens to a child here, so every line has to make sense whatever
 * they just said, or if they said nothing at all. Partners never mention how
 * anyone speaks, and never praise a child for how something came out.
 *
 * Like the modules, none of this has been reviewed by a speech and language
 * therapist yet. The page for grown-ups says so.
 */

const ages: readonly AgeGroup[] = ["child"];

export const KIDS_TALKS: Scenario[] = [
  {
    id: "playground-hello",
    title: "Making a new friend",
    role: "friend",
    channel: "in_person",
    summary: "Say hello to Mia at the playground.",
    setting: "You’re at the playground. Mia is on the swings, and the one next to her is free.",
    partner: "Mia, a girl at the playground",
    name: "Mia",
    voice: "girl",
    ages,
    whoStarts: "partner",
    opener: "Hi! I’m Mia. What’s your name?",
    tryThis: ["You could say your name, and ask Mia what she likes playing."],
    beats: [
      "Do you want to swing with me? What do you like best at the playground?",
      "Ooh, me too! What else do you like doing?",
      "I’ve got a rabbit called Biscuit. What animal would you like to have?",
    ],
    closing: "Shall we play again tomorrow? See you! Bye!",
    situations: [],
    minutes: 3,
  },
  {
    id: "name-call",
    title: "When the teacher calls your name",
    role: "teacher",
    channel: "in_person",
    summary: "It’s morning, and your name is next.",
    setting: "It’s morning at school. Your teacher is calling out everyone’s names, and yours is next.",
    partner: "Your teacher",
    voice: "woman",
    ages,
    whoStarts: "partner",
    opener: "Good morning, everyone! Let’s see who’s here today. Next on my list is you. Are you here?",
    tryThis: ["You could say “yes”, or “here”, or “good morning”. You choose."],
    beats: [
      "Good morning! What did you have for breakfast today?",
      "That sounds tasty. And what are you looking forward to today?",
    ],
    closing: "Lovely, thank you. Right, everyone, let’s begin!",
    situations: [],
    minutes: 2,
  },
  {
    id: "ask-for-help",
    title: "Asking for help at school",
    role: "teacher",
    channel: "in_person",
    summary: "One bit is tricky. Ask your teacher.",
    setting: "You’re working at your table, and one bit is tricky. Your teacher is close by.",
    partner: "Your teacher",
    voice: "woman",
    ages,
    whoStarts: "user",
    userOpensWith: "You go first. Call your teacher over and ask for help.",
    tryThis: ["You could say: “Can you help me, please?”"],
    beats: [
      "Of course I can. Show me, which bit is tricky?",
      "I see. What have you tried so far?",
      "That’s a good way to start. What do you think comes next?",
    ],
    closing: "You’re on your way now. Ask me again whenever you like.",
    situations: [],
    minutes: 3,
  },
  {
    id: "show-and-tell",
    title: "Show and tell",
    role: "teacher",
    channel: "in_person",
    summary: "Show the class something special.",
    setting: "Everyone is sitting on the carpet, and it’s your turn to show them something. It can be anything you like!",
    partner: "Your teacher and the class",
    voice: "woman2",
    ages,
    whoStarts: "user",
    userOpensWith: "You go first. What have you brought to show them?",
    tryThis: ["You could say what it is, where you got it, and why you like it."],
    beats: [
      "Thank you for bringing that in! Where did it come from?",
      "And what’s the best thing about it?",
      "Someone has a question for you. If it could talk, what would it say?",
    ],
    closing: "Thank you for showing us! Now, whose turn is it next?",
    situations: [],
    minutes: 3,
  },
  {
    id: "join-a-game",
    title: "Joining in a game",
    role: "friend",
    channel: "in_person",
    summary: "Ask Leo if you can play too.",
    setting: "Some children are playing a game, and it looks fun. Leo is standing nearest to you.",
    partner: "Leo, a boy from school",
    name: "Leo",
    voice: "boy",
    ages,
    whoStarts: "user",
    userOpensWith: "You go first. Ask Leo if you can play.",
    tryThis: ["You could say: “Can I play too?”"],
    beats: [
      "Yeah, come on! We’re explorers. What do you want to be?",
      "Cool! We’re looking for treasure. Where shall we look first?",
      "Oh no, there’s a river in the way! How are we going to get across?",
    ],
    closing: "We did it! We found the treasure! Do you want to play again later?",
    situations: [],
    minutes: 3,
  },
  {
    id: "ice-cream",
    title: "Buying an ice cream",
    role: "cashier",
    channel: "in_person",
    summary: "It’s hot, and it’s your turn to choose.",
    setting: "It’s a hot day, and you’re at the ice-cream van. It’s your turn!",
    partner: "Rosa, who sells ice cream",
    name: "Rosa",
    voice: "woman2",
    ages,
    whoStarts: "partner",
    opener: "Hello there! What would you like?",
    tryThis: ["You could ask for any flavour in the world, even a made-up one."],
    beats: [
      "Yum! Would you like that in a cone, or in a cup?",
      "And would you like something on top? I’ve got chocolate sauce, strawberries, or sprinkles.",
      "Here you are. Careful, it’s a big one! Who’s here with you today?",
    ],
    closing: "Enjoy it before it melts! Bye bye!",
    situations: [],
    minutes: 3,
  },
  {
    id: "phone-grandpa",
    title: "Phoning Grandpa",
    role: "family",
    channel: "phone",
    summary: "Ring Grandpa and tell him about your day.",
    setting: "You’re ringing Grandpa to say hello. The phone is ringing, and now he picks it up.",
    partner: "Grandpa",
    name: "Grandpa",
    voice: "man2",
    ages,
    whoStarts: "partner",
    opener: "Hello? Who’s that?",
    tryThis: ["You could say: “It’s me!” Then tell him something you did today."],
    beats: [
      "Oh, it’s you! How lovely. What have you been doing today?",
      "Well, well! Tell me a bit more about that.",
      "Guess what I saw in the garden this morning. A fox! What would you do if you saw a fox?",
      "I’ll remember that! And what shall we do when you come to see me?",
    ],
    closing: "I can’t wait. Thank you for ringing me. Bye bye!",
    situations: [],
    minutes: 3,
  },
  {
    id: "party-invite",
    title: "Inviting a friend",
    role: "friend",
    channel: "in_person",
    summary: "Ask Ana to come to your party.",
    setting: "You’re having a party, and you’d like Ana to come.",
    partner: "Ana, a friend",
    name: "Ana",
    voice: "girl",
    ages,
    whoStarts: "user",
    userOpensWith: "You go first. Ask Ana if she’d like to come to your party.",
    tryThis: ["You could say what the party is for, and when it is."],
    beats: [
      "A party? Yes please! When is it?",
      "What are we going to do there?",
      "I want to bring you a present. What sort of things do you like?",
    ],
    closing: "Okay! I’m not telling you what it is! See you at the party!",
    situations: [],
    minutes: 3,
  },
  {
    id: "tell-a-friend",
    title: "Telling a friend that you {stammer}",
    role: "friend",
    channel: "in_person",
    summary: "Tell Leo about your talking.",
    setting: "You and Leo are having a snack. You’d like to tell him that you {stammer}.",
    partner: "Leo, a friend",
    name: "Leo",
    voice: "boy",
    ages,
    whoStarts: "partner",
    opener: "You said you wanted to tell me something. What is it?",
    tryThis: ["You could say: “I {stammer}. Sometimes my words get stuck.”"],
    beats: [
      "Oh, okay. Thanks for telling me. What does it feel like?",
      "I didn’t know that. What should I do when a word gets stuck?",
      "Okay, I’ll do that. Do you want other people to know too?",
    ],
    closing: "All right! Do you want to go and play now?",
    situations: [],
    minutes: 3,
  },
  {
    id: "tell-a-grown-up",
    title: "Telling a grown-up about teasing",
    role: "family",
    channel: "in_person",
    summary: "Someone was unkind. Tell a grown-up you trust.",
    setting: "Someone was unkind about how you talk. You’ve found a grown-up you trust, and they have time to listen.",
    partner: "A grown-up you trust",
    voice: "man",
    ages,
    whoStarts: "partner",
    opener: "Hi there. You look like you want to tell me something. I’m listening.",
    tryThis: ["You could start with: “Somebody was mean to me.”"],
    beats: [
      "Thank you for telling me. It isn’t your fault. What happened?",
      "And how did that make you feel?",
      "I understand. What would you like me to do?",
    ],
    closing: "Okay. We’ll sort this out together. I’m really glad you told me.",
    situations: [],
    minutes: 3,
  },
];

export const KIDS_GAMES: Scenario[] = [
  {
    id: "game-story",
    title: "Make up a story",
    role: "guide",
    channel: "in_person",
    summary: "Dot starts it. You decide what happens.",
    setting: "Let’s make up a story! I’ll start, and you say what happens next. Anything can happen.",
    partner: "Dot",
    name: "Dot",
    voice: "guide",
    ages,
    whoStarts: "partner",
    opener: "Once upon a time, there was a dragon who lived in a shoe. What was the dragon’s name?",
    tryThis: [],
    beats: [
      "What a good name for a dragon! One day, somebody knocked on the shoe. Who was it?",
      "Oh! And what did they want?",
      "So off they went, up a mountain made of pancakes. What did they find at the top?",
      "Then it started to rain. But it wasn’t raining water! What was it raining?",
      "They ran all the way home to the shoe. And how does our story end?",
    ],
    closing: "The end! I’ve never heard that story before. Shall we make up another one some time?",
    situations: [],
    minutes: 4,
  },
  {
    id: "game-rather",
    title: "Would you rather?",
    role: "guide",
    channel: "in_person",
    summary: "Silly questions, and no wrong answers.",
    setting: "I’m going to ask you some silly questions. There are no wrong answers!",
    partner: "Dot",
    name: "Dot",
    voice: "guide",
    ages,
    whoStarts: "partner",
    opener: "Would you rather be able to fly, or be able to talk to animals? And why?",
    tryThis: [],
    beats: [
      "I wish I could do both! Would you rather live in a tree, or on a boat?",
      "Hmm, good thinking. Would you rather have a pet elephant, or a pet penguin?",
      "Where would it sleep? Okay, would you rather eat soup with a fork, or spaghetti with a spoon?",
      "How messy! Last one. Would you rather be as tiny as a mouse, or as tall as a house?",
    ],
    closing: "That was fun! Thank you for playing with me.",
    situations: [],
    minutes: 4,
  },
  {
    id: "game-alien",
    title: "Zib’s questions",
    role: "stranger",
    channel: "in_person",
    summary: "Explain our world to somebody from space.",
    setting: "Look! Zib has just landed in the garden, all the way from space. Zib doesn’t know anything about our world. Can you explain it?",
    partner: "Zib, from space",
    name: "Zib",
    voice: "boy",
    ages,
    whoStarts: "partner",
    opener: "Greetings! I am Zib. Please tell me, what is a banana?",
    tryThis: [],
    beats: [
      "How strange! And what do you do with a sock?",
      "On my planet, nobody has a bed. What is sleeping?",
      "I see. And what is a birthday?",
      "What is the very best thing in your world?",
    ],
    closing: "I will tell everyone at home. Thank you, my friend. Goodbye!",
    situations: [],
    minutes: 4,
  },
];

export const KIDS_SCENARIOS: Scenario[] = [...KIDS_TALKS, ...KIDS_GAMES];

/** How the talks are laid out. Every one of them is in exactly one place. */
export const KIDS_PLACES: { title: string; talks: string[] }[] = [
  { title: msg("With other children"), talks: ["playground-hello", "join-a-game", "party-invite", "tell-a-friend"] },
  { title: msg("At school"), talks: ["name-call", "ask-for-help", "show-and-tell"] },
  { title: msg("With grown-ups"), talks: ["ice-cream", "phone-grandpa", "tell-a-grown-up"] },
];

export interface StoryPage {
  /** Read out by Dot. `{stammer}` placeholders allowed. */
  text: string;
  art: string;
}

export interface Story {
  id: string;
  title: string;
  pages: StoryPage[];
}

export const STORIES: Story[] = [
  {
    id: "what-is-it",
    title: "What is {stammering}?",
    pages: [
      { art: "hello", text: "Hello, I’m Dot! Everybody talks in their own way. Some people {stammer}. That means their words get stuck sometimes." },
      { art: "sounds", text: "When you {stammer}, a sound might come out again and again. Or it might stretch out long. Or nothing comes out at all for a little while." },
      { art: "nobodys-fault", text: "It isn’t anybody’s fault. You didn’t do anything wrong, and neither did your family." },
      { art: "lots-of-people", text: "There are millions of people who {stammer}, all over the world. Teachers, singers, footballers, scientists. You’re not the only one." },
      { art: "what-you-say", text: "What you say matters more than how it comes out. Your words are worth waiting for." },
    ],
  },
  {
    id: "everyone-gets-a-turn",
    title: "Everyone gets a turn",
    pages: [
      { art: "catch", text: "Talking together is a bit like playing catch. First one person has the ball, and then it’s somebody else’s turn." },
      { art: "your-ball", text: "When you’re talking, it’s your turn. It’s still your turn when a word gets stuck. And it’s still your turn when you’re thinking." },
      { art: "jump-in", text: "Sometimes people jump in and finish your words for you. They might think that they’re helping." },
      { art: "please-wait", text: "You can say: “Please wait, I haven’t finished.” Or you can hold up your hand." },
      { art: "all-turns", text: "And when somebody else is talking, you can wait for them too. Everyone gets to finish." },
    ],
  },
  {
    id: "if-someone-is-unkind",
    title: "If someone is unkind",
    pages: [
      { art: "unkind", text: "Sometimes a person laughs at the way you talk, or copies it. That can hurt." },
      { art: "not-okay", text: "It isn’t your fault, and it isn’t okay." },
      { art: "your-choice", text: "You can say: “That’s just how I talk.” You can walk away. You can go and find a friend." },
      { art: "tell", text: "Then tell a grown-up you trust. That isn’t telling tales. It’s asking for help, and that’s a brave thing to do." },
      { art: "keep-telling", text: "And if the first grown-up doesn’t help, tell another one. Keep telling until somebody does." },
    ],
  },
  {
    id: "you-can-tell-people",
    title: "You can tell people",
    pages: [
      { art: "you-decide", text: "You can tell people that you {stammer}. You don’t have to. You decide who knows, and when." },
      { art: "who-to-tell", text: "Some children tell their whole class. Some tell one friend. Some don’t tell anybody. All of that is okay." },
      { art: "say-it", text: "You could say: “I {stammer}, so sometimes my words get stuck. Just wait, and I’ll finish.”" },
      { art: "what-helps", text: "You can tell them what helps, too. Like this: “Please don’t say the word for me.”" },
    ],
  },
];

export function getStory(id: string | null): Story | undefined {
  return STORIES.find((s) => s.id === id);
}

/** Said by Dot around the scenes. Kept here so they can be recorded with everything else. */
export const DOT = {
  hello: "Hello! I’m Dot. What shall we do today?",
  how: "When it’s your turn, say it out loud. Then press the big pink button.",
  feeling: "How was that?",
  thanks: "Thank you for telling me.",
  hard: "Thank you for telling me. Would you like to talk to a grown-up about it?",
  help: "If you’re sad, or worried, or someone is hurting you, tell a grown-up you trust. You can tell a teacher, or someone in your family. You can also phone one of these numbers.",
} as const;
