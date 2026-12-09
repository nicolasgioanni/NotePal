/** A problem with the uploaded file that is safe to show to the user. */
export class ImportError extends Error {
  constructor(
    message: string,
    public status = 422
  ) {
    super(message);
    this.name = "ImportError";
  }
}
