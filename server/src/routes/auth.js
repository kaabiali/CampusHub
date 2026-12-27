import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { config } from '../config.js';
import { validate, isStrongPassword, PASSWORD_RULE_MSG } from '../lib/validate.js';
import { requireAuth } from '../lib/auth.js';
import {
  register,
  login,
  logout,
  getCurrentUser,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';

export const authRouter = Router();

const limiter = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => config.isTest,
    handler: (req, res) => res.status(429).json({ error: { code: 'TROP_DE_TENTATIVES', message: 'Trop de tentatives. Réessayez dans 15 minutes.' } }),
    ...options,
  });

const emailKey = (req) => String(req.body?.email || req.user?.email || '').trim().toLowerCase();

// Students share the campus NAT address, so limits are keyed per account, with a loose per-IP backstop.
const ipBackstop = limiter({ limit: 100 });

const loginLimiter = limiter({ limit: 10, skipSuccessfulRequests: true, keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${emailKey(req)}` });
const mailLimiter = limiter({ limit: 5, keyGenerator: (req) => `mail:${emailKey(req)}` });

const campusEmail = () =>
  body('email')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Adresse e-mail invalide.')
    .bail()
    .custom((v) => v.endsWith(`@${config.emailDomain}`))
    .withMessage(`Utilisez votre adresse universitaire (@${config.emailDomain}).`);

authRouter.post(
  '/inscription',
  ipBackstop,
  mailLimiter,
  validate(
    body('prenom').trim().isLength({ min: 1, max: 50 }).withMessage('Indiquez votre prénom.'),
    body('nom').trim().isLength({ min: 1, max: 50 }).withMessage('Indiquez votre nom.'),
    campusEmail(),
    body('motDePasse').custom(isStrongPassword).withMessage(PASSWORD_RULE_MSG),
    body('filiere').optional().trim().isLength({ max: 80 }),
    body('niveau').optional().trim().isLength({ max: 40 }),
  ),
  register,
);

authRouter.post(
  '/connexion',
  ipBackstop,
  loginLimiter,
  validate(body('email').trim().toLowerCase().isEmail().withMessage('Adresse e-mail invalide.'), body('motDePasse').isString().notEmpty().withMessage('Indiquez votre mot de passe.')),
  login,
);

authRouter.post('/deconnexion', logout);
authRouter.get('/moi', getCurrentUser);
authRouter.post('/verifier', validate(body('jeton').isString().notEmpty()), verifyEmail);
authRouter.post('/renvoyer-verification', ipBackstop, requireAuth({ allowUnverified: true }), mailLimiter, resendVerification);
authRouter.post('/mot-de-passe-oublie', ipBackstop, mailLimiter, validate(body('email').trim().toLowerCase().isEmail().withMessage('Adresse e-mail invalide.')), forgotPassword);

authRouter.post(
  '/reinitialiser',
  ipBackstop,
  validate(body('jeton').isString().notEmpty(), body('motDePasse').custom(isStrongPassword).withMessage(PASSWORD_RULE_MSG)),
  resetPassword,
);
