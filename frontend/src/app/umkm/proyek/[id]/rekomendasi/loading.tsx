import { UmkmShellLoading } from "@/components/app/shells";
import { CandidateBone, LoadingPage, ProjectHeadBones } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <UmkmShellLoading>
      <LoadingPage>
        <ProjectHeadBones sub={false} />
        <CandidateBone />
        <CandidateBone />
        <CandidateBone />
      </LoadingPage>
    </UmkmShellLoading>
  );
}
