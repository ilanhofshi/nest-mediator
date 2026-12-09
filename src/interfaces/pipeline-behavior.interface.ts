import { IMediatorExecuteOptions } from './mediator-execute-options.interface';
import { MediatorRequest } from './mediator-request.type';

/** Wraps the execution of every command and query. */
export interface IPipelineBehavior<
  TOptions extends object = IMediatorExecuteOptions,
> {
  handle<TResult>(
    request: MediatorRequest<TResult>,
    next: () => Promise<TResult>,
    options?: TOptions,
  ): Promise<TResult>;
}

/** A behavior that runs only for the requests it accepts. */
export interface IConditionalPipelineBehavior<
  TOptions extends object = IMediatorExecuteOptions,
> extends IPipelineBehavior<TOptions> {
  appliesTo(request: MediatorRequest): boolean;
}

export function isConditionalPipelineBehavior(
  behavior: IPipelineBehavior,
): behavior is IConditionalPipelineBehavior {
  return (
    typeof (behavior as Partial<IConditionalPipelineBehavior>).appliesTo ===
    'function'
  );
}
