export const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const endOfDay = (d) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };

export function startOfWeek(d) {
  const x = startOfDay(d);
  const day = (x.getDay() + 6) % 7; // lunes = inicio de semana
  x.setDate(x.getDate() - day);
  return x;
}

export function inRange(iso, from, to) {
  const t = new Date(iso).getTime();
  return t >= startOfDay(from).getTime() && t <= endOfDay(to).getTime();
}

export function filterSalesByPeriod(sales, period) {
  const now = new Date();
  switch (period.type) {
    case 'today': return sales.filter((s) => inRange(s.date, now, now));
    case 'week': { const from = startOfWeek(now); return sales.filter((s) => new Date(s.date) >= from); }
    case 'month': { const from = new Date(now.getFullYear(), now.getMonth(), 1); return sales.filter((s) => new Date(s.date) >= from); }
    case 'custom': return sales.filter((s) => inRange(s.date, period.from, period.to));
    default: return sales; // 'all'
  }
}

function periodSpanDays(period) {
  if (period.type === 'today') return 1;
  if (period.type === 'week') return 7;
  if (period.type === 'month') return 31;
  if (period.type === 'custom')
    return Math.max(1, Math.round((endOfDay(period.to) - startOfDay(period.from)) / 86400000));
  return 365;
}

// Agrupa ventas por día (periodos cortos) o por semana (periodos largos)
export function groupSales(sales, period) {
  const byWeek = periodSpanDays(period) > 45;
  const map = new Map();
  sales.forEach((s) => {
    const d = new Date(s.date);
    const key = byWeek ? startOfWeek(d).getTime() : startOfDay(d).getTime();
    map.set(key, (map.get(key) || 0) + s.total);
  });
  const data = [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([k, total]) => ({
      label: new Date(k).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }),
      total: Math.round(total * 100) / 100,
    }));
  return { data, byWeek };
}