import { DOMAINS } from "../domains.js";
import { RevisionConflict } from "./errors.js";

function emptyEntry(domain) {
  return { domain, revision: 0, updatedAt: null, data: null };
}

// Contract reference for M7. This store is intentionally ephemeral: it keeps
// the API testable without choosing a database before the migration lands.
export function createMemoryStore() {
  const records = new Map();

  const get = (domain) => records.get(domain) ?? emptyEntry(domain);

  return {
    get,
    getAll() {
      return Object.fromEntries(DOMAINS.map((domain) => [domain, get(domain)]));
    },
    put(domain, baseRevision, data) {
      const current = get(domain);
      if (baseRevision !== current.revision) {
        throw new RevisionConflict(current);
      }
      const next = {
        domain,
        revision: current.revision + 1,
        updatedAt: new Date().toISOString(),
        data,
      };
      records.set(domain, next);
      return next;
    },
  };
}
