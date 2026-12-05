import { Page } from '../models/maintenex.models';

export interface NormalizedPage<T> {
  items: T[];
  totalElements: number;
  totalPages: number;
}

/**
 * Le backend peut répondre :
 *  - un simple tableau                         → [ {...}, {...} ]
 *  - une Page Spring classique                 → { content, totalElements, totalPages, ... }
 *  - une Page Spring "PagedModel" (récente)    → { content, page: { totalElements, totalPages, ... } }
 * Cette fonction ramène les 3 formes à une seule, pour que les composants restent simples.
 */
export function normalizePage<T>(res: Page<T> | T[]): NormalizedPage<T> {
  if (Array.isArray(res)) {
    return { items: res, totalElements: res.length, totalPages: 1 };
  }
  const items = res.content ?? [];
  const meta = res.page ?? res;
  return {
    items,
    totalElements: meta.totalElements ?? items.length,
    totalPages: meta.totalPages ?? 1
  };
}
