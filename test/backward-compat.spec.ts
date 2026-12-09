/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/**
 * Usage patterns from nest-mediator 0.0.5 that must keep working.
 */
import { Test } from '@nestjs/testing';
import { Injectable, Module } from '@nestjs/common';
import {
  Command,
  CommandHandler,
  ICommandHandler,
  IQuery,
  IQueryHandler,
  Query,
  QueryHandler,
} from '@nestjs/cqrs';
import {
  IPipelineBehavior,
  IPipelineBehaviorHandler,
  Mediator,
  MediatorModule,
  PIPELINE_BEHAVIORS,
  PipelineBehaviorInvoker,
} from '../src';
import { PipelineBehaviorInvoker as DeepImportedInvoker } from '../src/pipeline.behavior.handler';

const log: string[] = [];

class Ping extends Command<string> {}

@CommandHandler(Ping)
class PingHandler implements ICommandHandler<Ping, string> {
  execute() {
    return Promise.resolve('pong');
  }
}

// 0.0.5 routed any non-Command to the QueryBus, so this worked.
class PlainQuery implements IQuery {
  constructor(public readonly id: number) {}
}

@QueryHandler(PlainQuery)
class PlainQueryHandler implements IQueryHandler<PlainQuery, number> {
  execute(query: PlainQuery) {
    return Promise.resolve(query.id * 2);
  }
}

// Behavior written against the 0.0.5 signature, with untyped options.
@Injectable()
class OldStyleBehavior implements IPipelineBehavior {
  async handle<X>(
    request: Command<X> | Query<X>,
    next: () => Promise<X>,
    options?: any,
  ): Promise<X> {
    log.push(`old:${request.constructor.name}:${options?.flag ?? '-'}`);
    return next();
  }
}

// The README pattern: forRoot in the app module and again in a feature module.
@Module({
  imports: [MediatorModule.forRoot({ pipelineBehaviors: [OldStyleBehavior] })],
  providers: [PingHandler, PlainQueryHandler],
})
class UserModule {}

describe('backward compatibility with 0.0.5', () => {
  let mediator: Mediator;

  beforeEach(async () => {
    log.length = 0;
    const moduleRef = await Test.createTestingModule({
      imports: [
        MediatorModule.forRoot({ pipelineBehaviors: [OldStyleBehavior] }),
        UserModule,
      ],
    }).compile();
    await moduleRef.init();
    mediator = moduleRef.get(Mediator);
  });

  it('still allows forRoot in more than one module', async () => {
    await expect(mediator.execute(new Ping())).resolves.toBe('pong');
  });

  it('still sends a plain IQuery class to its @QueryHandler', async () => {
    await expect(
      mediator.execute(new PlainQuery(21) as unknown as Query<number>),
    ).resolves.toBe(42);
  });

  it('passes untyped options to old-style behaviors', async () => {
    await mediator.execute(new Ping(), { flag: 'on' });
    expect(log).toEqual(['old:Ping:on']);
  });

  it('keeps PIPELINE_BEHAVIORS exported', () => {
    expect(typeof PIPELINE_BEHAVIORS).toBe('symbol');
  });

  it('keeps the deep import path of PipelineBehaviorInvoker', () => {
    expect(DeepImportedInvoker).toBe(PipelineBehaviorInvoker);
  });

  it('keeps new PipelineBehaviorInvoker(pipes), addPipe, handlers and invokeNext', async () => {
    const order: string[] = [];
    const make = (name: string): IPipelineBehavior => ({
      handle: async (_req, next) => {
        order.push(name);
        return next();
      },
    });

    const invoker = new PipelineBehaviorInvoker([make('a')]);
    invoker.addPipe(make('b'));

    const handlers: IPipelineBehaviorHandler[] = invoker.handlers;
    expect(handlers).toHaveLength(2);
    expect(handlers[0].next).toBe(handlers[1]);
    expect(handlers[1].next).toBeNull();

    await expect(
      invoker.invoke(new Ping(), () => Promise.resolve('done')),
    ).resolves.toBe('done');
    await invoker.invokeNext(new Ping(), handlers[0], () =>
      Promise.resolve('done'),
    );
    expect(order).toEqual(['a', 'b', 'a', 'b']);
  });
});
