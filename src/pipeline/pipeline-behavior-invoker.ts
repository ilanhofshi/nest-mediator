import { Inject, Injectable, Optional } from '@nestjs/common';
import { PIPELINE_BEHAVIORS } from '../constants';
import {
  IMediatorExecuteOptions,
  IPipelineBehavior,
  IPipelineBehaviorHandler,
  MediatorRequest,
} from '../interfaces';
import { PipelineBehaviorSelector } from './pipeline-behavior-selector';

/** Runs a request through the selected pipeline behaviors, then its handler. */
@Injectable()
export class PipelineBehaviorInvoker {
  private readonly pipes: IPipelineBehavior[];

  constructor(
    @Inject(PIPELINE_BEHAVIORS) pipes: readonly IPipelineBehavior[],
    @Optional()
    private readonly selector: PipelineBehaviorSelector = new PipelineBehaviorSelector(),
  ) {
    this.pipes = [...pipes];
  }

  /** Registered behaviors, outermost first. */
  get behaviors(): readonly IPipelineBehavior[] {
    return this.pipes;
  }

  addPipe(pipe: IPipelineBehavior): void {
    this.pipes.push(pipe);
  }

  invoke<TResult>(
    request: MediatorRequest<TResult>,
    handler: () => Promise<TResult>,
    options?: IMediatorExecuteOptions,
  ): Promise<TResult> {
    const pipeline = this.selector.select(this.pipes, request);

    const next = (index: number): Promise<TResult> =>
      index < pipeline.length
        ? pipeline[index].handle(request, () => next(index + 1), options)
        : handler();

    return next(0);
  }

  /**
   * @deprecated Kept for compatibility with 0.0.x. Use `behaviors`.
   * Returns the behaviors as the old linked list.
   */
  get handlers(): IPipelineBehaviorHandler[] {
    const handlers = this.pipes.map(
      (pipe): IPipelineBehaviorHandler => ({ pipe, next: null }),
    );
    handlers.forEach((handler, i) => (handler.next = handlers[i + 1] ?? null));
    return handlers;
  }

  /**
   * @deprecated Kept for compatibility with 0.0.x. Use `invoke`.
   * Runs the chain starting at `pipeHandler`, without behavior selection.
   */
  invokeNext<TResult>(
    request: MediatorRequest<TResult>,
    pipeHandler: IPipelineBehaviorHandler | null | undefined,
    handler: () => Promise<TResult>,
    options?: IMediatorExecuteOptions,
  ): Promise<TResult> {
    if (!pipeHandler) return handler();
    return pipeHandler.pipe.handle(
      request,
      () => this.invokeNext(request, pipeHandler.next, handler, options),
      options,
    );
  }
}
