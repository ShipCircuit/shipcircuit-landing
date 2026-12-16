type Messages = { [key: string]: string | Messages };

// Quotes ICU syntax characters so the brand renders literally (note: '#' inside a plural
// branch is still the count).
function escapeForIcu(text: string): string {
  return text.replace(/'/g, "''").replace(/[{}<>]+/g, (run) => `'${run}'`);
}

// The product name lives only in brand/brand.json. Messages use a {brand} placeholder that is
// filled once here, so components never pass the name themselves.
export function injectBrand<T extends Messages>(
  messages: T,
  brandName: string,
): T {
  const value = escapeForIcu(brandName);
  const walk = (node: Messages): Messages =>
    Object.fromEntries(
      Object.entries(node).map(([key, entry]) => [
        key,
        typeof entry === "string"
          ? entry.split("{brand}").join(value)
          : walk(entry),
      ]),
    );
  return walk(messages) as T;
}
