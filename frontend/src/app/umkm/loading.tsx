import { UmkmShellLoading } from "@/components/app/shells";
import { CardBone, HeadBone, LoadingPage, SideBone, TimelineBone } from "@/components/app/Skeleton";

/** UMKM home, and the fallback for any UMKM page without its own skeleton. */
export default function Loading() {
  return (
    <UmkmShellLoading>
      <LoadingPage>
        <HeadBone action={170} />
        <CardBone lines={2} />
        <SideBone
          left={
            <>
              <CardBone lines={4} />
              <CardBone lines={3} />
            </>
          }
          right={
            <CardBone>
              <TimelineBone />
            </CardBone>
          }
        />
      </LoadingPage>
    </UmkmShellLoading>
  );
}
