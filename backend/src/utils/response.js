// Consistent API response format (manual section 7.3):
//   success: { message, data, pagination? }      error: { message, errors?, code? }
export function sendSuccess(res, data = null, { status = 200, message = '', pagination, ...extra } = {}) {
  const body = { message, data, ...extra };
  if (pagination) body.pagination = pagination;
  return res.status(status).json(body);
}
