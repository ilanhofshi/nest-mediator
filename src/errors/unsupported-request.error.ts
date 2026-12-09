/** Thrown when `Mediator.execute` gets a request that is neither a `Command` nor a `Query` and has no handler. */
export class UnsupportedRequestError extends TypeError {
  constructor(request: unknown, options?: ErrorOptions) {
    const name =
      (request as object | null | undefined)?.constructor?.name ??
      String(request);
    super(`${name} must extend Command or Query from @nestjs/cqrs`, options);
    this.name = 'UnsupportedRequestError';
  }
}
