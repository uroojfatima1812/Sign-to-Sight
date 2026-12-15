import { useEffect, useState } from 'react';

// Returns `value`, but only after it has stopped changing for `delay` ms (manual section 6.5)
export function useDebounce(value, delay = 400) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timerId = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timerId);
  }, [value, delay]);
  return debouncedValue;
}
export default useDebounce;
