import { Report } from '../models/Report.js';
import { Book } from '../models/Book.js';
import { Ride } from '../models/Ride.js';
import { Event } from '../models/Event.js';
import { Message } from '../models/Message.js';
import { badRequest, forbidden, notFound } from '../lib/errors.js';

// Each reportable type maps to its model and the field holding its author; modules register here.
export const REPORTABLE = {
  ANNONCE: { model: Book, auteur: 'vendeur' },
  TRAJET: { model: Ride, auteur: 'conducteur' },
  EVENEMENT: { model: Event, auteur: 'organisateur' },
  // Only the recipient of a message can report it.
  MESSAGE: { model: Message, auteur: 'expediteur', reservedTo: 'destinataire' },
};

export async function createReport(req, res) {
  const { typeContenu, contenuId, motif } = req.body;
  const target = REPORTABLE[typeContenu];
  if (!target) throw badRequest('TYPE_NON_SIGNALABLE', 'Ce type de contenu ne peut pas encore être signalé.');
  const content = await target.model.findById(contenuId).select(`${target.auteur} ${target.reservedTo ?? ''}`).lean();
  if (!content) throw notFound('Contenu introuvable.');
  if (target.reservedTo && String(content[target.reservedTo]) !== String(req.user._id)) throw forbidden('NON_DESTINATAIRE', 'Vous ne pouvez signaler que les messages reçus.');
  if (String(content[target.auteur]) === String(req.user._id)) throw badRequest('PROPRE_CONTENU', 'Vous ne pouvez pas signaler votre propre contenu.');
  try {
    await Report.create({ typeContenu, contenuId, motif, signalePar: req.user._id });
  } catch (err) {
    if (err.code !== 11000) throw err;
  }
  res.status(201).json({ ok: true });
}
