import { UmkmShellLoading } from "@/components/app/shells";
import { Bone, CardBone, Lines, LoadingPage, TimelineBone } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <UmkmShellLoading>
      <LoadingPage width="narrow">
        <CardBone pad="lg" title={false}>
          <Bone w={56} h={56} round={16} />
          <Lines n={3} />
          <TimelineBone />
          <Bone w={200} h={48} round />
        </CardBone>
      </LoadingPage>
    </UmkmShellLoading>
  );
}
