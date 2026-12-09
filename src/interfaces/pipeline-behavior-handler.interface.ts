import { IPipelineBehavior } from './pipeline-behavior.interface';

/**
 * @deprecated Kept for compatibility with 0.0.x. The invoker no longer uses
 * a linked list internally; read `PipelineBehaviorInvoker.behaviors` instead.
 */
export interface IPipelineBehaviorHandler {
  pipe: IPipelineBehavior;
  next: IPipelineBehaviorHandler | null;
}
