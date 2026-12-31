import heroParchment from '../../assets/images/shemot5760_hero_parchment_1798719184215.jpg';
import clayBricks from '../../assets/images/shemot5760_bg_clay_bricks_1798719185086.jpg';
import echoValley from '../../assets/images/shemot5760_bg_echo_valley_1798719185537.jpg';
import beitMidrash from '../../assets/images/shemot5760_bg_beit_midrash_1798719185919.jpg';
import springDawn from '../../assets/images/shemot5760_bg_spring_dawn_1798719186708.jpg';
import inkStone from '../../assets/images/shemot5760_bg_ink_stone_1798719186363.jpg';
import { SlideBackground } from '../slideBackgrounds';

export const SHEMOT_5760_IMAGES = {
  heroParchment,
  clayBricks,
  echoValley,
  beitMidrash,
  springDawn,
  inkStone,
} as const;

const SHEMOT_5760_SLIDE_BG_MAP: Record<number, SlideBackground> = {
  1: { src: heroParchment, positionClass: 'object-center', label: 'גוויל קלף וקסת דיו באור ערביים', isBright: false },
  2: { src: inkStone, positionClass: 'object-center', label: 'קשתות אבן עתיקות וקרן אור', isBright: false },
  3: { src: inkStone, positionClass: 'object-left', label: 'שכינה בגלותא עמהון', isBright: false },
  4: { src: heroParchment, positionClass: 'object-top', label: 'קלף פתוח וגלות המערכת כולה', isBright: false },
  5: { src: echoValley, positionClass: 'object-center', label: 'גלות אחר גלות באופק רחב', isBright: false },
  6: { src: inkStone, positionClass: 'object-right', label: 'ישראל אשר בך אתפאר', isBright: false },
  7: { src: heroParchment, positionClass: 'object-left', label: 'קול בלי אפשרות לחיתוך דיבור', isBright: false },
  8: { src: echoValley, positionClass: 'object-left', label: 'דיבורו של משה בגלות פרעה', isBright: false },
  9: { src: springDawn, positionClass: 'object-center', label: 'אור בהר סיני — חיבור קול בדיבור', isBright: true },
  10: { src: heroParchment, positionClass: 'object-center', label: 'הדיבור נותן צורה לכל דבר', isBright: false },
  11: { src: clayBricks, positionClass: 'object-center', label: 'חומר ובלבנים בשעת בין הערביים', isBright: false },
  12: { src: clayBricks, positionClass: 'object-left', label: 'טבעו של החומר לפרוק צורה', isBright: false },
  13: { src: clayBricks, positionClass: 'object-right', label: 'כשהצורה משועבדת לחומר', isBright: false },
  14: { src: inkStone, positionClass: 'object-[center_35%]', label: 'שיווי חומר וצורה', isBright: false },
  15: { src: heroParchment, positionClass: 'object-right', label: 'אשה זרה מול אשת חיל בספר משלי', isBright: false },
  16: { src: springDawn, positionClass: 'object-right', label: 'החומר הנקי המשמש רקע לצורה', isBright: true },
  17: { src: clayBricks, positionClass: 'object-top', label: 'חומר בחינת מעשה', isBright: false },
  18: { src: heroParchment, positionClass: 'object-[center_35%]', label: 'שחור על גבי לבן — אות ומשמעות', isBright: false },
  19: { src: clayBricks, positionClass: 'object-[left_bottom]', label: 'בפרך — בפה רך', isBright: false },
  20: { src: beitMidrash, positionClass: 'object-center', label: 'בבבל למדנו לדבר — תורה שבעל פה', isBright: false },
  21: { src: echoValley, positionClass: 'object-right', label: 'ירח טבת והצנזורה בדברי חז״ל', isBright: false },
  22: { src: echoValley, positionClass: 'object-top', label: 'קולו של בלעם מסוף העולם ועד סופו', isBright: false },
  23: { src: heroParchment, positionClass: 'object-[left_bottom]', label: 'הקטע המקורי בילקוט שמעוני', isBright: false },
  24: { src: echoValley, positionClass: 'object-[center_35%]', label: 'לא איש קל ויכזב', isBright: false },
  25: { src: inkStone, positionClass: 'object-top', label: 'אסתר — מיד כלב ומפי אריה', isBright: false },
  26: { src: echoValley, positionClass: 'object-[left_bottom]', label: 'שני המרכיבים של הגלות', isBright: false },
  27: { src: beitMidrash, positionClass: 'object-left', label: 'אנשי כנסת הגדולה וביעור יצרא דע״ז', isBright: false },
  28: { src: inkStone, positionClass: 'object-[left_bottom]', label: 'פיסוק נבואה וביעור עבודה זרה', isBright: false },
  29: { src: clayBricks, positionClass: 'object-[center_35%]', label: 'עומק המילה יצר — לעצב את העולם', isBright: false },
  30: { src: clayBricks, positionClass: 'object-[right_bottom]', label: 'תאוות קטנות מול רצון השליטה', isBright: false },
  31: { src: echoValley, positionClass: 'object-[right_bottom]', label: 'אני רוצה להיות היוצר', isBright: false },
  32: { src: inkStone, positionClass: 'object-[right_bottom]', label: 'יצרא דעבודה זרה והיתר עריות', isBright: false },
  33: { src: springDawn, positionClass: 'object-top', label: 'צלם אלוקים — האדם נברא כבורא', isBright: true },
  34: { src: beitMidrash, positionClass: 'object-right', label: 'דבקות באמת — אני ישנה ולבי ער', isBright: false },
  35: { src: clayBricks, positionClass: 'object-[center_70%]', label: 'בורות נשברים אשר לא יכילו המים', isBright: false },
  36: { src: inkStone, positionClass: 'object-center', label: 'דיבורו יתברך והנהגת העולם', isBright: false },
  37: { src: echoValley, positionClass: 'object-center', label: 'מי כמוך באלמים', isBright: false },
  38: { src: inkStone, positionClass: 'object-left', label: 'שתיקת הדיבור והסתלקות היצר', isBright: false },
  39: { src: heroParchment, positionClass: 'object-center', label: 'חידוש היצר רק מדיבורים של תורה', isBright: false },
  40: { src: clayBricks, positionClass: 'object-left', label: 'עקירת התורה ודיבור בשיבוש', isBright: false },
  41: { src: echoValley, positionClass: 'object-top', label: 'תרגום התורה ו״אנו ישראל״', isBright: false },
  42: { src: inkStone, positionClass: 'object-right', label: 'זה לעומת זה של דברי אלוקים חיים', isBright: false },
  43: { src: echoValley, positionClass: 'object-left', label: 'פרשת בלעם — נבואה מחוץ לסיני', isBright: false },
  44: { src: heroParchment, positionClass: 'object-top', label: 'בישראל לא קם ובאומות העולם קם', isBright: false },
  45: { src: springDawn, positionClass: 'object-left', label: 'גילוי מעלתם של ישראל מבחוץ', isBright: true },
  46: { src: inkStone, positionClass: 'object-[center_35%]', label: 'עדות חייבת לבוא ממישהו זר', isBright: false },
  47: { src: heroParchment, positionClass: 'object-right', label: 'משה כתב ספרו ופרשת בלעם', isBright: false },
  48: { src: springDawn, positionClass: 'object-[center_35%]', label: 'הדרך היחידה אל האמת — כלל ישראל', isBright: true },
  49: { src: echoValley, positionClass: 'object-[center_35%]', label: 'ישראל כעבודה זרה היחידה בעולם', isBright: false },
  50: { src: springDawn, positionClass: 'object-center', label: 'ומעיין מבית ה׳ יצא והשקה את נחל השיטים', isBright: true },
  51: { src: echoValley, positionClass: 'object-[left_bottom]', label: 'כולם חזרו לקללה — איגרא רמא לבירא עמיקתא', isBright: false },
  52: { src: beitMidrash, positionClass: 'object-center', label: 'חוץ מבתי כנסיות ובתי מדרשות', isBright: false },
  53: { src: beitMidrash, positionClass: 'object-top', label: 'מה טובו אוהליך יעקב', isBright: false },
  54: { src: beitMidrash, positionClass: 'object-[center_35%]', label: 'מצוות ביעור עבודה זרה ותפילה', isBright: false },
  55: { src: clayBricks, positionClass: 'object-right', label: 'זורק אבן למרקוליס', isBright: false },
  56: { src: beitMidrash, positionClass: 'object-right', label: 'תורה, עבודה וגמילות חסדים', isBright: false },
  57: { src: inkStone, positionClass: 'object-[right_bottom]', label: 'גאולה מול פדיון — רשות מול מהות', isBright: false },
  58: { src: heroParchment, positionClass: 'object-[center_65%]', label: 'ממצרים גאלתנו ומבית עבדים פדיתנו', isBright: false },
  59: { src: springDawn, positionClass: 'object-[center_65%]', label: 'כל דיבור אמת הולך מסוף העולם ועד סופו', isBright: true },
  60: { src: beitMidrash, positionClass: 'object-[left_bottom]', label: 'להשיב את הדיבורים לנקודת האמת', isBright: false },
};

export function getShemot5760SlideBackground(slideId: number): SlideBackground {
  return SHEMOT_5760_SLIDE_BG_MAP[slideId] ?? SHEMOT_5760_SLIDE_BG_MAP[1];
}
