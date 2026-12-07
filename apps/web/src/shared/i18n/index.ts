// shared/i18n(다국어)의 공개 API입니다.

export { LocaleProvider, useLocale, useLocalePath, useMessages } from "./locale";
export { MESSAGES, type Messages } from "./messages";
export { localePath, otherLocalePath, stripLocale, yearLabel } from "./path";
