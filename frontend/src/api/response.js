import axios from 'axios';

export const responseBody = ({ data }) => data;
export const responsePayload = ({ data }) => data.data;

export function errorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The request timed out. Try again.';
  if (axios.isAxiosError(error) && !error.response)
    return 'SpendWise could not reach the server. Check your connection and try again.';
  return error.message || 'Something went wrong. Try again.';
}
export async function csvErrorMessage(error) {
  const body = error.response?.data;
  if (body instanceof Blob && body.type.includes('json')) {
    const payload = await body
      .text()
      .then(JSON.parse)
      .catch(() => null);
    if (typeof payload?.message === 'string' && payload.message.trim()) return payload.message;
  }
  return errorMessage(error);
}
