import { Category } from '../models/Category.js';

export async function listCategories(req, res) {
  res.json({ categories: await Category.find().sort({ nom: 1 }).lean() });
}
