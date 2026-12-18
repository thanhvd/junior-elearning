/** Ratio of the picture's width and height, each 0..1. */
export type Point = [x: number, y: number]

export interface Source {
  doc: 'M2' | 'P' | 'S'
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
  /** The key entry this item scores: a name, target id or slot id. Spell items score the whole key. */
  ref?: string
}

interface GroupBase {
  id: string
  subject: 'english' | 'science'
  title: string
  instruction: string
  source: Source
  image: { src: string; alt: string }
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
  names: string[]
  people: Spot[]
  example: { name: string; person: Spot }
  /** name -> person id */
  key: Record<string, string>
}

export interface ColourGroup extends GroupBase {
  type: 'colour'
  colours: string[]
  targets: Spot[]
  example: { target: Spot; colour: string }
  /** target id -> colour */
  key: Record<string, string>
}

export interface SpellGroup extends GroupBase {
  type: 'spell'
  tiles: { id: string; letter: string }[]
  key: string
}

export interface LabelGroup extends GroupBase {
  type: 'label'
  labels: { id: string; word: string }[]
  slots: Spot[]
  /** slot id -> label id */
  key: Record<string, string>
}

export type Group = MatchGroup | ColourGroup | SpellGroup | LabelGroup
export type GroupType = Group['type']

export interface Content {
  testId: string
  contentVersion: string
  groups: Group[]
}

/** Answers are stored per group, in the shape of that group's key. */
export type MapAnswer = Record<string, string>
export type SpellAnswer = string[] // tile ids in slot order
export type GroupAnswer = MapAnswer | SpellAnswer
