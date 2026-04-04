import { UserProfile } from '@/hooks/useUserProfile';

interface ProfileInfoCardProps {
  profile: UserProfile;
}

const ProfileInfoCard = ({ profile }: ProfileInfoCardProps) => {
  return (
    <div className="rounded-2xl bg-[hsl(280,80%,65%)] p-4 text-sm text-white">
      {profile.age && (
        <div className="flex gap-2">
          <span className="font-bold">age</span>
          <span>{profile.age}</span>
        </div>
      )}
      {profile.birthday && (
        <div className="flex gap-2">
          <span className="font-bold">birthday</span>
          <span>{profile.birthday}</span>
        </div>
      )}
      {profile.gender && (
        <div className="flex gap-2">
          <span className="font-bold">gender</span>
          <span>{profile.gender}</span>
        </div>
      )}
      {profile.relationship_status && (
        <div className="flex gap-2">
          <span className="font-bold">relationship status</span>
          <span className="tracking-widest">{profile.relationship_status}</span>
        </div>
      )}
    </div>
  );
};

export default ProfileInfoCard;
