import { Skeleton } from "@/components/ui/skeleton";

const ProfileSkeleton = () => (
  <div className="min-h-screen bg-gradient-to-b from-purple-500 to-green-400">
    {/* Top bar */}
    <div className="px-4 pt-4 pb-2 flex items-center justify-end gap-2">
      <Skeleton className="h-9 w-9 rounded-full bg-white/20" />
      <Skeleton className="h-9 w-9 rounded-full bg-white/20" />
      <Skeleton className="h-9 w-9 rounded-full bg-white/20" />
    </div>

    {/* Name */}
    <div className="px-5 pb-1">
      <Skeleton className="h-7 w-32 bg-white/20 rounded-md mb-1" />
      <Skeleton className="h-3 w-24 bg-white/20 rounded-md" />
    </div>

    <div className="pb-24 max-w-md mx-auto px-4 space-y-3 mt-2">
      {/* Avatar + Info */}
      <div className="flex gap-3 items-start">
        <Skeleton className="w-[104px] h-[104px] rounded-2xl bg-white/20" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-16 w-full rounded-2xl bg-white/20" />
          <Skeleton className="h-8 w-full rounded-xl bg-white/20" />
        </div>
      </div>

      {/* Bio */}
      <Skeleton className="h-20 w-full rounded-2xl bg-white/20" />

      {/* Status */}
      <Skeleton className="h-14 w-full rounded-2xl bg-white/20" />

      {/* Currently */}
      <Skeleton className="h-32 w-full rounded-2xl bg-white/20" />

      {/* Tabs */}
      <div className="rounded-2xl bg-background/80 p-4 space-y-3">
        <div className="flex gap-2">
          <Skeleton className="h-8 w-16 rounded-lg" />
          <Skeleton className="h-8 w-16 rounded-lg" />
          <Skeleton className="h-8 w-20 rounded-lg" />
        </div>
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-md" />
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default ProfileSkeleton;
