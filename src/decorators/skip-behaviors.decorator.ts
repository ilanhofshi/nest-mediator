import { Type } from '@nestjs/common';
import { IPipelineBehavior, MediatorRequest } from '../interfaces';

const SKIPPED_BEHAVIORS = Symbol('nest-mediator:skipped-behaviors');

type BehaviorType = Type<IPipelineBehavior>;

function readSkippedBehaviors(target: object): readonly BehaviorType[] {
  return (
    (Reflect.getMetadata(SKIPPED_BEHAVIORS, target) as
      | BehaviorType[]
      | undefined) ?? []
  );
}

/**
 * Skips the given pipeline behaviors for one command or query class.
 * The list adds to any behaviors already skipped by a parent class or by
 * another `@SkipBehaviors` on the same class.
 *
 * ```ts
 * @SkipBehaviors(LoggingBehavior)
 * export class HealthCheckQuery extends Query<boolean> {}
 * ```
 */
export function SkipBehaviors(...behaviors: BehaviorType[]): ClassDecorator {
  return (target) => {
    const merged = new Set([...readSkippedBehaviors(target), ...behaviors]);
    Reflect.defineMetadata(SKIPPED_BEHAVIORS, [...merged], target);
  };
}

export function getSkippedBehaviors(
  request: MediatorRequest,
): readonly BehaviorType[] {
  const requestType = (request as object | null | undefined)?.constructor;
  return requestType ? readSkippedBehaviors(requestType) : [];
}
