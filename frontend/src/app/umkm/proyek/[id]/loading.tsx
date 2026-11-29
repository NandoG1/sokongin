import { UmkmShellLoading } from "@/components/app/shells";
import { CardBone, LoadingPage, ProjectHeadBones, SideBone, TimelineBone } from "@/components/app/Skeleton";

/** Shaped like the published summary (the "Ringkasan" tab), the state this page is opened in most. */
export default function Loading() {
  return (
    <UmkmShellLoading>
      <LoadingPage>
        <ProjectHeadBones />
        <SideBone
          left={
            <>
              <CardBone lines={4} />
              <CardBone lines={3} />
              <CardBone lines={3} />
            </>
          }
          right={
            <CardBone>
              <TimelineBone n={5} />
            </CardBone>
          }
        />
      </LoadingPage>
    </UmkmShellLoading>
  );
}
