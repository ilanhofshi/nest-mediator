import { Command, Query } from '@nestjs/cqrs';

/** A request the mediator can execute: a `Command` or a `Query`. */
export type MediatorRequest<TResult = unknown> =
  | Command<TResult>
  | Query<TResult>;
