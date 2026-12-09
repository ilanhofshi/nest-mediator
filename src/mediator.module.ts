import { DynamicModule, Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { PIPELINE_BEHAVIORS } from './constants';
import { IMediatorOptions, IPipelineBehavior } from './interfaces';
import { Mediator } from './mediator';
import { PipelineBehaviorInvoker, PipelineBehaviorSelector } from './pipeline';

@Module({})
export class MediatorModule {
  static forRoot(options: IMediatorOptions = {}): DynamicModule {
    const { pipelineBehaviors = [], imports = [], global = false } = options;

    return {
      module: MediatorModule,
      global,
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
