import { Injectable } from '@nestjs/common';
import { getSkippedBehaviors } from '../decorators';
import {
  IPipelineBehavior,
  MediatorRequest,
  isConditionalPipelineBehavior,
} from '../interfaces';

/** Decides whether a pipeline behavior runs for a request. */
@Injectable()
export class PipelineBehaviorSelector {
  shouldRun(behavior: IPipelineBehavior, request: MediatorRequest): boolean {
    return (
      !this.isSkipped(behavior, request) &&
      (!isConditionalPipelineBehavior(behavior) || behavior.appliesTo(request))
    );
  }

  private isSkipped(
    behavior: IPipelineBehavior,
    request: MediatorRequest,
  ): boolean {
    return getSkippedBehaviors(request).some(
      (type) => behavior instanceof type,
    );
  }
}
