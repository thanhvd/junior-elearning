import dg from './discovery-garden.json'
import m1 from './mock-test-1.json'
import m2 from './mock-test-2.json'
import sci from './science-mini-test.json'
import type { Content } from './types.ts'

// Shape is checked by content.test.ts, which runs before every build.
export const discoveryGarden = dg as Content
export const mockTest1 = m1 as Content
export const mockTest2 = m2 as Content
export const scienceMiniTest = sci as Content
export const tests: Content[] = [discoveryGarden, mockTest1, mockTest2, scienceMiniTest]
