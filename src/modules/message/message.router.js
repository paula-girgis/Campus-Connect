import { Router } from 'express';
import { sendMessage, GetMessage, GetChatsOverview } from './message.controller.js';
import { isAuthenticated } from '../../middleware/authentication.middelware.js';
import { isValid } from '../../middleware/validation.middleware.js';
import { chatSchema, sendMessageSchema, overviewSchema } from './message.validation.js';
import { asyncHandler } from '../../utils/asynchandler.js';

const router = Router();
router.post('/send', isAuthenticated, isValid(sendMessageSchema, 'body'), asyncHandler(sendMessage));
router.get('/chat/:user1/:user2', isAuthenticated, isValid(chatSchema, 'params'), asyncHandler(GetMessage));
router.get('/messages/:id', isAuthenticated, isValid(overviewSchema, 'params'), asyncHandler(GetChatsOverview));
export default router;
