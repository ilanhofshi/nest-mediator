import { QueryHandlerNotFoundException } from '@nestjs/cqrs';

/**
 * Thrown when `Mediator.execute` gets a request that is neither a `Command`
 * nor a `Query` and that no query handler accepts.
 *
 * It extends `QueryHandlerNotFoundException`, which is what 0.0.x raised in
 * this case, so existing `instanceof` checks keep matching.
 */
export class UnsupportedRequestError extends QueryHandlerNotFoundException {
  constructor(request: unknown, options?: ErrorOptions) {
    const name = UnsupportedRequestError.describe(request);
    super(name);
    this.name = 'UnsupportedRequestError';
    this.message = `${name} must extend Command or Query from @nestjs/cqrs`;
    if (options?.cause !== undefined) this.cause = options.cause;
  }

  private static describe(request: unknown): string {
    return (
      (request as object | null | undefined)?.constructor?.name ??
      String(request)
    );
  }
}
