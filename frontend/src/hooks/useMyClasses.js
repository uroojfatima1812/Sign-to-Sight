import { useEffect, useState } from 'react';
import { listCourses } from '../services/courseService.js';

// The teacher's own classes, for the "class" pickers
export default function useMyClasses(enabled = true) {
  const [classes, setClasses] = useState([]);
  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    listCourses({ limit: 50, sortBy: 'name', order: 'asc' }, controller.signal).then((r) => setClasses(r.items)).catch(() => {});
    return () => controller.abort();
  }, [enabled]);
  return classes;
}
