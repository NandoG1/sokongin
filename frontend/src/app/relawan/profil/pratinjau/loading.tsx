import { VolunteerShellLoading } from "@/components/app/shells";
import { LoadingPage, VolunteerViewBones } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <VolunteerShellLoading>
      <LoadingPage>
        <VolunteerViewBones banner />
      </LoadingPage>
    </VolunteerShellLoading>
  );
}
