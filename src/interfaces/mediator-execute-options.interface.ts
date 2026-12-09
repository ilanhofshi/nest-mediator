/**
 * Options passed from `Mediator.execute` to every pipeline behavior.
 *
 * It is intentionally empty, so any options object is accepted, as in 0.0.x.
 * Add typed keys with declaration merging:
 *
 * ```ts
 * declare module 'nest-mediator' {
 *   interface IMediatorExecuteOptions {
 *     skipValidation?: boolean;
 *   }
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface IMediatorExecuteOptions {}
