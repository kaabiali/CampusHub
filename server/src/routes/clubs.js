import { Router } from 'express';
import { body, param } from 'express-validator';
import { requireAdmin, requireAuth } from '../lib/auth.js';
import { validate } from '../lib/validate.js';
import { listClubs, listMyClubs, createClub, updateClub, setClubLeaders, deleteClub } from '../controllers/clubsController.js';

export const clubsRouter = Router();

clubsRouter.get('/', requireAuth(), listClubs);
clubsRouter.get('/mes-clubs', requireAuth(), listMyClubs);

const clubFields = (optional) => [
  (optional ? body('nom').optional() : body('nom')).trim().isLength({ min: 2, max: 60 }).withMessage('Nom de 2 à 60 caractères.'),
  body('description').optional().trim().isLength({ max: 300 }),
];

clubsRouter.post('/', requireAuth(), requireAdmin, validate(...clubFields(false)), createClub);
clubsRouter.patch('/:id', requireAuth(), requireAdmin, validate(param('id').isMongoId(), ...clubFields(true)), updateClub);

clubsRouter.put(
  '/:id/responsables',
  requireAuth(),
  requireAdmin,
  validate(param('id').isMongoId(), body('emails').isArray({ max: 10 }).withMessage('10 responsables maximum.'), body('emails.*').trim().toLowerCase().isEmail()),
  setClubLeaders,
);

clubsRouter.delete('/:id', requireAuth(), requireAdmin, validate(param('id').isMongoId()), deleteClub);
