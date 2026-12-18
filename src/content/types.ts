/** Ratio of the picture's width and height, each 0..1. */
export type Point = [x: number, y: number]

export interface Source {
  doc: 'M1' | 'M2' | 'P' | 'S'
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
}

/** Answers are stored per group. Match/colour/label: key entry -> value. Choice: item id -> option. Write: item id -> typed text. */
export type MapAnswer = Record<string, string>
/** item id -> tile ids in slot order */
export type SpellAnswer = Record<string, string[]>
export type GroupAnswer = MapAnswer | SpellAnswer
