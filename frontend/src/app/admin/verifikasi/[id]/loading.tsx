import { AdminShellLoading } from "@/components/app/shells";
import { BackBone, Bone, CardBone, HeadBone, Lines, LoadingPage, SideBone } from "@/components/app/Skeleton";

/** One submission: owner data, KTP photo, and the decision panel. */
export default function Loading() {
  return (
    <AdminShellLoading>
      <LoadingPage>
        <BackBone />
        <HeadBone eyebrow sub={false} action={110} />
        <SideBone
          left={
            <>
              <CardBone lines={6} />
              <CardBone>
                <Bone h={220} round={14} />
                <Lines n={2} />
              </CardBone>
            </>
          }
          right={
            <CardBone>
              <Lines n={4} />
              <Bone h={48} round />
              <Bone h={48} round />
            </CardBone>
          }
        />
      </LoadingPage>
    </AdminShellLoading>
  );
}
