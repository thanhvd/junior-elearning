/** The version in package.json, set by Vite's `define` (p5-backup-restore D1). */
declare const __APP_VERSION__: string

/** mt37-release 1.4 (vite.config.ts `mockPacks`): packs.json, and the parts of its packs; a deploy build only has released packs. */
declare module 'virtual:mock-packs' {
  const packs: unknown[]
  export default packs
}
declare module 'virtual:mock-pack-parts' {
  export const packTests: unknown[]
  export const oralExams: unknown[]
}
