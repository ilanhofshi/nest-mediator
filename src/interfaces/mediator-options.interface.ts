import { ModuleMetadata, Type } from '@nestjs/common';
import { IPipelineBehavior } from './pipeline-behavior.interface';

export interface IMediatorOptions {
  /** Behaviors in execution order: the first one is the outermost. */
  pipelineBehaviors?: Type<IPipelineBehavior>[];
  /** Modules whose exported providers the pipeline behaviors inject. */
  imports?: ModuleMetadata['imports'];
  /**
   * Register the module globally so every feature module can inject
   * `Mediator` without importing `MediatorModule` again.
   * Defaults to `false` to match 0.0.x. Recommended: `true`.
   */
  global?: boolean;
}
