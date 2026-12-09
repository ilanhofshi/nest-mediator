import { IPipelineBehavior } from './pipeline-behavior.interface';

/** One link of the pipeline: a behavior and the link after it. */
export interface IPipelineBehaviorHandler {
  pipe: IPipelineBehavior;
  next: IPipelineBehaviorHandler | null;
}
