import { api } from '../api/client';
import { responsePayload } from '../api/response';
export async function getDashboard(month, signal) {
  const [summary, trends, categories, recent] = await Promise.all(
    ['summary', 'trends', 'categories', 'recent-transactions'].map((path) =>
      api.get('/dashboard/' + path, { params: { month }, signal }).then(responsePayload),
    ),
  );
  return { summary, trends, categories, recent };
}
