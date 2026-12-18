const amountFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 0,
})

export default function SpendCard({ category, amount, date, comment = '' }) {
  const formattedAmount = Number.isFinite(amount)
    ? amountFormatter.format(amount).replace(/\s/g, ' ') + ' ₸'
    : 'Сумма недоступна'
  const formattedDate = date.split('-').reverse().join('.')
  const visibleComment = comment.trim()

  return (
    <article className="h-full rounded-md3-large bg-surface p-4 text-on-surface shadow-elevation-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="m-0 text-title font-bold wrap-anywhere">{category}</h2>
        <p className="m-0 text-title font-bold text-primary wrap-anywhere">{formattedAmount}</p>
      </div>
      <time className="mt-2 block text-label text-on-surface-variant" dateTime={date}>
        {formattedDate}
      </time>
      {visibleComment && <p className="mt-2 mb-0 text-body wrap-anywhere">{visibleComment}</p>}
    </article>
  )
}
