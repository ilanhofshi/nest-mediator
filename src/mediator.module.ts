import { DynamicModule, Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { PIPELINE_BEHAVIORS } from './constants';
import { IMediatorOptions, IPipelineBehavior } from './interfaces';
import { Mediator } from './mediator';
import { PipelineBehaviorInvoker, PipelineBehaviorSelector } from './pipeline';

// Kept here so the 0.0.x import path of the token keeps working.
export { PIPELINE_BEHAVIORS } from './constants';

@Module({})
export class MediatorModule {
  static forRoot(options?: IMediatorOptions): DynamicModule {
    const pipelineBehaviors = options?.pipelineBehaviors ?? [];
    const imports = options?.imports ?? [];

    return {
      module: MediatorModule,
      global: options?.global ?? false,
      imports: [CqrsModule.forRoot(), ...imports],
      providers: [
        ...pipelineBehaviors,
        {
          provide: PIPELINE_BEHAVIORS,
          useFactory: (...behaviors: IPipelineBehavior[]) => behaviors,
          inject: pipelineBehaviors,
        },
        PipelineBehaviorSelector,
        PipelineBehaviorInvoker,
        Mediator,
      ],
      exports: [Mediator, CqrsModule],
    };
  }
}
