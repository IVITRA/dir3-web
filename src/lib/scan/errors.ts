export class ScanInputError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ScanInputError";
    this.code = code;
  }
}
