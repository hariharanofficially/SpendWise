import { api } from '../api/client';
import { responseBody, responsePayload } from '../api/response';
export async function getReports(params, signal) {
  const [summary, categories] = await Promise.all([
    api.get('/reports/monthly', { params, signal }).then(responsePayload),
    api.get('/reports/categories', { params, signal }).then(responsePayload),
  ]);
  const comparison = summary.monthly;
  const savings = comparison.map(({ key, savingsPaise }) => ({ key, savingsPaise }));
  return { summary, categories, comparison, savings };
}
export const exportReport = (params) =>
  api.get('/reports/export', { params, responseType: 'blob' }).then(responseBody);
