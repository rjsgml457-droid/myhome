const format = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })

export const dateText = (iso) => format.format(new Date(iso))
