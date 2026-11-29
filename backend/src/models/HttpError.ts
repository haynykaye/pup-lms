// An error with an HTTP status code, thrown by services and turned into { error } by errorHandler.
export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "HttpError";
  }
}
