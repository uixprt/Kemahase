import heroWineScroll from '../../assets/images/purim_hero_wine_scroll_1798807745496.jpg';
import vineStone from '../../assets/images/purim_bg_vine_stone_1798807746764.jpg';
import crimsonInk from '../../assets/images/purim_bg_crimson_ink_1798807748330.jpg';
import candleDusk from '../../assets/images/purim_bg_candle_dusk_1798807747301.jpg';
import dawnParchment from '../../assets/images/purim_bg_dawn_parchment_1798807748307.jpg';
import altarDawn from '../../assets/images/purim_bg_altar_dawn_1798807749987.jpg';
import { SlideBackground } from '../slideBackgrounds';

export const PURIM_301_IMAGES = {
  heroWineScroll,
  vineStone,
  crimsonInk,
  candleDusk,
  dawnParchment,
  altarDawn,
} as const;

const PURIM_301_SLIDE_BG_MAP: Record<number, SlideBackground> = {
  1: { src: heroWineScroll, positionClass: 'object-center', label: 'חלון אבן ירושלמי, גביע יין ומגילת קלף לאור הנר', isBright: false },
  2: { src: candleDusk, positionClass: 'object-center', label: 'אולם אבן עתיק וקשתות לאור נר שמן', isBright: false },
  3: { src: heroWineScroll, positionClass: 'object-top', label: 'שולחן הלימוד ומגילת קלף לעת ערב', isBright: false },
  4: { src: vineStone, positionClass: 'object-center', label: 'גפן עתיקה על טרסת אבן בשלהי היום', isBright: false },
  5: { src: candleDusk, positionClass: 'object-left', label: 'קמרון אבן וצל עמוק בין יום ללילה', isBright: false },
  6: { src: crimsonInk, positionClass: 'object-center', label: 'יין ארגמן בכלי נחושת כהה', isBright: false },
  7: { src: altarDawn, positionClass: 'object-center', label: 'חצר אבן ירושלמית באור שחר ראשון', isBright: false },
  8: { src: dawnParchment, positionClass: 'object-center', label: 'אור שחר ראשון על הרי יהודה', isBright: true },
  9: { src: altarDawn, positionClass: 'object-left', label: 'גחלים דועכות אל מול אור הבוקר', isBright: false },
  10: { src: candleDusk, positionClass: 'object-right', label: 'אור מנורת שמן באולם הדמדומים', isBright: false },
  11: { src: dawnParchment, positionClass: 'object-top', label: 'קשתות אבן בהירות מול זריחת השחר', isBright: true },
  12: { src: vineStone, positionClass: 'object-left', label: 'אשכולות ענבים כהים באור זהוב', isBright: false },
  13: { src: crimsonInk, positionClass: 'object-right', label: 'כלי יין עמוק בצל דרמטי', isBright: false },
  14: { src: crimsonInk, positionClass: 'object-left', label: 'יין אדום על אבן כהה לאור הנר', isBright: false },
  15: { src: candleDusk, positionClass: 'object-[center_35%]', label: 'שתי קשתות אבן בין צל לאור', isBright: false },
  16: { src: heroWineScroll, positionClass: 'object-right', label: 'גביע היין לצד המגילה המגולגלת', isBright: false },
  17: { src: vineStone, positionClass: 'object-right', label: 'גזע גפן שורשי בקיר האבן הירושלמי', isBright: false },
  18: { src: altarDawn, positionClass: 'object-right', label: 'חצר אבן עתיקה במעבר מחושך לבוקר', isBright: false },
  19: { src: dawnParchment, positionClass: 'object-right', label: 'שחר צלול העולה מתוך הערפל', isBright: true },
  20: { src: candleDusk, positionClass: 'object-top', label: 'אולם תפילה עתיק ברגע ההיפוך', isBright: false },
  21: { src: altarDawn, positionClass: 'object-[center_35%]', label: 'אור בוקר עולה בין קשתות עתיקות', isBright: false },
  22: { src: heroWineScroll, positionClass: 'object-left', label: 'אור נר ויין מול אופק הלילה', isBright: false },
  23: { src: crimsonInk, positionClass: 'object-top', label: 'יין עמוק וסוד הטבע', isBright: false },
  24: { src: vineStone, positionClass: 'object-[center_35%]', label: 'גפן יהודה והבטחת ברכת יעקב', isBright: false },
  25: { src: altarDawn, positionClass: 'object-[left_bottom]', label: 'צל וענפי זית בחצר השחר', isBright: false },
  26: { src: crimsonInk, positionClass: 'object-[center_70%]', label: 'אזהרת פורים — שני היינות', isBright: false },
  27: { src: dawnParchment, positionClass: 'object-left', label: 'תקוות השחר — אז ימלא שחוק פינו', isBright: true },
  28: { src: heroWineScroll, positionClass: 'object-[center_65%]', label: 'סיום השיעור — חלון האבן ואור התקווה', isBright: false },
};

export function getPurim301SlideBackground(slideId: number): SlideBackground {
  return PURIM_301_SLIDE_BG_MAP[slideId] ?? PURIM_301_SLIDE_BG_MAP[1];
}
