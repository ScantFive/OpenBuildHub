export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const sec = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  const min = Math.floor(sec / 60);
  const hours = Math.floor(min / 60);
  const days = Math.floor(hours / 24);
  if (min < 1) return 'только что';
  if (hours < 1) return `${min} ${plural(min, 'минуту', 'минуты', 'минут')} назад`;
  if (days < 1) return `${hours} ${plural(hours, 'час', 'часа', 'часов')} назад`;
  if (days < 7) return `${days} ${plural(days, 'день', 'дня', 'дней')} назад`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} ${plural(weeks, 'неделю', 'недели', 'недель')} назад`;
  return new Date(iso).toLocaleDateString('ru-RU');
}

export const buildsLabel = (n: number) => `${n} ${plural(n, 'билд', 'билда', 'билдов')}`;
