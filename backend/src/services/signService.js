import Sign from '../models/Sign.js';
import MissingWord from '../models/MissingWord.js';
import { ApiError } from '../utils/ApiError.js';
import { containsRegex } from '../utils/helpers.js';
import { parseListQuery, findPaginated, TEXT_COLLATION } from '../utils/pagination.js';
import { serializeSign, serializeMissing } from '../utils/serializers.js';
import { logActivity } from './logService.js';
import { decodeStoredImage, IMAGE_MESSAGE, isValidImage } from './imageService.js';

const SORT_FIELDS = ['word', 'category', 'createdAt', 'updatedAt'];
const normalizeWord = (w) => String(w).trim().toLowerCase().replace(/\s+/g, ' ');
const cleanAliases = (aliases) => {
  const list = Array.isArray(aliases) ? aliases : String(aliases || '').split(',');
  return [...new Set(list.map(normalizeWord).filter((w) => w && w.split(' ').length <= 3 && w.length <= 40))].slice(0, 12);
};
// Once a word has a sign it no longer belongs in the "missing words" list
const clearMissing = (sign) => MissingWord.deleteMany({ word: { $in: [sign.word, ...(sign.aliases || [])] } });

// Light: no image bytes inside. Images load separately (and are cached) through imagePath.
export async function getDictionary() {
  const signs = await Sign.find().sort('word').select('word aliases category updatedAt').lean();
  return signs.map((s) => serializeSign(s));
}
export async function getImage(id) {
  const sign = await Sign.findById(id).select('image updatedAt').lean();
  if (!sign) throw new ApiError(404, 'Image not found.');
  return { ...decodeStoredImage(sign.image), updatedAt: sign.updatedAt };
}
export async function reportMissing(rawWords) {
  const words = [...new Set(rawWords.map((w) => String(w).toLowerCase().trim()).filter((w) => /^[a-z][a-z'-]{1,29}$/.test(w)))].slice(0, 25);
  if (!words.length) return { added: 0 };
  const known = await Sign.find({ $or: [{ word: { $in: words } }, { aliases: { $in: words } }] }).select('word aliases').lean();
  const knownSet = new Set(known.flatMap((s) => [s.word, ...s.aliases]));
  const todo = words.filter((w) => !knownSet.has(w));
  if (todo.length) await MissingWord.bulkWrite(todo.map((word) => ({ updateOne: { filter: { word }, update: { $inc: { count: 1 }, $set: { lastSeen: new Date() } }, upsert: true } })));
  return { added: todo.length };
}

export async function listSigns(query) {
  const list = parseListQuery(query, { allowedSortFields: SORT_FIELDS, defaultSortBy: 'word', defaultOrder: 'asc', defaultLimit: 12 });
  const filter = {};
  if (typeof query.category === 'string' && query.category) filter.category = query.category;
  const rx = containsRegex(query.q);
  if (rx) filter.$or = [{ word: rx }, { aliases: rx }];
  const [{ items, pagination }, categories] = await Promise.all([
    findPaginated(Sign, filter, list, { select: '-image', collation: TEXT_COLLATION }),
    Sign.distinct('category'),
  ]);
  return { items: items.map((s) => serializeSign(s, { admin: true })), pagination, categories: categories.sort() };
}
export async function createSign(actor, { word, category, image, aliases }) {
  if (!isValidImage(image)) throw new ApiError(422, IMAGE_MESSAGE);
  const w = normalizeWord(word);
  if (await Sign.exists({ word: w })) throw new ApiError(409, 'A sign for that word already exists.');
  const sign = await Sign.create({ word: w, aliases: cleanAliases(aliases), category: w.length === 1 ? 'Alphabet' : category || 'General', image, createdBy: actor._id });
  await clearMissing(sign);
  await logActivity(actor, 'ADMIN_ADD_SIGN', sign.word);
  return serializeSign(sign, { admin: true });
}
// Bulk upload: creates the sign or replaces the image of an existing one
export async function upsertSign(actor, { word, category, image }) {
  if (!isValidImage(image)) throw new ApiError(422, IMAGE_MESSAGE);
  const w = normalizeWord(word);
  let sign = await Sign.findOne({ word: w });
  const created = !sign;
  if (sign) { sign.image = image; sign.isPlaceholder = false; }
  else sign = new Sign({ word: w, image, category: w.length === 1 ? 'Alphabet' : category || 'General', createdBy: actor._id });
  await sign.save();
  await clearMissing(sign);
  await logActivity(actor, created ? 'ADMIN_ADD_SIGN' : 'ADMIN_REPLACE_SIGN', sign.word);
  return { sign: serializeSign(sign, { admin: true }), created };
}
export async function updateSign(actor, id, { word, category, image, aliases }) {
  const sign = await Sign.findById(id);
  if (!sign) throw new ApiError(404, 'Sign not found.');
  if (word !== undefined) {
    const w = normalizeWord(word);
    if (await Sign.exists({ word: w, _id: { $ne: sign._id } })) throw new ApiError(409, 'A sign for that word already exists.');
    sign.word = w;
  }
  if (category !== undefined) sign.category = category;
  if (aliases !== undefined) sign.aliases = cleanAliases(aliases);
  if (image) {
    if (!isValidImage(image)) throw new ApiError(422, IMAGE_MESSAGE);
    sign.image = image;
    sign.isPlaceholder = false;
  }
  await sign.save();
  await clearMissing(sign);
  await logActivity(actor, 'ADMIN_UPDATE_SIGN', sign.word);
  return serializeSign(sign, { admin: true });
}
export async function deleteSign(actor, id) {
  const sign = await Sign.findByIdAndDelete(id);
  if (!sign) throw new ApiError(404, 'Sign not found.');
  await logActivity(actor, 'ADMIN_DELETE_SIGN', sign.word);
}
export async function listMissing() {
  return (await MissingWord.find().sort('-count -lastSeen').limit(30).lean()).map(serializeMissing);
}
export const dismissMissing = (id) => MissingWord.findByIdAndDelete(id);
