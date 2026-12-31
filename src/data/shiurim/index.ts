import { ShiurDefinition } from '../../types';
import { PINCHAS_5745_SHIUR } from './pinchas5745';
import { SHEMOT_5755_SHIUR } from './shemot5755';

/** All shiurim ordered newest first */
export const SHIURIM: ShiurDefinition[] = [
  PINCHAS_5745_SHIUR,
  SHEMOT_5755_SHIUR,
];

export const DEFAULT_SHIUR_ID = SHEMOT_5755_SHIUR.id;

export function getShiurById(id: string | null | undefined): ShiurDefinition | null {
  if (!id) return null;
  return SHIURIM.find((s) => s.id === id) ?? null;
}

export function getAllChumashim(): string[] {
  return Array.from(new Set(SHIURIM.map((s) => s.taxonomy.chumash)));
}

export function getAllYears(): string[] {
  return Array.from(new Set(SHIURIM.map((s) => s.taxonomy.year))).sort((a, b) => b.localeCompare(a));
}

export function getAllTopics(): string[] {
  return Array.from(new Set(SHIURIM.flatMap((s) => s.taxonomy.topics)));
}

export function getAllSourceTags(): string[] {
  return Array.from(new Set(SHIURIM.flatMap((s) => s.taxonomy.sources)));
}
