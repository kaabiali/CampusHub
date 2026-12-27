import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { requireAdmin, requireAuth } from '../lib/auth.js';
import { validate } from '../lib/validate.js';
import {
  getStats,
  listUsers,
  setUserBlocked,
  deleteUser,
  createCategory,
  updateCategory,
  deleteCategory,
  listReports,
  acceptReport,
  rejectReport,
  PERIODS,
} from '../controllers/adminController.js';

export const adminRouter = Router();
adminRouter.use(requireAuth(), requireAdmin);

adminRouter.get('/stats', validate(query('periode').optional().isIn(Object.keys(PERIODS))), getStats);

adminRouter.get(
  '/utilisateurs',
  validate(
    query('q').optional().trim().isLength({ max: 100 }),
    query('statut').optional().isIn(['tous', 'bloques', 'non-verifies', 'admins']),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
  ),
  listUsers,
);

adminRouter.post('/utilisateurs/:id/bloquer', validate(param('id').isMongoId(), body('bloque').isBoolean().toBoolean()), setUserBlocked);
adminRouter.delete('/utilisateurs/:id', validate(param('id').isMongoId()), deleteUser);
adminRouter.post('/categories', validate(body('nom').trim().isLength({ min: 2, max: 60 }).withMessage('Nom de 2 à 60 caractères.'), body('description').optional().trim().isLength({ max: 200 })), createCategory);

adminRouter.patch(
  '/categories/:id',
  validate(param('id').isMongoId(), body('nom').optional().trim().isLength({ min: 2, max: 60 }), body('description').optional().trim().isLength({ max: 200 })),
  updateCategory,
);

adminRouter.delete('/categories/:id', validate(param('id').isMongoId()), deleteCategory);

adminRouter.get(
  '/signalements',
  validate(query('statut').optional().isIn(['EN_ATTENTE', 'TRAITES']), query('page').optional().isInt({ min: 1 }).toInt()),
  listReports,
);

adminRouter.post('/signalements/:id/traiter', validate(param('id').isMongoId()), acceptReport);
adminRouter.post('/signalements/:id/rejeter', validate(param('id').isMongoId()), rejectReport);
