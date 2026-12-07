import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { errorMessage } from '../api/response';
export function useDelete(remove, onRemoved) {
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function confirm() {
    if (lock.current || !target) return;
    lock.current = true;
    setBusy(true);
    try {
      await remove(target._id);
      toast.success('Deleted successfully.');
      setTarget(null);
      onRemoved();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { target, open: setTarget, close: () => setTarget(null), busy, confirm };
}
