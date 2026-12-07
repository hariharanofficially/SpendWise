import { useRef } from 'react';
import toast from 'react-hot-toast';
import { errorMessage } from '../api/response';
export function useSubmit(form, action) {
  const busy = useRef(false);
  return form.handleSubmit(async (values) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await action(values);
    } catch (error) {
      for (const issue of error.response?.data?.errors ?? []) {
        if (Object.hasOwn(values, issue.field))
          form.setError(issue.field, { message: issue.message });
      }
      const message = errorMessage(error);
      form.setError('root', { message });
      toast.error(message);
    } finally {
      busy.current = false;
    }
  });
}
