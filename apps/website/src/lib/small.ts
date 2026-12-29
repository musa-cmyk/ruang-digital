/** The small copy of a picture that ships with the site, for cards and shelves. Made by scripts/kecil.py; a test checks none is missing. */
export const small = (src: string) => (/^\/(karya\/[\w-]+(?<!-hp)|contoh\/model-[\w-]+|contoh\/undangan\/[\w-]+|produk\/[\w-]+-sampul)\.webp$/.test(src) ? `/kecil${src}` : src);
