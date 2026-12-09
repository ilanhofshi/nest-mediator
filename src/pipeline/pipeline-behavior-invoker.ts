import { Inject, Injectable, Optional } from '@nestjs/common';
import { PIPELINE_BEHAVIORS } from '../constants';
import {
  IMediatorExecuteOptions,
  IPipelineBehavior,
  IPipelineBehaviorHandler,
  MediatorRequest,
} from '../interfaces';
import { PipelineBehaviorSelector } from './pipeline-behavior-selector';

/** Runs a request through the pipeline behaviors, then its handler. */
@Injectable()
export class PipelineBehaviorInvoker {
  /** The pipeline as a linked list, outermost behavior first. */
  handlers: IPipelineBehaviorHandler[] = [];

  constructor(
    @Inject(PIPELINE_BEHAVIORS) pipes: readonly IPipelineBehavior[],
    @Optional()
    private readonly selector: PipelineBehaviorSelector = new PipelineBehaviorSelector(),
  ) {
    pipes.forEach((pipe) => this.addPipe(pipe));
  }

  /** Registered behaviors, outermost first. */
  get behaviors(): readonly IPipelineBehavior[] {
    return this.handlers.map((handler) => handler.pipe);
  }

  addPipe(pipe: IPipelineBehavior): void {
    const handler: IPipelineBehaviorHandler = { pipe, next: null };
    const last = this.handlers.at(-1);
    if (last) last.next = handler;
    this.handlers.push(handler);
  }

  invoke<TResult>(
    request: MediatorRequest<TResult>,
    commandOrQueryHandler: () => Promise<TResult>,
    options?: IMediatorExecuteOptions,
  ): Promise<TResult> {
    return this.invokeNext(
      request,
      this.handlers[0],
      commandOrQueryHandler,
      options,
    );
  }

  /** Runs the chain from `pipeHandler` on, skipping behaviors that do not apply. */
  invokeNext<TResult>(
    request: MediatorRequest<TResult>,
    pipeHandler: IPipelineBehaviorHandler | null | undefined,
    commandOrQueryHandler: () => Promise<TResult>,
    options?: IMediatorExecuteOptions,
  ): Promise<TResult> {
    if (!pipeHandler) return commandOrQueryHandler();

    const next = () =>
      this.invokeNext(
        request,
        pipeHandler.next,
        commandOrQueryHandler,
        options,
      );

    return this.selector.shouldRun(pipeHandler.pipe, request)
      ? pipeHandler.pipe.handle(request, next, options)
      : next();
  }
}
