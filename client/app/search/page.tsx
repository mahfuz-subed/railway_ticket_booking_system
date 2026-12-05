import { TrainSearchForm } from "@/components/site/train-search-form"
import { TrainSearchResults } from "@/components/site/train-search-results"

type SearchPageProps = {
  searchParams?: Promise<{
    origin?: string
    destination?: string
    date?: string
  }>
}

export default async function Page({ searchParams }: SearchPageProps) {
  const resolved = searchParams ? await searchParams : {}

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold text-rail-ink">Search trains</h1>
      <TrainSearchForm
        initialOrigin={resolved.origin}
        initialDestination={resolved.destination}
        initialDate={resolved.date}
      />
      <TrainSearchResults
        origin={resolved.origin}
        destination={resolved.destination}
        date={resolved.date}
      />
    </main>
  )
}
