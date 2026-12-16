type Messages = { [key: string]: string | Messages };

// Pads each message by ~30% outside its placeholders, so long languages (German runs ~30% longer) can be
// checked before they exist.
export function pseudoLocalize<T extends Messages>(messages: T): T {
  const walk = (node: Messages): Messages =>
    Object.fromEntries(
      Object.entries(node).map(([key, value]) => [
        key,
        typeof value === "string"
          ? value + " ẍẍẍẍ".repeat(Math.max(1, Math.round(value.length / 16)))
          : walk(value),
      ]),
    );
  return walk(messages) as T;
}
