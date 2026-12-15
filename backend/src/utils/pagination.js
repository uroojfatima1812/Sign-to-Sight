// Server-side pagination and sorting through the ODM (manual sections 6.6 and 9.6).
// Sequelize -> Mongoose:  limit -> .limit()   offset -> .skip()   order -> .sort()   findAndCountAll -> find() + countDocuments()
const MAX_PAGE = 100000;
const asString = (v) => (typeof v === 'string' ? v : Array.isArray(v) && typeof v[0] === 'string' ? v[0] : '');

// Reads ?page=&limit=&sortBy=&order= safely. Only fields listed in allowedSortFields can be sorted by,
// so a request can never make the database sort by an arbitrary expression.
export function parseListQuery(query = {}, { allowedSortFields = ['createdAt'], defaultSortBy = 'createdAt', defaultOrder = 'desc', defaultLimit = 10, maxLimit = 100 } = {}) {
  const requestedPage = Number.parseInt(asString(query.page), 10);
  const requestedLimit = Number.parseInt(asString(query.limit), 10);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, MAX_PAGE) : 1;
  const limit = Number.isInteger(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), maxLimit) : defaultLimit;
  const sortBy = allowedSortFields.includes(asString(query.sortBy)) ? asString(query.sortBy) : defaultSortBy;
  const requestedOrder = asString(query.order).toLowerCase();
  const order = requestedOrder === 'asc' || requestedOrder === 'desc' ? requestedOrder : defaultOrder;
  const direction = order === 'asc' ? 1 : -1;
  // The extra _id key keeps the order stable when many rows share the same value
  const sort = sortBy === '_id' ? { _id: direction } : { [sortBy]: direction, _id: direction };
  return { page, limit, skip: (page - 1) * limit, sortBy, order, sort };
}

export const buildPagination = ({ page, limit, total }) => ({ page, limit, totalRecords: total, totalPages: Math.ceil(total / limit) });

// Runs the page query and the total count in parallel. options: { select, populate, collation }
export async function findPaginated(Model, filter, list, { select, populate, collation } = {}) {
  let query = Model.find(filter).sort(list.sort).skip(list.skip).limit(list.limit);
  if (select) query = query.select(select);
  if (populate) query = query.populate(populate);
  if (collation) query = query.collation(collation);
  const [items, total] = await Promise.all([query.lean(), Model.countDocuments(filter)]);
  return { items, pagination: buildPagination({ page: list.page, limit: list.limit, total }) };
}

// Case-insensitive ordering for text columns ("alice" and "Bob" sort naturally)
export const TEXT_COLLATION = { locale: 'en', strength: 2 };
