export default function Header({ title }) {
  return (
    <header className="mb-6 rounded-md3-large bg-secondary-container p-4 text-on-secondary-container shadow-elevation-1 sm:p-6">
      <h1 className="m-0 text-title font-bold sm:text-headline">
        {title}
      </h1>
    </header>
  )
}
