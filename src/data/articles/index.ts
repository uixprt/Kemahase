import { PINCHAS_5745_ARTICLE } from './pinchas5745Article';
import { PURIM_301_ARTICLE } from './purim301Article';
import { SHEMOT_5755_ARTICLE } from './shemot5755Article';
import { SHEMOT_5760_ARTICLE } from './shemot5760Article';
import { ShiurArticle } from './types';

const ARTICLES_BY_SHIUR_ID: Record<string, ShiurArticle> = {
  [PURIM_301_ARTICLE.shiurId]: PURIM_301_ARTICLE,
  [SHEMOT_5760_ARTICLE.shiurId]: SHEMOT_5760_ARTICLE,
  [PINCHAS_5745_ARTICLE.shiurId]: PINCHAS_5745_ARTICLE,
  [SHEMOT_5755_ARTICLE.shiurId]: SHEMOT_5755_ARTICLE,
};

export function getShiurArticle(shiurId: string): ShiurArticle | null {
  return ARTICLES_BY_SHIUR_ID[shiurId] ?? null;
}

export function hasShiurArticle(shiurId: string): boolean {
  return Boolean(ARTICLES_BY_SHIUR_ID[shiurId]);
}
