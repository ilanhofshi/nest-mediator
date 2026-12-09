import { Command, Query } from '@nestjs/cqrs';
import { MediatorExecuteOptions } from './execute-options.interface';

export type MediatorRequest<X = unknown> = Command<X> | Query<X>;

export interface IPipelineBehavior<
  TOptions extends object = MediatorExecuteOptions,
> {
  handle<X>(
    request: MediatorRequest<X>,
    next: () => Promise<X>,
    options?: TOptions,
  ): Promise<X>;

  /**
   * Optional filter. Return `false` to skip this behavior for a request,
   * for example to run a behavior only for commands.
   * When omitted, the behavior runs for every request.
   */
  appliesTo?(request: MediatorRequest): boolean;
}
