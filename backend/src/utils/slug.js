export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'item';
}

export async function generateUniqueHotelSlug(HotelModel, name, excludeId = null) {
  const base = slugify(name);
  let candidate = base;
  let counter = 2;
  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await HotelModel.exists(query);
    if (!exists) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

export async function generateUniqueCategorySlug(CategoryModel, tenantId, name, excludeId = null) {
  const base = slugify(name);
  let candidate = base;
  let counter = 2;
  while (true) {
    const query = { tenantId, slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await CategoryModel.exists(query);
    if (!exists) return candidate;
    candidate = `${base}-${counter++}`;
  }
}
