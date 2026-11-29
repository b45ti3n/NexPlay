export function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The server could not be reached.";
}
