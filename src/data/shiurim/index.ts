import { ShiurDefinition } from '../../types';
import { PURIM_301_SHIUR } from './purim301';
import { SHEMOT_5760_SHIUR } from './shemot5760';
import { PINCHAS_5745_SHIUR } from './pinchas5745';
import { SHEMOT_5755_SHIUR } from './shemot5755';

/** All shiurim ordered newest first */
export const SHIURIM: ShiurDefinition[] = [
  PURIM_301_SHIUR,
  SHEMOT_5760_SHIUR,
  PINCHAS_5745_SHIUR,
  SHEMOT_5755_SHIUR,
];

export const DEFAULT_SHIUR_ID = SHEMOT_5755_SHIUR.id;

export function getShiurById(id: string | null | undefined): ShiurDefinition | null {
  if (!id) return null;
  return SHIURIM.find((s) => s.id === id) ?? null;
}

export const CHUMASH_ORDER = ['בראשית', 'שמות', 'ויקרא', 'במדבר', 'דברים'] as const;

const PARASHA_BY_CHUMASH: Record<(typeof CHUMASH_ORDER)[number], readonly string[]> = {
  בראשית: ['בראשית', 'נח', 'לך לך', 'וירא', 'חיי שרה', 'תולדות', 'ויצא', 'וישלח', 'וישב', 'מקץ', 'ויגש', 'ויחי'],
  שמות: ['שמות', 'וארא', 'בא', 'בשלח', 'יתרו', 'משפטים', 'תרומה', 'תצוה', 'כי תשא', 'ויקהל', 'פקודי'],
  ויקרא: ['ויקרא', 'צו', 'שמיני', 'תזריע', 'מצורע', 'אחרי מות', 'קדושים', 'אמור', 'בהר', 'בחוקותי'],
  במדבר: ['במדבר', 'נשא', 'בהעלותך', 'שלח', 'קרח', 'חקת', 'בלק', 'פנחס', 'מטות', 'מסעי'],
  דברים: ['דברים', 'ואתחנן', 'עקב', 'ראה', 'שופטים', 'כי תצא', 'כי תבוא', 'נצבים', 'וילך', 'האזינו', 'וזאת הברכה'],
};

const PARASHA_META = new Map<string, { chumash: string; order: number }>();
for (const chumash of CHUMASH_ORDER) {
  PARASHA_BY_CHUMASH[chumash].forEach((name, idx) => {
    PARASHA_META.set(name, { chumash, order: idx });
  });
}

/** Splits composite parasha labels (e.g. "שמות · אחרי מות") into individual parashah names */
export function getShiurParashiyot(shiur: ShiurDefinition): string[] {
  return shiur.taxonomy.parasha
    .split('·')
    .map((part) => part.trim())
    .filter(Boolean);
}

export interface ParashaGroup {
  chumash: string;
  parashiyot: string[];
}

/** Returns Chumash groups in Torah order containing only parashiyot present in the given catalog */
export function getParashaGroups(list: ShiurDefinition[] = SHIURIM): ParashaGroup[] {
  const byChumash = new Map<string, Set<string>>();
  for (const shiur of list) {
    for (const parasha of getShiurParashiyot(shiur)) {
      const chumash = PARASHA_META.get(parasha)?.chumash ?? shiur.taxonomy.chumash;
      if (!byChumash.has(chumash)) byChumash.set(chumash, new Set());
      byChumash.get(chumash)!.add(parasha);
    }
  }

  const orderedChumashim = Array.from(byChumash.keys()).sort((a, b) => {
    const ai = CHUMASH_ORDER.indexOf(a as (typeof CHUMASH_ORDER)[number]);
    const bi = CHUMASH_ORDER.indexOf(b as (typeof CHUMASH_ORDER)[number]);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.localeCompare(b, 'he');
  });

  return orderedChumashim.map((chumash) => ({
    chumash,
    parashiyot: Array.from(byChumash.get(chumash)!).sort((a, b) => {
      const ao = PARASHA_META.get(a)?.order ?? Number.MAX_SAFE_INTEGER;
      const bo = PARASHA_META.get(b)?.order ?? Number.MAX_SAFE_INTEGER;
      if (ao !== bo) return ao - bo;
      return a.localeCompare(b, 'he');
    }),
  }));
}

export function getAllChumashim(list: ShiurDefinition[] = SHIURIM): string[] {
  return Array.from(new Set(list.map((s) => s.taxonomy.chumash)));
}

export function getAllYears(list: ShiurDefinition[] = SHIURIM): string[] {
  return Array.from(new Set(list.map((s) => s.taxonomy.year))).sort((a, b) => b.localeCompare(a));
}

export function getAllTopics(list: ShiurDefinition[] = SHIURIM): string[] {
  return Array.from(new Set(list.flatMap((s) => s.taxonomy.topics)));
}

export function getAllSourceTags(list: ShiurDefinition[] = SHIURIM): string[] {
  return Array.from(new Set(list.flatMap((s) => s.taxonomy.sources)));
}
