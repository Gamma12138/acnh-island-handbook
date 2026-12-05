export const DOMAINS = ["museum", "islanders", "songs", "birthday"];

export function isDomain(value) {
  return DOMAINS.includes(value);
}
