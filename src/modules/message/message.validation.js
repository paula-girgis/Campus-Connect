import Joi from 'joi';

const objectId = Joi.string().hex().length(24).lowercase().required();

export const sendMessageSchema = Joi.object({
    receiverEmail: Joi.string().trim().email().lowercase().required(),
    content: Joi.string().trim().max(4000).required()
});
export const chatSchema = Joi.object({ user1: objectId, user2: objectId });
export const overviewSchema = Joi.object({ id: objectId });
