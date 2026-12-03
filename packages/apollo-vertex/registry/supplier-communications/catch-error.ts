export type CatchResult<T> = readonly [null, T] | readonly [Error, null];

type FunctionOrPromise<T> = Promise<T> | (() => T);

const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

export function catchError<T>(promise: Promise<T>): Promise<CatchResult<T>>;
export function catchError<T>(fn: () => T): CatchResult<T>;
export function catchError<T>(
  fnOrPromise: FunctionOrPromise<T>,
): CatchResult<T> | Promise<CatchResult<T>> {
  if (fnOrPromise instanceof Promise) {
    return fnOrPromise.then(
      (data): CatchResult<T> => [null, data],
      (error: unknown): CatchResult<T> => [toError(error), null],
    );
  }
  try {
    return [null, fnOrPromise()];
  } catch (error) {
    return [toError(error), null];
  }
}
