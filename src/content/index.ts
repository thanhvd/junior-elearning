import data from './discovery-garden.json'
import type { Content } from './types.ts'

// Shape is checked by content.test.ts, which runs before every build.
export const discoveryGarden = data as Content
