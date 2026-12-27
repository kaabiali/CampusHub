import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { requireAuth } from '../lib/auth.js';
import { validate } from '../lib/validate.js';
import { pdfUpload } from '../lib/upload.js';
import {
  listGroups,
  listMyGroups,
  getGroup,
  createGroup,
  updateGroup,
  deleteGroup,
  joinGroup,
  removeMember,
  createSession,
  deleteSession,
  uploadDocument,
  downloadDocument,
  deleteDocument,
  removeOrphanedDocument,
} from '../controllers/groupsController.js';

export const groupsRouter = Router();

groupsRouter.get(
  '/',
  requireAuth(),
  validate(query('q').optional().trim().isLength({ max: 100 }), query('page').optional().isInt({ min: 1 }).toInt(), query('limit').optional().isInt({ min: 1, max: 50 }).toInt()),
  listGroups,
);

groupsRouter.get('/mes-groupes', requireAuth(), listMyGroups);
groupsRouter.get('/:id', requireAuth(), validate(param('id').isMongoId()), getGroup);

const groupFields = (optional) => {
  const f = (name) => (optional ? body(name).optional() : body(name));
  return [
    f('nom').trim().isLength({ min: 3, max: 80 }).withMessage('Nom de 3 à 80 caractères.'),
    f('matiere').trim().isLength({ min: 2, max: 60 }).withMessage('Indiquez la matière.'),
    body('description').optional().trim().isLength({ max: 600 }).withMessage('600 caractères maximum.'),
    body('capaciteMax').optional().isInt({ min: 2, max: 50 }).withMessage('Entre 2 et 50 membres.').toInt(),
  ];
};

groupsRouter.post('/', requireAuth(), validate(...groupFields(false)), createGroup);
groupsRouter.patch('/:id', requireAuth(), validate(param('id').isMongoId(), ...groupFields(true)), updateGroup);
groupsRouter.delete('/:id', requireAuth(), validate(param('id').isMongoId()), deleteGroup);
groupsRouter.post('/:id/membres', requireAuth(), validate(param('id').isMongoId()), joinGroup);
groupsRouter.delete('/:id/membres/:uid', requireAuth(), validate(param('id').isMongoId(), param('uid').isMongoId()), removeMember);

groupsRouter.post(
  '/:id/seances',
  requireAuth(),
  validate(
    param('id').isMongoId(),
    body('date')
      .isISO8601()
      .withMessage('Date invalide.')
      .bail()
      .toDate()
      .custom((d) => d.getTime() > Date.now())
      .withMessage('La séance doit être dans le futur.'),
    body('duree').optional().isInt({ min: 15, max: 480 }).withMessage('Durée entre 15 et 480 minutes.').toInt(),
    body('lieu').trim().isLength({ min: 2, max: 80 }).withMessage('Indiquez le lieu (ou « En ligne »).'),
    body('sujet').trim().isLength({ min: 3, max: 120 }).withMessage('Indiquez le sujet de la séance.'),
  ),
  createSession,
);

groupsRouter.delete('/:id/seances/:sid', requireAuth(), validate(param('id').isMongoId(), param('sid').isMongoId()), deleteSession);
groupsRouter.post('/:id/documents', requireAuth(), validate(param('id').isMongoId()), pdfUpload.single('fichier'), uploadDocument);
groupsRouter.get('/:id/documents/:did', requireAuth(), validate(param('id').isMongoId(), param('did').isMongoId()), downloadDocument);
groupsRouter.delete('/:id/documents/:did', requireAuth(), validate(param('id').isMongoId(), param('did').isMongoId()), deleteDocument);
groupsRouter.use(removeOrphanedDocument);
