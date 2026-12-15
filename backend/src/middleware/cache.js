// HTTP caching policies: API answers are never stored by default; the public dictionary may be cached briefly.
export const noStore = (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); };
export const publicCache = (seconds) => (_req, res, next) => {
  res.set('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=${seconds * 2}`);
  next();
};
