import { VolunteerShellLoading } from "@/components/app/shells";
import { BackBone, CardBone, LoadingPage, SideBone } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <VolunteerShellLoading>
      <LoadingPage>
        <BackBone />
        <CardBone pad="lg" lines={3} />
        <SideBone
          left={
            <>
              <CardBone lines={4} />
              <CardBone lines={4} />
            </>
          }
          right={
            <>
              <CardBone lines={3} />
              <CardBone tone="flat" lines={3} />
            </>
          }
        />
      </LoadingPage>
    </VolunteerShellLoading>
  );
}
