import { User, publicUserFields } from '../models/User.js';
import { setAuthCookie } from '../lib/auth.js';
import { badRequest, notFound } from '../lib/errors.js';
import { hashPassword, verifyPassword } from '../lib/passwords.js';
import { publicUrl, removeUpload } from '../lib/upload.js';
import { disconnectUser } from '../lib/realtime.js';

export async function updateProfile(req, res) {
  for (const key of ['prenom', 'nom', 'filiere', 'niveau', 'matieres', 'centresInteret']) {
    if (req.body[key] !== undefined) req.user[key] = req.body[key];
  }
  await req.user.save();
  res.json({ utilisateur: req.user });
}

export async function updatePhoto(req, res) {
  if (!req.file) throw badRequest('FICHIER_MANQUANT', 'Ajoutez une image.');
  const previous = req.user.photoUrl;
  req.user.photoUrl = publicUrl(req.file);
  await req.user.save();
  await removeUpload(previous);
  res.json({ utilisateur: req.user });
}

export async function changePassword(req, res) {
  if (!(await verifyPassword(req.body.actuel, req.user.motDePasseHache))) {
    throw badRequest('VALIDATION', 'Certains champs sont invalides.', { actuel: 'Mot de passe actuel incorrect.' });
  }
  req.user.motDePasseHache = await hashPassword(req.body.nouveau);
  req.user.jetonVersion += 1;
  await req.user.save();
  disconnectUser(req.user._id);
  setAuthCookie(res, req.user);
  res.json({ ok: true });
}

export async function getUser(req, res) {
  const user = await User.findOne({ _id: req.params.id, estSupprime: false }).select(publicUserFields).lean();
  if (!user) throw notFound('Utilisateur introuvable.');
  res.json({ utilisateur: user });
}
