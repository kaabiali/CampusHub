import { Router } from 'express';
import { body, param, query } from 'express-validator';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { ETATS } from '../models/Book.js';
import { Category } from '../models/Category.js';
import { requireAuth } from '../lib/auth.js';
import { validate } from '../lib/validate.js';
import { bookPhotosUpload } from '../lib/upload.js';
import { config } from '../config.js';
import {
  getSuggestedPrice,
  listBooks,
  getBook,
  createBook,
  updateBook,
  updateBookStatus,
  deleteBook,
  removeOrphanedPhotos,
  SORTS,
} from '../controllers/booksController.js';

export const booksRouter = Router();
const MAX_YEAR = () => new Date().getFullYear() + 1;
const suggestionLimiter = rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false, skip: () => config.isTest });

booksRouter.get(
  '/prix-conseille',
  suggestionLimiter,
  validate(
    query('matiere').optional().trim().isLength({ max: 60 }),
    query('etat').isIn(ETATS).withMessage('État inconnu.'),
    query('anneeEdition').isInt({ min: 1950, max: MAX_YEAR() }).withMessage('Année invalide.').toInt(),
    query('prixNeuf').isFloat({ gt: 0, max: 2000 }).withMessage('Prix neuf invalide.').toFloat(),
  ),
  getSuggestedPrice,
);

booksRouter.get(
  '/',
  requireAuth(),
  validate(
    query('q').optional().trim().isLength({ max: 100 }),
    query('categorie').optional().isMongoId(),
    query('etat').optional().customSanitizer((v) => (Array.isArray(v) ? v : String(v).split(','))).custom((arr) => arr.every((e) => ETATS.includes(e))),
    query('prixMax').optional().isFloat({ min: 0 }).toFloat(),
    query('vendeur').optional().custom((v) => v === 'moi' || mongoose.isValidObjectId(v)),
    query('tri').optional().isIn(Object.keys(SORTS)),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
  ),
  listBooks,
);

booksRouter.get('/:id', requireAuth(), validate(param('id').isMongoId()), getBook);

const bookFields = (optional) => {
  const f = (name) => (optional ? body(name).optional() : body(name));
  return [
    f('titre').trim().isLength({ min: 3, max: 120 }).withMessage('Titre de 3 à 120 caractères.'),
    f('categorie')
      .isMongoId()
      .withMessage('Choisissez une catégorie.')
      .bail()
      .custom(async (id) => {
        if (!(await Category.exists({ _id: id }))) throw new Error('Catégorie inconnue.');
      }),
    f('matiere').trim().isLength({ min: 2, max: 60 }).withMessage('Indiquez la matière.'),
    f('etat').isIn(ETATS).withMessage("Choisissez l'état du livre."),
    f('prix').isFloat({ min: 0, max: 2000 }).withMessage('Prix entre 0 et 2000 DT.').toFloat(),
    body('auteur').optional().trim().isLength({ max: 80 }),
    body('description').optional().trim().isLength({ max: 1000 }).withMessage('1000 caractères maximum.'),
    body('anneeEdition').optional({ values: 'falsy' }).isInt({ min: 1950, max: MAX_YEAR() }).withMessage('Année invalide.').toInt(),
    body('prixNeuf').optional({ values: 'falsy' }).isFloat({ gt: 0, max: 2000 }).withMessage('Prix neuf invalide.').toFloat(),
  ];
};

booksRouter.post('/', requireAuth(), bookPhotosUpload.array('photos', 5), validate(...bookFields(false)), createBook);

booksRouter.patch(
  '/:id',
  requireAuth(),
  bookPhotosUpload.array('photos', 5),
  validate(param('id').isMongoId(), ...bookFields(true), body('conserver').optional().customSanitizer((v) => (Array.isArray(v) ? v : JSON.parse(v || '[]')))),
  updateBook,
);

booksRouter.post('/:id/statut', requireAuth(), validate(param('id').isMongoId(), body('statut').isIn(['DISPONIBLE', 'VENDUE'])), updateBookStatus);
booksRouter.delete('/:id', requireAuth(), validate(param('id').isMongoId()), deleteBook);
booksRouter.use(removeOrphanedPhotos);
