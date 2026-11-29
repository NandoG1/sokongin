import { VolunteerShellLoading } from "@/components/app/shells";
import { HeadBone, LoadingPage, RowBone } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <VolunteerShellLoading>
      <LoadingPage width="mid">
        <HeadBone />
        <RowBone pills={2} />
        <RowBone pills={2} />
        <RowBone pills={2} />
        <RowBone pills={2} />
      </LoadingPage>
    </VolunteerShellLoading>
  );
}
