/** An error whose message is safe to show to the user. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

/** A paid service refused the request before doing any work, so it cost nothing. */
export class NotChargedError extends AppError {}
