/** Ratio of the picture's width and height, each 0..1. */
export type Point = [x: number, y: number]

export interface Source {
  doc: 'M1' | 'M2' | 'E' | 'P' | 'S'
  where: string
  question?: string
}

export interface Clip {
  start: number
  end: number
}

export interface Item {
  id: string
  source: Source
  clip?: Clip
  /** Match, colour and label only: the key entry this item scores (a name, target id or slot id). */
  ref?: string
}

export interface Img {
  src: string
  alt: string
}

interface GroupBase {
  id: string
  subject: 'english' | 'science'
  /** Scores are counted per section: 'Listening', 'Reading & Writing', 'Living things', 'Sound', 'Materials', 'English', 'Science'. */
  section: string
  /** As printed on the test paper. */
  title: string
  /** One action, for the child. */
  instruction: string
  source: Source
  image?: Img
  audio?: { src: string }
  items: Item[]
}

export interface Spot {
  id: string
  label: string
  at: Point
  /** Match only: where the name tag sits; the line runs from here to `at`. */
  tag?: Point
}

export interface MatchGroup extends GroupBase {
  type: 'match'
  image: Img
  names: string[]
  people: Spot[]
  /** No person: the example line is printed in the picture. */
  example: { name: string; person?: Spot }
  /** name -> person id */
  key: Record<string, string>
}

export interface ColourGroup extends GroupBase {
  type: 'colour'
  image: Img
  colours: string[]
  targets: Spot[]
  /** No target: the example is printed in the picture. */
  example: { target?: Spot; colour: string }
  /** target id -> colour */
  key: Record<string, string>
}

/** Item pictures are paths only: the UI says "Picture for question n", so alt text never gives the answer away. */
export interface ChoiceItem extends Item {
  prompt?: string
  image?: string
  /** Overrides the group's options. */
  options?: string[]
  /** Word Garden "Listen and find": read aloud by the device voice behind a Listen button; never shown before the card is done. */
  say?: string
  key: string
}

/** One option per item: word choice, ✓/✗, YES/NO, question–answer match, L/N, A/P, Loud/Quiet, properties. */
export interface ChoiceGroup extends GroupBase {
  type: 'choice'
  options?: string[]
  /** One option for one item only (question–answer match). */
  unique?: boolean
  /** The printed example as text: 'What’s your name? → D. My name’s Lucy.' */
  example?: string
  /** Pick many: the key and the answer are the picked options in option order, joined by ' + '. */
  multi?: true
  /** A reading text shared by the group, one sentence per entry (E9). */
  passage?: string[]
  /** Picture options (Word Garden): option -> picture path. The button reads "Picture n", never the option. */
  pictures?: Record<string, string>
  items: ChoiceItem[]
}

export interface WriteItem extends Item {
  prompt?: string
  image?: string
  /** 'b__ts': the child types only the missing letters. */
  mask?: string
  key: string
}

export interface WriteGroup extends GroupBase {
  type: 'write'
  bank?: string[]
  example?: string
  items: WriteItem[]
}

export interface SpellItem extends Item {
  image?: string
  tiles: { id: string; text: string }[]
  key: string
}

export interface SpellGroup extends GroupBase {
  type: 'spell'
  /** letters: non-letters in the key ('-' in T-shirt) are fixed boxes. words: tiles joined by spaces, none before . ? ! , */
  join: 'letters' | 'words'
  example?: string
  items: SpellItem[]
}

export interface LabelGroup extends GroupBase {
  type: 'label'
  image: Img
  labels: { id: string; word: string }[]
  slots: Spot[]
  /** slot id -> label id */
  key: Record<string, string>
}

export type Group = MatchGroup | ColourGroup | SpellGroup | LabelGroup | ChoiceGroup | WriteGroup
export type GroupType = Group['type']

export interface Content {
  testId: string
  title: string
  contentVersion: string
  timeLimitMin?: number
  /** Speaker test clip for tests with listening. */
  soundCheck?: string
  /** Parts of the paper the app does not score, e.g. ['Speaking']. */
  notAssessed?: string[]
  groups: Group[]
  /** A Garden Quest stage (p4-quest-play D2): built from the snapshot, never from the JSON files. */
  quest?: QuestTag
}

/** Answers are stored per group. Match/colour/label: key entry -> value. Choice: item id -> option. Write: item id -> typed text. */
export type MapAnswer = Record<string, string>
/** item id -> tile ids in slot order */
export type SpellAnswer = Record<string, string[]>
export type GroupAnswer = MapAnswer | SpellAnswer

/** Practice Garden. A closed card is one scored group with one item: group.id = 'g:' + card id, item.id = card id. */
export interface ClosedCard {
  id: string
  source: Source
  kind: 'closed'
  /** Ids of the bank entries the card is built from. */
  bank: string[]
  group: ChoiceGroup | SpellGroup | WriteGroup
  /** Shown after the first wrong try. */
  hint: string
  /** Shown when the card is done. */
  explain: string
}

/** A speaking card: never scored, the child or a parent rates it. */
export interface OralCard {
  id: string
  source: Source
  kind: 'oral'
  /** Ids of the bank entries the card is built from. */
  bank: string[]
  prompt: string
  image?: string | string[]
  captions?: string[]
  /** Big text shown instead of (or with) a picture: a number, a letter, a word. */
  big?: string
  /** CSS colour of the colour card. */
  swatch?: string
  /** The model answer, or what to listen for (joined by ' · '). */
  example: string
  ipa?: string
  tip?: string
  starters?: string[]
  /** What the adult listens for. */
  criterion: string
}

export type PracticeCard = ClosedCard | OralCard

export interface Lesson {
  id: string
  area: 'speaking' | 'english' | 'science'
  topic: string
  title: string
  instruction: string
  cards: PracticeCard[]
}

/** One round of a lesson, as content: groups are the closed cards in order, cards are all cards. */
export interface PracticeRound extends Content {
  lessonId: string
  round: number
  cards: PracticeCard[]
  /** A Word Garden round (word-garden-science D3): its record has mode 'words', outside Practice progress. */
  words?: true
}

/** Garden Quest blueprint slot (p4-quest-generator D1). One of: bundle (whole groups by odd/even quest), pick (a task by odd/even, then take items), from (take items from tasks, lessons or cards), fixed (a whole test). */
export interface QuestSlot {
  id: string
  title?: string
  bundle?: { odd: string[]; even: string[] }
  pick?: { odd: string; even: string }
  from?: string[]
  take?: number
  /** Question–answer match: the options are the keys of the picked items only, without the printed letter. */
  pairs?: true
  fixed?: string
}

/** A Try It Out task: done with a parent, rated, never scored. */
export interface LabTask {
  id: string
  title: string
  prompt: string
  example: string
  image?: string[]
  /** Booklet unit and page. */
  source: string
  /** Phase 3 lessons it practises. */
  lessons: string[]
}

/** A Speaking card: one Phase 3 card from each part's pool, joined. Entries are lesson ids or card ids. */
export interface QuestCard {
  id: string
  title: string
  parts: string[][]
}

export interface QuestStage {
  stage: number
  label: string
  slots?: QuestSlot[]
  tasks?: LabTask[]
  cards?: QuestCard[]
}

export interface QuestBlueprint {
  blueprintId: string
  stages: QuestStage[]
}

/** What a generated quest stores: ids and order only, never text, pictures, audio or keys (D6). */
export interface QuestSnapshot {
  blueprintId: string
  questNo: number
  seed: number
  contentVersion: string
  stages: {
    stage: number
    /** `options`: question–answer match only, the item ids whose answers are the options, in option order. */
    groups?: { id: string; slot: string; from: string[]; items: string[]; options?: string[] }[]
    cards?: string[]
  }[]
}

/** What a stage of a quest carries into its draft and record: the quest and this stage's part of the snapshot. */
export interface QuestTag {
  questId: string
  questNo: number
  stage: number
  blueprintId: string
  seed: number
  snapshot: QuestSnapshot['stages'][number]
}

/** Stages 6–7: rated cards with the blueprint title of each card as its heading. */
export interface QuestRound extends Content {
  cards: OralCard[]
  headings: string[]
  quest: QuestTag
}

/** A Mock Test 3–7 Speaking part (mt37-compiler D2, decision 11): rated cards with their slot headings, never scored. */
export interface OralExam extends Content {
  cards: OralCard[]
  headings: string[]
  pack: string
}

/** What the quest generator picks from: the fixed tests and the Phase 3 lessons. */
export interface QuestBanks {
  tests: Content[]
  lessons: Lesson[]
  practiceVersion: string
}
