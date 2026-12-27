import { Router } from 'express';
import { body, param } from 'express-validator';
import { requireAuth } from '../lib/auth.js';
import { validate, isStrongPassword, PASSWORD_RULE_MSG } from '../lib/validate.js';
import { avatarUpload } from '../lib/upload.js';
import { updateProfile, updatePhoto, changePassword, getUser } from '../controllers/usersController.js';

export const usersRouter = Router();

const tagList = (field) =>
  body(field)
    .optional()
    .isArray({ max: 20 })
    .withMessage('20 éléments maximum.')
    .customSanitizer((arr) => [...new Set(arr.map((s) => String(s).trim()).filter(Boolean).map((s) => s.slice(0, 40)))]);

usersRouter.patch(
  '/moi',
  requireAuth(),
  validate(
    body('prenom').optional().trim().isLength({ min: 1, max: 50 }).withMessage('Indiquez votre prénom.'),
    body('nom').optional().trim().isLength({ min: 1, max: 50 }).withMessage('Indiquez votre nom.'),
    body('filiere').optional().trim().isLength({ max: 80 }),
    body('niveau').optional().trim().isLength({ max: 40 }),
    tagList('matieres'),
    tagList('centresInteret'),
  ),
  updateProfile,
);

usersRouter.post('/moi/photo', requireAuth(), avatarUpload.single('photo'), updatePhoto);

usersRouter.patch(
  '/moi/mot-de-passe',
  requireAuth(),
  validate(body('actuel').isString().notEmpty().withMessage('Indiquez votre mot de passe actuel.'), body('nouveau').custom(isStrongPassword).withMessage(PASSWORD_RULE_MSG)),
  changePassword,
);

usersRouter.get('/:id', requireAuth(), validate(param('id').isMongoId()), getUser);
