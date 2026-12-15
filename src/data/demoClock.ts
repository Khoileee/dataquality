// Mốc thời gian của dữ liệu demo tính theo ngày mở ứng dụng,
// để lần chạy, lịch, sự cố luôn khớp với hôm nay.

const TODAY = new Date()
TODAY.setHours(0, 0, 0, 0)

const pad = (n: number) => String(n).padStart(2, '0')

function shift(daysAgo: number): Date {
  const d = new Date(TODAY)
  d.setDate(d.getDate() - daysAgo)
  return d
}

/** Thời điểm `daysAgo` ngày trước, giờ `hms` (HH:mm hoặc HH:mm:ss), dạng ISO giờ địa phương. */
export function at(daysAgo: number, hms = '00:00:00'): string {
  const d = shift(daysAgo)
  const [h = '00', m = '00', s = '00'] = hms.split(':')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(+h)}:${pad(+m)}:${pad(+s)}`
}

/** PARTITION_DATE dạng yyyyMMdd của ngày `daysAgo` ngày trước. */
export function pd(daysAgo: number): string {
  const d = shift(daysAgo)
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

/** Ngày dạng yyyy-MM-dd. */
export function day(daysAgo: number): string {
  return at(daysAgo).slice(0, 10)
}

/** Kỳ tháng dạng yyyy-MM, `monthsAgo` tháng trước. */
export function month(monthsAgo: number): string {
  const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - monthsAgo, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}
