export function slugify(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'empresa';
}

export async function uniqueSlug(prisma, baseSlug, model = 'company', field = 'slug') {
  let slug = baseSlug;
  let count = 1;
  while (true) {
    const exists = await prisma[model].findFirst({ where: { [field]: slug } });
    if (!exists) return slug;
    count += 1;
    slug = `${baseSlug}-${count}`.slice(0, 50);
  }
}
