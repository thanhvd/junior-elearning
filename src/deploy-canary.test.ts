import { test, expect } from 'vitest'
// Temporary: proves a failing test blocks auto-deploy (auto-deploy-main task 4.3). Reverted next commit.
test('deploy canary must fail', () => expect(1).toBe(2))
