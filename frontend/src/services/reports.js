import { api } from '../api/client';
export async function getReports(params, signal) {
  const [summary, categories, comparison, savings] = await Promise.all(
    ['monthly', 'categories', 'income-expense', 'savings'].map(
      async (path) => (await api.get('/reports/' + path, { params, signal })).data.data,
    ),
  );
  return { summary, categories, comparison, savings };
}
export const exportReport = async (params) =>
  (await api.get('/reports/export', { params, responseType: 'blob' })).data;
