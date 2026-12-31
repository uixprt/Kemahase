import heroConsolation from '../../assets/images/pinchas_hero_consolation_1798710785763.jpg';
import jerusalemDusk from '../../assets/images/pinchas_bg_jerusalem_dusk_1798710785682.jpg';
import oliveStone from '../../assets/images/pinchas_bg_olive_stone_1798710786776.jpg';
import mistDawn from '../../assets/images/pinchas_bg_mist_dawn_1798710787289.jpg';
import candleAltar from '../../assets/images/pinchas_bg_candle_altar_1798710787387.jpg';
import nightHorizon from '../../assets/images/pinchas_bg_night_horizon_1798710787671.jpg';
import { SlideBackground } from '../slideBackgrounds';

export const PINCHAS_IMAGES = {
  heroConsolation,
  jerusalemDusk,
  oliveStone,
  mistDawn,
  candleAltar,
  nightHorizon,
} as const;

const PINCHAS_SLIDE_BG_MAP: Record<number, SlideBackground> = {
  1: { src: heroConsolation, positionClass: 'object-center', label: 'חלון אבן ירושלמי ונר שמן לעת ערב', isBright: false },
  2: { src: jerusalemDusk, positionClass: 'object-center', label: 'חצרות ירושלים וקשתות אבן בשעת דמדומים', isBright: false },
  3: { src: jerusalemDusk, positionClass: 'object-left', label: 'אופק ירושלים לעת ערב', isBright: false },
  4: { src: jerusalemDusk, positionClass: 'object-right', label: 'קמרון אבן וצל עמוק', isBright: false },
  5: { src: heroConsolation, positionClass: 'object-top', label: 'אור נר דולק בחדר הלימוד', isBright: false },
  6: { src: jerusalemDusk, positionClass: 'object-[center_35%]', label: 'אבלי ציון וירושלים', isBright: false },
  7: { src: oliveStone, positionClass: 'object-center', label: 'שורשי זית עתיקים בסלע יהודה', isBright: false },
  8: { src: oliveStone, positionClass: 'object-left', label: 'טרסות אבן וענפי זית', isBright: false },
  9: { src: jerusalemDusk, positionClass: 'object-[left_bottom]', label: 'אבני חומה ותנחומי רבים', isBright: false },
  10: { src: nightHorizon, positionClass: 'object-center', label: 'אופק לילה שקט לפני השחר', isBright: false },
  11: { src: oliveStone, positionClass: 'object-right', label: 'גזע זית ושורש הבריאה', isBright: false },
  12: { src: oliveStone, positionClass: 'object-top', label: 'צמרת זית עתיק מול הרקיע', isBright: false },
  13: { src: candleAltar, positionClass: 'object-center', label: 'גחלים לוחשות באבן אפלה', isBright: false },
  14: { src: heroConsolation, positionClass: 'object-left', label: 'דף לימוד באפלולית הערב', isBright: false },
  15: { src: candleAltar, positionClass: 'object-left', label: 'אש ותמרת עשן במזבח האבן', isBright: false },
  16: { src: nightHorizon, positionClass: 'object-left', label: 'גבולות הצל והאור', isBright: false },
  17: { src: candleAltar, positionClass: 'object-right', label: 'גחלת בוערת בתוך החשיכה', isBright: false },
  18: { src: mistDawn, positionClass: 'object-center', label: 'שחר ראשון בערפל הרי יהודה', isBright: true },
  19: { src: oliveStone, positionClass: 'object-[center_70%]', label: 'אדמת אבן וחיי עולם', isBright: false },
  20: { src: mistDawn, positionClass: 'object-top', label: 'אור נביעה שאין לו הפסק', isBright: true },
  21: { src: mistDawn, positionClass: 'object-right', label: 'אופק בהיר של חיים', isBright: true },
  22: { src: heroConsolation, positionClass: 'object-right', label: 'שולחן ספרים ואור קבוע', isBright: false },
  23: { src: nightHorizon, positionClass: 'object-top', label: 'רקיע הלילה והפרדה בין אמת לשקר', isBright: false },
  24: { src: nightHorizon, positionClass: 'object-[right_bottom]', label: 'צללי רכסי מדבר יהודה', isBright: false },
  25: { src: candleAltar, positionClass: 'object-top', label: 'ניצוץ אש המסתכל בעיניים', isBright: false },
  26: { src: oliveStone, positionClass: 'object-[left_bottom]', label: 'שורשים עמוקים בנקודת האמת', isBright: false },
  27: { src: heroConsolation, positionClass: 'object-[center_35%]', label: 'ספר סגור באור עמום', isBright: false },
  28: { src: nightHorizon, positionClass: 'object-right', label: 'חושך שקט לפני ההבנה', isBright: false },
  29: { src: mistDawn, positionClass: 'object-left', label: 'אור מתבהר מתוך הערפל', isBright: true },
  30: { src: mistDawn, positionClass: 'object-[center_35%]', label: 'שפת אמת תיכון לעד', isBright: true },
  31: { src: jerusalemDusk, positionClass: 'object-top', label: 'קשתות ירושלים ושמי דמדומים', isBright: false },
  32: { src: candleAltar, positionClass: 'object-[left_bottom]', label: 'תמרת עשן קלה ומחשבה אחרת', isBright: false },
  33: { src: mistDawn, positionClass: 'object-[center_65%]', label: 'רכסים רחבים באור בוקר', isBright: true },
  34: { src: jerusalemDusk, positionClass: 'object-[right_bottom]', label: 'אבן עתיקה במעבר מלילה ליום', isBright: false },
  35: { src: candleAltar, positionClass: 'object-[center_30%]', label: 'להבה שקטה באפלה', isBright: false },
  36: { src: nightHorizon, positionClass: 'object-[center_30%]', label: 'סף יקיצה בין חושך לאור', isBright: false },
  37: { src: mistDawn, positionClass: 'object-[left_bottom]', label: 'אור ראשון פורץ את הערפל', isBright: true },
  38: { src: heroConsolation, positionClass: 'object-[left_bottom]', label: 'שולחן נר שמן ותנחומים', isBright: false },
  39: { src: jerusalemDusk, positionClass: 'object-[center_65%]', label: 'מעבר שקט בחצר הירושלמית', isBright: false },
  40: { src: candleAltar, positionClass: 'object-center', label: 'אש המזבח וקץ חי', isBright: false },
  41: { src: candleAltar, positionClass: 'object-[right_bottom]', label: 'אפרו של יצחק על המזבח', isBright: false },
  42: { src: mistDawn, positionClass: 'object-center', label: 'אור של לאחר התחייה', isBright: true },
  43: { src: oliveStone, positionClass: 'object-[right_bottom]', label: 'דורות הנולדים משורש יצחק', isBright: false },
  44: { src: mistDawn, positionClass: 'object-[right_bottom]', label: 'משתה גדול לזרעו של יצחק', isBright: true },
  45: { src: heroConsolation, positionClass: 'object-[center_65%]', label: 'אור שקט ושלווה של אמונה', isBright: false },
  46: { src: nightHorizon, positionClass: 'object-[left_bottom]', label: 'אופק דמדומים ופשטות הלב', isBright: false },
  47: { src: oliveStone, positionClass: 'object-[center_35%]', label: 'כוח אברהם יצחק ויעקב', isBright: false },
  48: { src: mistDawn, positionClass: 'object-top', label: 'אור קריאת שמע ומסירות נפש', isBright: true },
  49: { src: jerusalemDusk, positionClass: 'object-center', label: 'נחמת ציון וירושלים', isBright: false },
  50: { src: mistDawn, positionClass: 'object-right', label: 'אור בוקר עולה על הרי ירושלים', isBright: true },
};

export function getPinchasSlideBackground(slideId: number): SlideBackground {
  return PINCHAS_SLIDE_BG_MAP[slideId] ?? PINCHAS_SLIDE_BG_MAP[1];
}
