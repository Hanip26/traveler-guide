export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function stripGameMarkup(text: string | null | undefined): string | null {
  if (!text) return null;
  return text
    .replace(/<color=#[0-9a-fA-F]+>/g, '')
    .replace(/<\/color>/g, '')
    .replace(/\\n/g, '\n')
    .replace(/\{LAYOUT_[^}]+\}/g, '')
    .trim();
}
