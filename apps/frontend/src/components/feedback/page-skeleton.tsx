import { Skeleton } from '@/components/ui/skeleton';

/** Layout-matched placeholder for a page: header, toolbar and rows. Never a spinner. */
export function PageSkeleton() {
  return (
    <div className="container-page flex flex-col gap-8 py-12" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-3 border-b pb-8">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-6 w-96 max-w-full" />
      </div>
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}
