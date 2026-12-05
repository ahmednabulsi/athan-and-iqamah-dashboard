import { reactive } from 'vue'

/**
 * The "please silence your phone" notice shown before (and on the board, just
 * after) an iqamah. Set by the TV's setup wizard:
 *
 *   ?phone_notice=on|off     absent = each layout's own default: the Iqamah Board
 *                            shows it, the other layouts' countdowns do not
 *   ?phone_notice_text=…     the mosque's own wording; empty = the default below,
 *                            in the layout's language
 */
export const phoneNotice = reactive({ mode: null, text: '' })

const DEFAULT_TEXT = {
  en: 'Please silence your phone',
  ar: 'الرجاء إغلاق الهاتف الجوال',
}

export function setPhoneNotice (mode, text) {
  phoneNotice.mode = mode === 'on' || mode === 'off' ? mode : null
  phoneNotice.text = String(text || '').trim().slice(0, 120)
}

/** Whether a layout shows it, given that layout's default. */
export function phoneNoticeOn (layoutDefault) {
  return phoneNotice.mode ? phoneNotice.mode === 'on' : !!layoutDefault
}

export function phoneNoticeText (lang) {
  return phoneNotice.text || DEFAULT_TEXT[lang === 'ar' ? 'ar' : 'en']
}
