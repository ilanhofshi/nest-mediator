import { ModuleMetadata, Type } from '@nestjs/common';
import { IPipelineBehavior } from './pipeline-behavior.interface';

export interface IMediatorOptions {
  /** Behaviors in execution order: the first one is the outermost. */
  pipelineBehaviors?: Type<IPipelineBehavior>[];
  /**
   * Modules whose exported providers the pipeline behaviors inject
   * (for example a database or logging module).
   */
  imports?: ModuleMetadata['imports'];
  /**
   * Register the module globally so every feature module can inject
   * `Mediator` without importing `MediatorModule` again. Defaults to `true`.
   */
  global?: boolean;
}
