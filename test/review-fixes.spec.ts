/**
 * Regression tests for problems found in review of the 0.1.0 changes.
 */
import { Test } from '@nestjs/testing';
import { Injectable } from '@nestjs/common';
import {
  IQuery,
  IQueryHandler,
  Query,
  QueryBus,
  QueryHandler,
  QueryHandlerNotFoundException,
} from '@nestjs/cqrs';
import {
  IPipelineBehavior,
  Mediator,
  MediatorModule,
  MediatorRequest,
  PipelineBehaviorInvoker,
  SkipBehaviors,
  UnsupportedRequestError,
} from '../src';
import { PIPELINE_BEHAVIORS as TokenFromModuleFile } from '../src/mediator.module';
import { PIPELINE_BEHAVIORS } from '../src/constants';

const log: string[] = [];

@Injectable()
class LoggingBehavior implements IPipelineBehavior {
  async handle<X>(request: MediatorRequest<X>, next: () => Promise<X>) {
    log.push(`log:${request?.constructor?.name}`);
    return next();
  }
}

@Injectable()
class TxBehavior implements IPipelineBehavior {
  async handle<X>(request: MediatorRequest<X>, next: () => Promise<X>) {
    log.push(`tx:${request?.constructor?.name}`);
    return next();
  }
}

class Unregistered implements IQuery {}

class OuterQuery implements IQuery {}

@QueryHandler(OuterQuery)
class OuterHandler implements IQueryHandler<OuterQuery, string> {
  constructor(private readonly queryBus: QueryBus) {}
  execute(): Promise<string> {
    return this.queryBus.execute(new Unregistered());
  }
}

@SkipBehaviors(LoggingBehavior)
class BaseQuery extends Query<string> {}

@SkipBehaviors(TxBehavior)
class ChildQuery extends BaseQuery {}

@SkipBehaviors(LoggingBehavior)
@SkipBehaviors(TxBehavior)
class StackedQuery extends Query<string> {}

@QueryHandler(BaseQuery)
class BaseHandler implements IQueryHandler<BaseQuery, string> {
  execute() {
    return Promise.resolve('base');
  }
}
@QueryHandler(ChildQuery)
class ChildHandler implements IQueryHandler<ChildQuery, string> {
  execute() {
    return Promise.resolve('child');
  }
}
@QueryHandler(StackedQuery)
class StackedHandler implements IQueryHandler<StackedQuery, string> {
  execute() {
    return Promise.resolve('stacked');
  }
}

describe('review fixes', () => {
  let mediator: Mediator;
  let invoker: PipelineBehaviorInvoker;

  beforeEach(async () => {
    log.length = 0;
    const moduleRef = await Test.createTestingModule({
      imports: [
        MediatorModule.forRoot({
          pipelineBehaviors: [LoggingBehavior, TxBehavior],
        }),
      ],
      providers: [OuterHandler, BaseHandler, ChildHandler, StackedHandler],
    }).compile();
    await moduleRef.init();
    mediator = moduleRef.get(Mediator);
    invoker = moduleRef.get(PipelineBehaviorInvoker);
  });

  const asQuery = (value: unknown) => value as Query<string>;

  it('does not blame the outer request for a missing handler inside its handler', async () => {
    const error = await mediator
      .execute(asQuery(new OuterQuery()))
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(QueryHandlerNotFoundException);
    expect(error).not.toBeInstanceOf(UnsupportedRequestError);
    expect((error as Error).message).toContain('Unregistered');
  });

  it('keeps the missing-handler error catchable as QueryHandlerNotFoundException', async () => {
    const error = await mediator
      .execute(asQuery(new Unregistered()))
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(QueryHandlerNotFoundException);
    expect(error).toBeInstanceOf(UnsupportedRequestError);
    expect((error as Error).message).toMatch(
      /Unregistered must extend Command or Query/,
    );
  });

  it.each([null, undefined])(
    'rejects %s with UnsupportedRequestError',
    async (value) => {
      await expect(mediator.execute(asQuery(value))).rejects.toThrow(
        UnsupportedRequestError,
      );
    },
  );

  it('keeps handlers as the live, mutable pipeline as in 0.0.x', async () => {
    expect(invoker.handlers).toBe(invoker.handlers);
    invoker.handlers.length = 0;
    await mediator.execute(new BaseQuery());
    expect(log).toEqual([]);

    const extra = new TxBehavior();
    invoker.handlers = [{ pipe: extra, next: null }];
    await mediator.execute(new BaseQuery());
    expect(log).toEqual(['tx:BaseQuery']);
    expect(invoker.behaviors).toEqual([extra]);
  });

  it('routes invoke through invokeNext so subclasses can override it', async () => {
    const calls: string[] = [];
    class TracingInvoker extends PipelineBehaviorInvoker {
      override invokeNext<X>(
        ...args: Parameters<PipelineBehaviorInvoker['invokeNext']>
      ): Promise<X> {
        calls.push('invokeNext');
        return super.invokeNext(...args) as Promise<X>;
      }
    }
    const custom = new TracingInvoker([new LoggingBehavior()]);
    await custom.invoke(new StackedQuery(), () => Promise.resolve('x'));
    expect(calls.length).toBeGreaterThan(0);
  });

  it('keeps PIPELINE_BEHAVIORS importable from the module file', () => {
    expect(TokenFromModuleFile).toBe(PIPELINE_BEHAVIORS);
  });

  it('merges @SkipBehaviors from a parent class', async () => {
    await mediator.execute(new ChildQuery());
    expect(log).toEqual([]);
    await mediator.execute(new BaseQuery());
    expect(log).toEqual(['tx:BaseQuery']);
  });

  it('merges stacked @SkipBehaviors decorators', async () => {
    await mediator.execute(new StackedQuery());
    expect(log).toEqual([]);
  });

  it('accepts null options and null pipelineBehaviors as 0.0.x did', () => {
    expect(() => MediatorModule.forRoot(null as never)).not.toThrow();
    expect(() =>
      MediatorModule.forRoot({ pipelineBehaviors: null as never }),
    ).not.toThrow();
  });

  it('lets a synchronous throw in a behavior propagate synchronously, as in 0.0.x', () => {
    const boom: IPipelineBehavior = {
      handle: () => {
        throw new Error('sync boom');
      },
    };
    invoker.handlers = [{ pipe: boom, next: null }];
    expect(() => mediator.execute(new BaseQuery())).toThrow('sync boom');
  });
});
