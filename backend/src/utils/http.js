export class HttpError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}
export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new HttpError(
      400,
      'Please check the submitted fields.',
      result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
    );
  return result.data;
}
export function send(res, data = null, status = 200, message = 'Operation successful') {
  return res.status(status).json({ success: true, message, data });
}
export function required(value, message = 'Resource not found.') {
  if (!value) throw new HttpError(404, message);
  return value;
}
