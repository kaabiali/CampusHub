import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { requireAuth } from '../lib/auth.js';
import { validate } from '../lib/validate.js';
import {
  listRides,
  listMyRides,
  getRide,
  createRide,
  updateRide,
  cancelRide,
  createReservation,
  cancelReservation,
  createRating,
} from '../controllers/ridesController.js';

export const ridesRouter = Router();
const MIN_LEAD_MS = 10 * 60 * 1000;
const MAX_AHEAD_MS = 60 * 24 * 3600 * 1000;

ridesRouter.get(
  '/',
  requireAuth(),
  validate(
    query('depart').optional().trim().isLength({ max: 80 }),
    query('arrivee').optional().trim().isLength({ max: 80 }),
    query('date').optional().isISO8601({ strict: true }).isLength({ min: 10, max: 10 }),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
  ),
  listRides,
);

ridesRouter.get('/mes-trajets', requireAuth(), listMyRides);
ridesRouter.get('/:id', requireAuth(), validate(param('id').isMongoId()), getRide);

const rideFields = (optional) => {
  const f = (name) => (optional ? body(name).optional() : body(name));
  return [
    f('lieuDepart').trim().isLength({ min: 2, max: 80 }).withMessage('Indiquez le lieu de départ.'),
    f('lieuArrivee').trim().isLength({ min: 2, max: 80 }).withMessage("Indiquez le lieu d'arrivée."),
    f('dateDepart')
      .isISO8601()
      .withMessage('Date invalide.')
      .bail()
      .toDate()
      .custom((d) => d.getTime() > Date.now() + MIN_LEAD_MS && d.getTime() < Date.now() + MAX_AHEAD_MS)
      .withMessage('Le départ doit être dans au moins 10 minutes et au plus 60 jours.'),
    f('placesTotales').isInt({ min: 1, max: 6 }).withMessage('Entre 1 et 6 places.').toInt(),
    f('prix').isFloat({ min: 0, max: 50 }).withMessage('Prix entre 0 et 50 DT.').toFloat(),
    body('dureeMinutes').optional({ values: 'null' }).isInt({ min: 5, max: 240 }).withMessage('Durée entre 5 et 240 minutes.').toInt(),
    body('vehicule').optional().trim().isLength({ max: 60 }),
    body('details').optional().trim().isLength({ max: 300 }).withMessage('300 caractères maximum.'),
  ];
};

ridesRouter.post('/', requireAuth(), validate(...rideFields(false)), createRide);
ridesRouter.patch('/:id', requireAuth(), validate(param('id').isMongoId(), ...rideFields(true)), updateRide);
ridesRouter.post('/:id/annuler', requireAuth(), validate(param('id').isMongoId()), cancelRide);

ridesRouter.post(
  '/:id/reservations',
  requireAuth(),
  validate(param('id').isMongoId(), body('nbPlaces').optional().isInt({ min: 1, max: 6 }).withMessage('Entre 1 et 6 places.').toInt()),
  createReservation,
);

export const reservationsRouter = Router();

reservationsRouter.delete('/:id', requireAuth(), validate(param('id').isMongoId()), cancelReservation);

reservationsRouter.post(
  '/:id/avis',
  requireAuth(),
  validate(
    param('id').isMongoId(),
    body('note').isInt({ min: 1, max: 5 }).withMessage('Note entre 1 et 5.').toInt(),
    body('commentaire').optional().trim().isLength({ max: 300 }).withMessage('300 caractères maximum.'),
  ),
  createRating,
);
