import SpendCard from './components/SpendCard.jsx'
import './App.css'

const spends = [
  {
    id: 'food',
    category: 'Еда',
    amount: 5000,
    date: '2026-12-16',
    comment: 'Продукты на неделю',
  },
  {
    id: 'taxi',
    category: 'Такси',
    amount: 2500,
    date: '2026-12-17',
    comment: 'Поездка домой',
  },
  {
    id: 'cafe',
    category: 'Кафе',
    amount: 12000,
    date: '2026-12-18',
    comment: '',
  },
  {
    id: 'pharmacy',
    category: 'Аптека',
    amount: 3000,
    date: '2026-12-18',
    comment: 'Витамины',
  },
]

function App() {
  return (
    <main className="mx-auto w-full max-w-[960px] px-4 py-4 sm:px-6 sm:py-8">
      <header className="mb-6 rounded-md3-large bg-secondary-container p-4 text-on-secondary-container shadow-elevation-1 sm:p-6">
        <h1 className="m-0 text-title font-bold sm:text-headline">
          Мои финансы на React
        </h1>
      </header>

      <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3" role="list">
        {spends.map((spend) => (
          <li key={spend.id}>
            <SpendCard
              category={spend.category}
              amount={spend.amount}
              date={spend.date}
              comment={spend.comment}
            />
          </li>
        ))}
      </ul>
    </main>
  )
}

export default App
