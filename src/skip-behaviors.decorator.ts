import { Type } from '@nestjs/common';
import { IPipelineBehavior, MediatorRequest } from './interfaces';

const SKIPPED_BEHAVIORS = Symbol('nest-mediator:skip-behaviors');

/**
 * Put on a command or query class to skip the given pipeline behaviors
 * for that request only.
 *
 * ```ts
 * @SkipBehaviors(TransactionBehavior)
 * export class GetFileQuery extends Query<FileDto> {}
 * ```
 */
export function SkipBehaviors(
  ...behaviors: Type<IPipelineBehavior>[]
): ClassDecorator {
  return (target) => {
    Reflect.defineMetadata(SKIPPED_BEHAVIORS, behaviors, target);
  };
}

export function isBehaviorSkipped(
  request: MediatorRequest,
  behavior: IPipelineBehavior,
): boolean {
  const skipped = Reflect.getMetadata(
    SKIPPED_BEHAVIORS,
    request.constructor,
  ) as Type<IPipelineBehavior>[] | undefined;
  return !!skipped?.some((type) => behavior instanceof type);
}
