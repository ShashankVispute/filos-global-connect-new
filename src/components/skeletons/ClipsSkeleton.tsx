import { Skeleton } from "@/components/ui/skeleton";

const ClipsSkeleton = () => (
  <div className="fixed inset-0 bg-black flex items-center justify-center">
    <div className="relative w-full h-full">
      {/* Video area */}
      <Skeleton className="absolute inset-0 bg-zinc-800 rounded-none" />
      
      {/* Top bar */}
      <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between">
        <Skeleton className="h-7 w-16 bg-zinc-700 rounded-md" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-9 rounded-full bg-zinc-700" />
          <Skeleton className="h-9 w-9 rounded-full bg-zinc-700" />
        </div>
      </div>

      {/* Right sidebar buttons */}
      <div className="absolute right-3 bottom-28 flex flex-col items-center gap-5">
        <Skeleton className="w-12 h-12 rounded-full bg-zinc-700" />
        <div className="flex flex-col items-center gap-1">
          <Skeleton className="w-12 h-12 rounded-full bg-zinc-700" />
          <Skeleton className="h-3 w-6 bg-zinc-700 rounded" />
        </div>
        <div className="flex flex-col items-center gap-1">
          <Skeleton className="w-12 h-12 rounded-full bg-zinc-700" />
          <Skeleton className="h-3 w-6 bg-zinc-700 rounded" />
        </div>
        <div className="flex flex-col items-center gap-1">
          <Skeleton className="w-12 h-12 rounded-full bg-zinc-700" />
          <Skeleton className="h-3 w-6 bg-zinc-700 rounded" />
        </div>
      </div>

      {/* Bottom caption area */}
      <div className="absolute bottom-4 left-4 right-20">
        <div className="flex items-center gap-2 mb-2">
          <Skeleton className="h-4 w-24 bg-zinc-700 rounded" />
          <Skeleton className="h-3 w-16 bg-zinc-700 rounded" />
        </div>
        <Skeleton className="h-3 w-48 bg-zinc-700 rounded mb-2" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-14 bg-zinc-700 rounded-full" />
          <Skeleton className="h-5 w-14 bg-zinc-700 rounded-full" />
        </div>
      </div>
    </div>
  </div>
);

export default ClipsSkeleton;
