import { Type } from '@nestjs/common';
import { IPipelineBehavior, MediatorRequest } from '../interfaces';

const SKIPPED_BEHAVIORS = Symbol('nest-mediator:skipped-behaviors');

/**
 * Skips the given pipeline behaviors for one command or query class.
 *
 * ```ts
 * @SkipBehaviors(LoggingBehavior)
 * export class HealthCheckQuery extends Query<boolean> {}
 * ```
 */
export function SkipBehaviors(
  ...behaviors: Type<IPipelineBehavior>[]
): ClassDecorator {
  return (target) => {
    Reflect.defineMetadata(SKIPPED_BEHAVIORS, behaviors, target);
  };
}

export function getSkippedBehaviors(
  request: MediatorRequest,
): readonly Type<IPipelineBehavior>[] {
  return (
    (Reflect.getMetadata(SKIPPED_BEHAVIORS, request.constructor) as
      | Type<IPipelineBehavior>[]
      | undefined) ?? []
  );
}
