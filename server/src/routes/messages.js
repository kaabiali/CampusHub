import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { requireAuth } from '../lib/auth.js';
import { validate } from '../lib/validate.js';
import {
  listConversations,
  listMessages,
  postMessage,
  markConversationRead,
  listNotifications,
  markNotificationsRead,
} from '../controllers/messagesController.js';

export const conversationsRouter = Router();

conversationsRouter.get('/', requireAuth(), listConversations);

conversationsRouter.get(
  '/:uid/messages',
  requireAuth(),
  validate(param('uid').isMongoId(), query('avant').optional().isISO8601().toDate(), query('limit').optional().isInt({ min: 1, max: 100 }).toInt()),
  listMessages,
);

conversationsRouter.post(
  '/:uid/messages',
  requireAuth(),
  validate(param('uid').isMongoId(), body('contenu').isString(), body('clientId').isString(), body('contexte').optional({ values: 'null' }).isObject()),
  postMessage,
);

conversationsRouter.post('/:uid/lu', requireAuth(), validate(param('uid').isMongoId()), markConversationRead);

export const notificationsRouter = Router();

notificationsRouter.get('/', requireAuth(), validate(query('limit').optional().isInt({ min: 1, max: 50 }).toInt()), listNotifications);
notificationsRouter.post('/lues', requireAuth(), validate(body('ids').optional().isArray({ max: 100 }), body('ids.*').isMongoId()), markNotificationsRead);
