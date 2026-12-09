import { IPipelineBehavior, MediatorRequest } from './interfaces';
import { MediatorExecuteOptions } from './interfaces/execute-options.interface';
import { isBehaviorSkipped } from './skip-behaviors.decorator';

export class PipelineBehaviorInvoker {
  readonly behaviors: IPipelineBehavior[];

  constructor(pipes: IPipelineBehavior[]) {
    this.behaviors = [...pipes];
  }

  addPipe(pipe: IPipelineBehavior): void {
    this.behaviors.push(pipe);
  }

  invoke<X>(
    request: MediatorRequest<X>,
    commandOrQueryHandler: () => Promise<X>,
    options?: MediatorExecuteOptions,
  ): Promise<X> {
    const active = this.behaviors.filter(
      (behavior) =>
        !isBehaviorSkipped(request, behavior) &&
        (behavior.appliesTo ? behavior.appliesTo(request) : true),
    );

    const run = (index: number): Promise<X> => {
      const behavior = active[index];
      if (!behavior) return commandOrQueryHandler();
      return behavior.handle<X>(request, () => run(index + 1), options);
    };

    return run(0);
  }
}
