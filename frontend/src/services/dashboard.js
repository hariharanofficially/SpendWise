import { api } from '../api/client';
export async function getDashboard(month, signal) {
  const [summary, trends, categories, recent] = await Promise.all(
    ['summary', 'trends', 'categories', 'recent-transactions'].map(
      async (path) =>
        (await api.get('/dashboard/' + path, { params: { month }, signal })).data.data,
    ),
  );
  return { summary, trends, categories, recent };
}
