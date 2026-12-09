// What a new demo account starts with: enough to try every feature without
// typing anything first.

import type { AnswerGrade, Question } from "@/models/types";

export const DEMO_NAME = "Demo Student";

export const demoFolders = [
  { key: "biology", title: "Biology 101", icon: "🧬" },
  { key: "algorithms", title: "Algorithms", icon: "💻" },
];

export const demoNotes: {
  title: string;
  icon?: string;
  folder?: string;
  /** Starts out in the trash, so there's something to restore. */
  trashed?: boolean;
  markdown: string;
  /** Starts in the sidebar's Favorites section. */
  favorite?: boolean;
  /** Starts in "Recently visited", as if opened this long ago. */
  openedMinutesAgo?: number;
}[] = [
  {
    title: "Welcome to NotePal",
    icon: "👋",
    favorite: true,
    openedMinutesAgo: 5,
    markdown: `This is a demo account filled with sample notes, so you can try everything straight away. It's deleted automatically after 24 hours.

## Where to start

Open **Getting started** at the bottom of the sidebar (on a phone, it's in the menu). It lists the main features, and **Show me** takes you to each one and points at what to click.

## More to try

- [ ] Open **Cell Structure** in the *Biology 101* folder and ask the chat on the right: *"What does the mitochondria do?"*
- [ ] Click **New** in the sidebar, then **New flashcards**, and generate a deck from one of the notes
- [ ] On **Home**, open the chat **Clearer Big-O intro** under Recent chats. NotePal AI proposed an edit to a note there; **Accept** applies it
- [ ] Hover above a note's title and click **Add icon**, or click the icon to change it
- [ ] Open **Trash** at the bottom of the sidebar and restore **Old study plan**

This note links to [Photosynthesis](note:Photosynthesis). Linked notes list their backlinks under the title, and **Graph** in the sidebar shows every note and the links between them.

## How it works

Notes save as you type. The sidebar, titles and flashcards update instantly, and pages you've already opened load from a local cache, even after a reload.`,
  },
  {
    title: "Cell Structure",
    icon: "🔬",
    openedMinutesAgo: 2 * 60,
    folder: "biology",
    markdown: `## Overview

All living things are made of **cells**, the smallest unit of life. There are two broad kinds:

- **Prokaryotic cells** (bacteria, archaea): no nucleus; DNA floats in the cytoplasm in a region called the *nucleoid*.
- **Eukaryotic cells** (plants, animals, fungi): DNA is enclosed in a nucleus, and the cell has membrane-bound organelles.

## Organelles

- **Nucleus**: holds the cell's DNA and controls gene expression (see [DNA and Protein Synthesis](note:DNA and Protein Synthesis)).
- **Mitochondria**: produce ATP through cellular respiration (see [Cellular Respiration](note:Cellular Respiration)), which is why they're called the "powerhouse of the cell". They have their own DNA.
- **Ribosomes**: build proteins by translating mRNA. Found free in the cytoplasm or on the rough ER.
- **Endoplasmic reticulum (ER)**: the *rough ER* (with ribosomes) makes proteins; the *smooth ER* makes lipids and detoxifies.
- **Golgi apparatus**: modifies, sorts and packages proteins for transport.
- **Lysosomes**: break down waste with digestive enzymes (mostly in animal cells).
- **Cell membrane**: a phospholipid bilayer that controls what enters and leaves the cell.

## Plant vs. animal cells

Plant cells also have a **cell wall** made of cellulose, **chloroplasts** for photosynthesis (see [Photosynthesis](note:Photosynthesis)), and a large **central vacuole** that stores water and keeps the cell rigid.

> Tip: the chat on the right can quiz you on this note. Try asking "Test me on organelles."`,
  },
  {
    title: "Photosynthesis",
    icon: "🌱",
    openedMinutesAgo: 26 * 60,
    folder: "biology",
    markdown: `## The big picture

Photosynthesis turns light energy into chemical energy stored in glucose:

\`6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂\`

It happens in the **chloroplasts**, mostly in leaf cells. For where chloroplasts sit among the other organelles, see [Cell Structure](note:Cell Structure).

## Stage 1: Light-dependent reactions

- Take place in the **thylakoid membranes**.
- **Chlorophyll** absorbs light, which splits water molecules (*photolysis*) and releases **oxygen** as a by-product.
- The energy is stored in **ATP** and **NADPH**.

## Stage 2: The Calvin cycle (light-independent)

- Takes place in the **stroma**.
- Uses ATP and NADPH to fix **CO₂** into sugar.
- The enzyme **RuBisCO** attaches CO₂ to a five-carbon molecule (RuBP). It's thought to be the most abundant protein on Earth.

## Limiting factors

The rate of photosynthesis depends on **light intensity**, **CO₂ concentration** and **temperature**. Whichever is in shortest supply limits the rate.

The glucose made here is broken down again in [Cellular Respiration](note:Cellular Respiration).`,
  },
  {
    title: "Cellular Respiration",
    icon: "⚡",
    folder: "biology",
    markdown: `Cellular respiration releases the energy stored in glucose and stores it in **ATP**:

\`C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP\`

It is the reverse of [Photosynthesis](note:Photosynthesis), and most of it happens in the mitochondria (see [Cell Structure](note:Cell Structure)).

## Stages

1. **Glycolysis** (cytoplasm): glucose is split into two pyruvate, making 2 ATP.
2. **Krebs cycle** (mitochondrial matrix): pyruvate is broken down to CO₂, loading NADH and FADH₂.
3. **Electron transport chain** (inner membrane): NADH and FADH₂ power the making of about 30 ATP, and oxygen is turned into water.`,
  },
  {
    title: "DNA and Protein Synthesis",
    icon: "🧬",
    folder: "biology",
    markdown: `DNA holds the instructions for building proteins. They are read in two steps:

1. **Transcription** (nucleus): a gene is copied into **mRNA**.
2. **Translation** (ribosomes): the mRNA is read three bases at a time, and **tRNA** brings the matching amino acids.

Where the nucleus and ribosomes sit in the cell is in [Cell Structure](note:Cell Structure). The ATP this work uses comes from [Cellular Respiration](note:Cellular Respiration).`,
  },
  {
    title: "Big-O Notation",
    icon: "📈",
    folder: "algorithms",
    markdown: `Big-O describes how an algorithm's running time (or memory) grows as the input size *n* grows. It ignores constants and keeps the fastest-growing term.

Worked examples: [Binary Search](note:Binary Search) and [Sorting Algorithms](note:Sorting Algorithms).

## Common complexities

- **O(1)**, constant: reading an array element by index, a hash map lookup
- **O(log n)**, logarithmic: binary search
- **O(n)**, linear: looping over a list once
- **O(n log n)**: efficient sorts like merge sort
- **O(n²)**, quadratic: nested loops over the same list, e.g. bubble sort
- **O(2ⁿ)**, exponential: naive recursive Fibonacci

## Rules of thumb

1. Drop constants: O(2n) is O(n).
2. Drop smaller terms: O(n² + n) is O(n²).
3. Steps in sequence add; nested steps multiply.

\`\`\`
for (const a of items) {      // n times
  for (const b of items) {    //   × n times
    compare(a, b);            // = O(n²)
  }
}
\`\`\``,
  },
  {
    title: "Binary Search",
    icon: "🔎",
    folder: "algorithms",
    markdown: `Binary search finds a value in a **sorted** list by halving the range it looks in:

1. Look at the middle item.
2. If it's the target, stop.
3. If the target is smaller, repeat on the left half; otherwise on the right half.

Each step halves what's left, so it takes **O(log n)** steps (see [Big-O Notation](note:Big-O Notation)). The list has to be sorted first, which is what [Sorting Algorithms](note:Sorting Algorithms) are for.`,
  },
  {
    title: "Sorting Algorithms",
    icon: "🔢",
    folder: "algorithms",
    markdown: `How the common sorts compare, using [Big-O Notation](note:Big-O Notation):

- **Bubble sort**: swaps neighbours that are out of order. O(n²).
- **Insertion sort**: grows a sorted section one item at a time. O(n²), but fast on nearly sorted lists.
- **Merge sort**: splits the list in half, sorts each half and merges them. O(n log n).
- **Quicksort**: partitions around a pivot. O(n log n) on average, O(n²) in the worst case.

A sorted list can be searched with [Binary Search](note:Binary Search).`,
  },
  {
    title: "Exam dates",
    icon: "📅",
    markdown: `- Biology 101 midterm: week 7
- Algorithms quiz: week 8
- Biology 101 final: week 14`,
  },
  {
    title: "Old study plan",
    trashed: true,
    markdown: `A note that was moved to the trash. Restore it from **Trash** in the sidebar, or leave it: pages in the trash are deleted automatically after 30 days.

- Monday: cell structure
- Wednesday: photosynthesis
- Friday: practice quiz`,
  },
];

/**
 * A workspace chat that ends with a proposed edit to a note, still waiting
 * to be accepted, so the diff can be seen without asking for one first.
 */
export const demoEditChat = {
  title: "Clearer Big-O intro",
  /** Title of the demo note the edit is for. */
  note: "Big-O Notation",
  minutesAgo: 45,
  question:
    "In @Big-O Notation, make the second sentence of the intro clearer and add O(n!) to the list.",
  /** "NOTE" becomes a link to the note. */
  answer:
    "I've proposed two changes to NOTE: a clearer second sentence in the intro, and an **O(n!)** entry at the end of the list. The note changes only if you accept the edit below.",
  summary: "Rewrites the second sentence of the intro and adds O(n!) to the list.",
  edits: [
    {
      find: "It ignores constants and keeps the fastest-growing term.",
      replace:
        "It keeps only the fastest-growing term and drops constants, so it shows the trend rather than an exact time.",
    },
    {
      find: "- **O(2ⁿ)**, exponential: naive recursive Fibonacci",
      replace:
        "- **O(2ⁿ)**, exponential: naive recursive Fibonacci\n- **O(n!)**, factorial: trying every ordering of a list",
    },
  ],
};

/**
 * Skills for the AI chat (Settings → Skills). A new account has none, so
 * these are what typing "/" shows in a demo account. See lib/skills.ts.
 */
export const demoSkills = [
  {
    name: "summarize",
    description: "Summarize a note",
    body: `Summarize the note I attached or named. If this chat is beside a note, use that note. If you can't tell which note I mean, ask me.

Write:
1. A two or three sentence overview.
2. **Key points**: the main ideas as a list, most important first.
3. **Terms to know**: the important terms with a one-line definition each.

Use only what the note says, and link the note once.`,
  },
  {
    name: "flashcards",
    description: "Make flashcards",
    body: `Create a flashcard deck from the note I attached or named, or on this topic: {{input}}

For a topic, search my notes first and use what you find. If my notes don't cover it, write the cards from general knowledge and say so.

Write 12 cards unless I asked for another number: one idea per card, a short question on the front and a short answer on the back. Then tell me in a sentence what you made and link the deck.`,
  },
  {
    name: "quiz",
    description: "Make a quiz",
    body: `Create a quiz from the note I attached or named, or on this topic: {{input}}

For a topic, search my notes first and use what you find. If my notes don't cover it, write the quiz from general knowledge and say so.

Write 8 multiple-choice questions unless I asked for another number, each testing one idea, with plausible wrong answers. Then tell me in a sentence what you made and link the quiz.`,
  },
  {
    name: "study-plan",
    description: "Make a study plan",
    body: `Write a study plan for this goal or deadline: {{input}}

List my notes, flashcard decks and quizzes first, and read the notes that matter for the goal.

Lay the plan out as a table with one row per day from today to the deadline (one week if I gave no date). Each row says what to do and with which note, deck or quiz, linked. Put harder material earlier and end with a practice quiz. After the table, list the topics that have no deck or quiz yet. Do not create anything.`,
  },
  {
    name: "cornell",
    description: "Write Cornell notes",
    body: `Rewrite the note I attached or named as Cornell notes.

- **Cues and notes**: a two-column table. The left column has a short question or keyword, the right column has the notes that answer it.
- **Summary**: three or four sentences at the end.

Use only what the note says. Show the result in the chat; do not change the note.

Note or topic: {{input}}`,
  },
  {
    name: "eli5",
    description: "Explain like I'm five",
    body: `Explain this as you would to a five-year-old: {{input}}

Use short sentences and everyday words, and one comparison to something a child knows. Keep it under 120 words. If my notes cover it, base the explanation on them and link the note.`,
  },
  {
    name: "exam-questions",
    description: "Write exam questions",
    body: `Write the exam questions a teacher would most likely set on the note I attached or named.

1. Five short-answer questions.
2. Two longer questions that ask me to explain or compare.

After the questions, add a section called "Answers" with a model answer for each one. Use only what the note covers.`,
  },
];

export const demoFlashcardDeck = {
  title: "Cell Biology Basics",
  favorite: true,
  openedMinutesAgo: 5 * 60,
  flashcards: [
    { front: "What is the smallest unit of life?", back: "The cell" },
    { front: "Which organelle produces ATP?", back: "Mitochondria" },
    { front: "Where is a eukaryotic cell's DNA kept?", back: "In the nucleus" },
    { front: "What do ribosomes make?", back: "Proteins" },
    { front: "Rough ER vs. smooth ER?", back: "Rough makes proteins; smooth makes lipids" },
    { front: "What does the Golgi apparatus do?", back: "Packages and ships proteins" },
    { front: "Three structures only plant cells have?", back: "Cell wall, chloroplasts, central vacuole" },
    { front: "Do prokaryotes have a nucleus?", back: "No, their DNA is in the nucleoid" },
  ],
};

// One question of every type. The first two have no `type`, like quizzes
// made before question types existed (they are multiple choice).
export const demoQuiz: {
  title: string;
  openedMinutesAgo?: number;
  /** Title of the demo note the quiz was made from. */
  sourceNote?: string;
  questions: Omit<Question, "id">[];
} = {
  title: "Photosynthesis Check",
  sourceNote: "Photosynthesis",
  openedMinutesAgo: 2 * 24 * 60,
  questions: [
    {
      question: "Where in the cell does photosynthesis take place?",
      answer: "Chloroplasts",
      false_answers: ["Mitochondria", "Nucleus", "Ribosomes"],
    },
    {
      question: "Which gas is released as a by-product of photosynthesis?",
      answer: "Oxygen",
      false_answers: ["Carbon dioxide", "Nitrogen", "Hydrogen"],
    },
    {
      type: "true_false",
      question: "The Calvin cycle takes place in the thylakoid membranes.",
      answer: "False",
      false_answers: ["True"],
      explanation:
        "The Calvin cycle runs in the stroma. The thylakoid membranes are where the light-dependent reactions happen.",
    },
    {
      type: "multiple_select",
      question: "Which of these are made by the light-dependent reactions?",
      answer: "ATP, NADPH, Oxygen",
      answers: ["ATP", "NADPH", "Oxygen"],
      false_answers: ["Glucose", "Carbon dioxide"],
      explanation:
        "Light energy is stored in ATP and NADPH, and splitting water releases oxygen. Glucose is built later, in the Calvin cycle.",
    },
    {
      type: "fill_blank",
      question: "The enzyme _____ attaches CO₂ to RuBP in the Calvin cycle.",
      answer: "RuBisCO",
      false_answers: [],
      accepted_answers: ["Rubisco enzyme", "ribulose bisphosphate carboxylase"],
      explanation:
        "RuBisCO fixes carbon, and is thought to be the most abundant protein on Earth.",
    },
    {
      type: "multiple_choice",
      question:
        "Which molecules carry energy from the light reactions to the Calvin cycle?",
      answer: "ATP and NADPH",
      false_answers: ["Glucose and oxygen", "DNA and RNA", "CO₂ and water"],
      explanation:
        "The light reactions store energy in ATP and NADPH, which the Calvin cycle spends to turn CO₂ into sugar.",
    },
    {
      type: "short_answer",
      question:
        "Why does the rate of photosynthesis level off as light gets brighter?",
      answer:
        "Because another factor, such as CO₂ concentration or temperature, becomes the limiting factor, so more light can't speed it up any further.",
      false_answers: [],
      explanation:
        "The rate is set by whichever of light, CO₂ and temperature is in shortest supply.",
    },
  ],
};

/** What the demo student answered to one question of the demo quiz. */
type DemoAnswer = {
  answer?: string;
  answers?: string[];
  /** Short answers only: the grade and feedback the AI would have given. */
  grade?: AnswerGrade;
  feedback?: string;
};

// Four past attempts at the demo quiz (one answer per question, in order),
// so the attempt history and the study stats have a trend to show from the
// start.
export const demoQuizAttempts: {
  daysAgo: number;
  minutes: number;
  answers: DemoAnswer[];
}[] = [
  {
    daysAgo: 10,
    minutes: 6.3,
    answers: [
      { answer: "Chloroplasts" },
      { answer: "Oxygen" },
      { answer: "True" },
      { answers: ["Glucose"] },
      { answer: "ATP synthase" },
      { answer: "Glucose and oxygen" },
      {
        answer: "The leaves get too hot.",
        grade: "incorrect",
        feedback:
          "Heat isn't the point here; the rate levels off because another factor, like CO₂ or temperature, becomes limiting.",
      },
    ],
  },
  {
    daysAgo: 6,
    minutes: 5.4,
    answers: [
      { answer: "Chloroplasts" },
      { answer: "Oxygen" },
      { answer: "True" },
      { answers: ["ATP"] },
      { answer: "ATP synthase" },
      { answer: "Glucose and oxygen" },
      {
        answer: "Because the plant runs out of light.",
        grade: "incorrect",
        feedback:
          "Light is plentiful at this point; the rate levels off because something else, like CO₂ or temperature, is now limiting.",
      },
    ],
  },
  {
    daysAgo: 3,
    minutes: 4.1,
    answers: [
      { answer: "Chloroplasts" },
      { answer: "Oxygen" },
      { answer: "True" },
      { answers: ["ATP", "NADPH"] },
      { answer: "rubisco" },
      { answer: "ATP and NADPH" },
      {
        answer: "The chloroplasts can't use any more light.",
        grade: "partial",
        feedback:
          "Right idea that light stops being the constraint, but name what limits the rate instead: CO₂ concentration or temperature.",
      },
    ],
  },
  {
    daysAgo: 1,
    minutes: 3.2,
    answers: [
      { answer: "Chloroplasts" },
      { answer: "Oxygen" },
      { answer: "False" },
      { answers: ["ATP", "NADPH", "Oxygen"] },
      { answer: "RuBisCO" },
      { answer: "ATP and NADPH" },
      {
        answer: "Another factor like CO₂ becomes the limiting factor.",
        grade: "partial",
        feedback:
          "Correct that CO₂ becomes limiting; mention that temperature can limit the rate too.",
      },
    ],
  },
];

// Flashcards studied on past days, for the study stats: a current streak and
// a few weeks of activity in the calendar.
export const demoStudyActivity: { daysAgo: number; cards: number }[] = [
  { daysAgo: 0, cards: 8 },
  { daysAgo: 1, cards: 16 },
  { daysAgo: 2, cards: 8 },
  { daysAgo: 3, cards: 24 },
  { daysAgo: 4, cards: 12 },
  { daysAgo: 5, cards: 8 },
  { daysAgo: 6, cards: 8 },
  { daysAgo: 7, cards: 16 },
  { daysAgo: 8, cards: 30 },
  { daysAgo: 10, cards: 8 },
  { daysAgo: 13, cards: 20 },
  { daysAgo: 14, cards: 8 },
  { daysAgo: 15, cards: 4 },
  { daysAgo: 17, cards: 16 },
  { daysAgo: 20, cards: 8 },
  { daysAgo: 21, cards: 28 },
  { daysAgo: 22, cards: 12 },
  { daysAgo: 24, cards: 8 },
  { daysAgo: 27, cards: 16 },
];
