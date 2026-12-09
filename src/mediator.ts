import { Injectable } from '@nestjs/common';
import {
  Command,
  CommandBus,
  EventBus,
  IEvent,
  Query,
  QueryBus,
  QueryHandlerNotFoundException,
} from '@nestjs/cqrs';
import { UnsupportedRequestError } from './errors';
import { IMediatorExecuteOptions, MediatorRequest } from './interfaces';
import { PipelineBehaviorInvoker } from './pipeline';

@Injectable()
export class Mediator {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly eventBus: EventBus,
    private readonly invoker: PipelineBehaviorInvoker,
  ) {}

  /**
   * Runs a command or query through the pipeline behaviors and its handler.
   * @throws UnsupportedRequestError when the request is neither a `Command` nor a `Query` and no query handler accepts it.
   */
  async execute<TResult>(
    request: MediatorRequest<TResult>,
    options?: IMediatorExecuteOptions,
  ): Promise<TResult> {
    const handler = this.resolveHandler(request);
    return this.invoker.invoke(request, handler, options);
  }

  /** Publishes an event to its handlers. Events skip pipeline behaviors. */
  publish<TEvent extends IEvent>(event: TEvent): void {
    this.eventBus.publish(event);
  }

  /** Publishes events in order. Events skip pipeline behaviors. */
  publishAll<TEvent extends IEvent>(events: TEvent[]): void {
    this.eventBus.publishAll(events);
  }

  private resolveHandler<TResult>(
    request: MediatorRequest<TResult>,
  ): () => Promise<TResult> {
    if (request instanceof Command) {
      return () => this.commandBus.execute(request);
    }
    if (request instanceof Query) {
      return () => this.queryBus.execute(request);
    }
    // 0.0.x sent every non-Command to the QueryBus, so a plain class with a
    // @QueryHandler still works. Only a request nobody handles gets the clearer error.
    return () => this.executeLegacyRequest(request);
  }

  private async executeLegacyRequest<TResult>(
    request: MediatorRequest<TResult>,
  ): Promise<TResult> {
    try {
      return await this.queryBus.execute(request);
    } catch (error) {
      if (error instanceof QueryHandlerNotFoundException) {
        throw new UnsupportedRequestError(request, { cause: error });
      }
      throw error;
    }
  }
}
