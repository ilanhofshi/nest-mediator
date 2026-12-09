import { Injectable } from '@nestjs/common';
import {
  CommandBus,
  QueryBus,
  Command,
  Query,
  EventBus,
  IEvent,
} from '@nestjs/cqrs';
import { PipelineBehaviorInvoker } from './pipeline.behavior.handler';
import { MediatorExecuteOptions } from './interfaces';

@Injectable()
export class Mediator {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly eventBus: EventBus,
    private readonly pipelineBehaviorInvoker: PipelineBehaviorInvoker,
  ) {}

  /**
   * Execute a command or query through the pipeline behaviors.
   * @param commandOrQuery - must extend `Command` or `Query` from `@nestjs/cqrs`
   * @param options - passed to every pipeline behavior
   * @returns Promise resolving to the handler's result
   */
  execute<X>(
    commandOrQuery: Command<X> | Query<X>,
    options?: MediatorExecuteOptions,
  ): Promise<X> {
    if (commandOrQuery instanceof Command) {
      return this.pipelineBehaviorInvoker.invoke(
        commandOrQuery,
        () => this.commandBus.execute(commandOrQuery),
        options,
      );
    }
    if (commandOrQuery instanceof Query) {
      return this.pipelineBehaviorInvoker.invoke(
        commandOrQuery,
        () => this.queryBus.execute(commandOrQuery),
        options,
      );
    }
    const name =
      (commandOrQuery as object | null)?.constructor?.name ?? 'value';
    return Promise.reject(
      new TypeError(
        `Mediator.execute: ${name} must extend Command or Query from @nestjs/cqrs`,
      ),
    );
  }

  /** Publish an event to its handlers. Events do not pass through pipeline behaviors. */
  publish<E extends IEvent>(event: E): void {
    this.eventBus.publish(event);
  }

  /** Publish several events in order. */
  publishAll<E extends IEvent>(events: E[]): void {
    this.eventBus.publishAll(events);
  }
}
