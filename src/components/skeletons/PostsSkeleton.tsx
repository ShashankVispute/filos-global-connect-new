import { Skeleton } from "@/components/ui/skeleton";

const PostsSkeleton = () => (
  <div className="min-h-screen bg-background">
    {/* Header */}
    <div className="px-4 py-3 flex items-center justify-between border-b border-border/30">
      <Skeleton className="h-6 w-12 rounded-md" />
      <Skeleton className="h-8 w-20 rounded-lg" />
    </div>

    {/* Masonry grid skeleton */}
    <div className="px-2 py-2 columns-2 gap-2 space-y-2">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="break-inside-avoid">
          <Skeleton
            className="w-full rounded-xl"
            style={{ height: `${[180, 240, 200, 280, 220, 160, 260, 200][i]}px` }}
          />
          <div className="px-1 py-2 space-y-1">
            <Skeleton className="h-3 w-3/4 rounded" />
            <div className="flex items-center gap-1">
              <Skeleton className="h-5 w-5 rounded-full" />
              <Skeleton className="h-3 w-16 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default PostsSkeleton;
