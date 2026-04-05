import { Skeleton } from "@/components/ui/skeleton";

const HomeSkeleton = () => (
  <div className="min-h-screen bg-background">
    {/* Header */}
    <div className="px-4 py-3 flex items-center justify-between">
      <Skeleton className="h-7 w-20 rounded-md" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-9 rounded-full" />
        <Skeleton className="h-9 w-9 rounded-full" />
      </div>
    </div>

    {/* Stories */}
    <div className="px-4 py-2 flex gap-3 overflow-hidden">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex flex-col items-center gap-1">
          <Skeleton className="w-16 h-16 rounded-full" />
          <Skeleton className="h-3 w-12 rounded" />
        </div>
      ))}
    </div>

    {/* Post cards */}
    <div className="px-4 space-y-4 mt-2">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border/30 p-3 space-y-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-1">
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="h-3 w-16 rounded" />
            </div>
          </div>
          <Skeleton className="h-48 w-full rounded-lg" />
          <div className="flex gap-4">
            <Skeleton className="h-5 w-12 rounded" />
            <Skeleton className="h-5 w-12 rounded" />
            <Skeleton className="h-5 w-12 rounded" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default HomeSkeleton;
