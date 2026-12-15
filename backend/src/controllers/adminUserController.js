import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as userService from '../services/userService.js';

export const list = asyncHandler(async (req, res) => {
  const { items, pagination } = await userService.listUsers(req.query);
  sendSuccess(res, items, { pagination });
});
export const create = asyncHandler(async (req, res) => sendSuccess(res, { user: await userService.createUser(req.user, req.body) }, { status: 201, message: 'User created.' }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { user: await userService.updateUser(req.user, req.params.id, req.body, { lang: req.lang }) }, { message: 'User updated.' }));
export const remove = asyncHandler(async (req, res) => {
  await userService.deleteUser(req.user, req.params.id);
  sendSuccess(res, null, { message: 'User and their data deleted.' });
});
