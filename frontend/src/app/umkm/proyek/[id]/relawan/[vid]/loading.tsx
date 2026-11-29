import { UmkmShellLoading } from "@/components/app/shells";
import { LoadingPage, VolunteerViewBones } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <UmkmShellLoading>
      <LoadingPage>
        <VolunteerViewBones ring />
      </LoadingPage>
    </UmkmShellLoading>
  );
}
