import { UmkmShellLoading } from "@/components/app/shells";
import { LoadingPage, ProjectHeadBones, RowBone } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <UmkmShellLoading>
      <LoadingPage>
        <ProjectHeadBones sub={false} />
        <RowBone pills={1} />
        <RowBone pills={1} />
        <RowBone pills={1} />
      </LoadingPage>
    </UmkmShellLoading>
  );
}
