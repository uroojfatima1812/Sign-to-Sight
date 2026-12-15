import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { serializeUser } from '../utils/serializers.js';
import * as authService from '../services/authService.js';

const ctx = (req) => ({ lang: req.lang });
export const config = (_req, res) => sendSuccess(res, authService.getAuthConfig());
export const register = asyncHandler(async (req, res) => sendSuccess(res, await authService.register(req.body, ctx(req)), { status: 201, message: 'Account created.' }));
export const login = asyncHandler(async (req, res) => sendSuccess(res, await authService.login(req.body), { message: 'Logged in.' }));
export const google = asyncHandler(async (req, res) => sendSuccess(res, await authService.loginWithGoogle(req.body, ctx(req)), { message: 'Logged in.' }));
export const me = (req, res) => sendSuccess(res, { user: serializeUser(req.user) });
export const updateProfile = asyncHandler(async (req, res) => sendSuccess(res, { user: await authService.updateProfile(req.user, req.body) }, { message: 'Profile updated.' }));
export const changePassword = asyncHandler(async (req, res) => sendSuccess(res, await authService.changePassword(req.user._id, req.body, ctx(req)), { message: 'Password updated.' }));
