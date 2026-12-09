import { Test } from '@nestjs/testing';
import { Controller, Injectable, Module } from '@nestjs/common';
import {
  Command,
  CommandHandler,
  EventsHandler,
  ICommandHandler,
  IEvent,
  IEventHandler,
  IQueryHandler,
  Query,
  QueryHandler,
} from '@nestjs/cqrs';
import { MediatorModule } from '../src/mediator.module';
import { Mediator } from '../src/mediator';
import { SkipBehaviors } from '../src/skip-behaviors.decorator';
import { IPipelineBehavior, MediatorRequest } from '../src/interfaces';

const log: string[] = [];

class SaveCommand extends Command<string> {
  constructor(public readonly value: string) {
    super();
  }
}

class ReadQuery extends Query<string> {}

class PlainQuery extends Query<string> {}

class Saved implements IEvent {
  constructor(public readonly value: string) {}
}

@CommandHandler(SaveCommand)
class SaveHandler implements ICommandHandler<SaveCommand, string> {
  execute(cmd: SaveCommand) {
    log.push('handler:save');
    return Promise.resolve(`saved ${cmd.value}`);
  }
}

@QueryHandler(ReadQuery)
class ReadHandler implements IQueryHandler<ReadQuery, string> {
  execute() {
    log.push('handler:read');
    return Promise.resolve('read');
  }
}

@QueryHandler(PlainQuery)
class PlainHandler implements IQueryHandler<PlainQuery, string> {
  execute() {
    log.push('handler:plain');
    return Promise.resolve('plain');
  }
}

@EventsHandler(Saved)
class SavedHandler implements IEventHandler<Saved> {
  handle(event: Saved) {
    log.push(`event:${event.value}`);
  }
}

// A service that lives in another module, injected into a behavior.
@Injectable()
class Database {
  tx = 'tx';
}

@Module({ providers: [Database], exports: [Database] })
class DatabaseModule {}

@Injectable()
class TransactionBehavior implements IPipelineBehavior {
  constructor(private readonly db: Database) {}

  appliesTo(request: MediatorRequest) {
    return request instanceof Command;
  }

  async handle<X>(_request: MediatorRequest<X>, next: () => Promise<X>) {
    log.push(`begin:${this.db.tx}`);
    const result = await next();
    log.push('commit');
    return result;
  }
}

@Injectable()
class TraceBehavior implements IPipelineBehavior {
  async handle<X>(
    request: MediatorRequest<X>,
    next: () => Promise<X>,
    options?: { tag?: string },
  ) {
    log.push(`trace:${request.constructor.name}:${options?.tag ?? '-'}`);
    return next();
  }
}

// Skip TraceBehavior for PlainQuery only.
SkipBehaviors(TraceBehavior)(PlainQuery);

// A feature module that does NOT import MediatorModule.
@Controller()
class FeatureController {
  constructor(readonly mediator: Mediator) {}
}

@Module({ controllers: [FeatureController] })
class FeatureModule {}

describe('nest-mediator gaps', () => {
  let mediator: Mediator;
  let feature: FeatureController;

  beforeEach(async () => {
    log.length = 0;
    const moduleRef = await Test.createTestingModule({
      imports: [
        MediatorModule.forRoot({
          imports: [DatabaseModule],
          pipelineBehaviors: [TraceBehavior, TransactionBehavior],
        }),
        FeatureModule,
      ],
      providers: [SaveHandler, ReadHandler, PlainHandler, SavedHandler],
    }).compile();
    await moduleRef.init();
    mediator = moduleRef.get(Mediator);
    feature = moduleRef.get(FeatureController);
  });

  it('is global: a feature module can inject Mediator without importing it', () => {
    expect(feature.mediator).toBe(mediator);
  });

  it('lets behaviors inject providers from modules passed in imports', async () => {
    await mediator.execute(new SaveCommand('a'));
    expect(log).toContain('begin:tx');
  });

  it('runs a behavior only where appliesTo returns true', async () => {
    await mediator.execute(new SaveCommand('a'));
    await mediator.execute(new ReadQuery());
    expect(log).toEqual([
      'trace:SaveCommand:-',
      'begin:tx',
      'handler:save',
      'commit',
      'trace:ReadQuery:-',
      'handler:read',
    ]);
  });

  it('skips behaviors named in @SkipBehaviors', async () => {
    await expect(mediator.execute(new PlainQuery())).resolves.toBe('plain');
    expect(log).toEqual(['handler:plain']);
  });

  it('passes options to behaviors', async () => {
    await mediator.execute(new ReadQuery(), { tag: 'x' });
    expect(log[0]).toBe('trace:ReadQuery:x');
  });

  it('rejects a request that is neither a Command nor a Query', async () => {
    class NotARequest {}
    await expect(
      mediator.execute(new NotARequest() as unknown as Query<string>),
    ).rejects.toThrow(/NotARequest must extend Command or Query/);
    expect(log).toEqual([]);
  });

  it('publishes IEvent classes to their handlers', async () => {
    mediator.publish(new Saved('one'));
    mediator.publishAll([new Saved('two'), new Saved('three')]);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(log).toEqual(['event:one', 'event:two', 'event:three']);
  });
});

describe('MediatorModule with global: false', () => {
  it('is not visible to a feature module', async () => {
    await expect(
      Test.createTestingModule({
        imports: [MediatorModule.forRoot({ global: false }), FeatureModule],
      }).compile(),
    ).rejects.toThrow();
  });
});
