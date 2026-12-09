/**
 * Options passed from `Mediator.execute` to every pipeline behavior.
 *
 * Any key is allowed. To type your own keys, use declaration merging:
 *
 * ```ts
 * declare module 'nest-mediator' {
 *   interface MediatorExecuteOptions {
 *     skipValidation?: boolean;
 *   }
 * }
 * ```
 */
export interface MediatorExecuteOptions {
  [key: string]: unknown;
}
