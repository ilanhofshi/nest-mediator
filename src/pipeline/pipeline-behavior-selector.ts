import { Injectable } from '@nestjs/common';
import { getSkippedBehaviors } from '../decorators';
import {
  IPipelineBehavior,
  MediatorRequest,
  isConditionalPipelineBehavior,
} from '../interfaces';

/** Decides which pipeline behaviors run for a request. */
@Injectable()
export class PipelineBehaviorSelector {
  select(
    behaviors: readonly IPipelineBehavior[],
    request: MediatorRequest,
  ): IPipelineBehavior[] {
    const skipped = getSkippedBehaviors(request);
    return behaviors.filter(
      (behavior) =>
        !skipped.some((type) => behavior instanceof type) &&
        (!isConditionalPipelineBehavior(behavior) ||
          behavior.appliesTo(request)),
    );
  }
}
