import { Router } from 'express';
import { requireAuth } from '../lib/auth.js';
import { getRecommendations, getHome } from '../controllers/homeController.js';

export const homeRouter = Router();

homeRouter.get('/recommandations', requireAuth(), getRecommendations);
homeRouter.get('/accueil', requireAuth(), getHome);
