import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { requireAuth } from '../lib/auth.js';
import { validate } from '../lib/validate.js';
import {
  listPublicEvents,
  listEvents,
  getEvent,
  createEvent,
  updateEvent,
  cancelEvent,
  listAttendees,
  registerToEvent,
  unregisterFromEvent,
} from '../controllers/eventsController.js';

export const eventsRouter = Router();

eventsRouter.get('/publics', listPublicEvents);

eventsRouter.get(
  '/',
  requireAuth(),
  validate(query('filtre').optional().isIn(['tous', 'mes-inscriptions', 'ce-mois']), query('page').optional().isInt({ min: 1 }).toInt(), query('limit').optional().isInt({ min: 1, max: 50 }).toInt()),
  listEvents,
);

eventsRouter.get('/:id', requireAuth(), validate(param('id').isMongoId()), getEvent);

const eventFields = (optional) => {
  const f = (name) => (optional ? body(name).optional() : body(name));
  return [
    f('titre').trim().isLength({ min: 3, max: 120 }).withMessage('Titre de 3 à 120 caractères.'),
    f('lieu').trim().isLength({ min: 2, max: 80 }).withMessage('Indiquez le lieu.'),
    f('dateDebut')
      .isISO8601()
      .withMessage('Date invalide.')
      .bail()
      .toDate()
      .custom((d) => d.getTime() > Date.now())
      .withMessage("L'événement doit être dans le futur."),
    body('dateFin').optional({ values: 'null' }).isISO8601().withMessage('Date invalide.').toDate(),
    body('description').optional().trim().isLength({ max: 2000 }).withMessage('2000 caractères maximum.'),
    body('capacite').optional({ values: 'null' }).isInt({ min: 1, max: 5000 }).withMessage('Capacité entre 1 et 5000, ou vide pour illimitée.').toInt(),
    body('estPublic').optional().isBoolean().toBoolean(),
  ];
};

eventsRouter.post('/', requireAuth(), validate(body('club').isMongoId().withMessage('Choisissez le club.'), ...eventFields(false)), createEvent);
eventsRouter.patch('/:id', requireAuth(), validate(param('id').isMongoId(), ...eventFields(true)), updateEvent);
eventsRouter.post('/:id/annuler', requireAuth(), validate(param('id').isMongoId()), cancelEvent);
eventsRouter.get('/:id/inscrits', requireAuth(), validate(param('id').isMongoId()), listAttendees);
eventsRouter.post('/:id/inscription', requireAuth(), validate(param('id').isMongoId()), registerToEvent);
eventsRouter.delete('/:id/inscription', requireAuth(), validate(param('id').isMongoId()), unregisterFromEvent);
