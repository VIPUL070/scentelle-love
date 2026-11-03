import { Skeleton } from "@/components/ui/skeleton";

export default function ShopLoading() {
  return (
    <div className="container-page py-10 sm:py-14" role="status" aria-label="Loading candles">
      <Skeleton className="h-12 w-56" />
      <Skeleton className="mt-4 h-5 w-32" />
      <Skeleton className="mt-8 h-11 w-full" />

      <div className="mt-10 grid gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="hidden space-y-6 lg:block">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-28 w-full" />
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 2xl:grid-cols-4">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index}>
              <Skeleton className="aspect-[4/5] w-full" />
              <Skeleton className="mx-auto mt-4 h-5 w-2/3" />
              <Skeleton className="mx-auto mt-2 h-4 w-1/3" />
            </li>
          ))}
        </ul>
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
