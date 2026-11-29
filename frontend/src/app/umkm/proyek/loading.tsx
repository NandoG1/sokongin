import { UmkmShellLoading } from "@/components/app/shells";
import { HeadBone, LoadingPage, RowBone } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <UmkmShellLoading>
      <LoadingPage width="mid">
        <HeadBone action={170} />
        <RowBone />
        <RowBone />
        <RowBone pills={2} />
      </LoadingPage>
    </UmkmShellLoading>
  );
}
