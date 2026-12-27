import { Router } from 'express';
import { body } from 'express-validator';
import { TYPES_CONTENU } from '../models/Report.js';
import { requireAuth } from '../lib/auth.js';
import { validate } from '../lib/validate.js';
import { createReport } from '../controllers/reportsController.js';

export const reportsRouter = Router();

reportsRouter.post(
  '/',
  requireAuth(),
  validate(
    body('typeContenu').isIn(TYPES_CONTENU).withMessage('Type de contenu inconnu.'),
    body('contenuId').isMongoId().withMessage('Contenu invalide.'),
    body('motif').trim().isLength({ min: 5, max: 300 }).withMessage('Décrivez le problème (5 à 300 caractères).'),
  ),
  createReport,
);
