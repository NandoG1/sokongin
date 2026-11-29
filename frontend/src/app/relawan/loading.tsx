import { VolunteerShellLoading } from "@/components/app/shells";
import { CardBone, HeadBone, LoadingPage, SideBone } from "@/components/app/Skeleton";

/** Volunteer home, and the fallback for any volunteer page without its own skeleton. */
export default function Loading() {
  return (
    <VolunteerShellLoading>
      <LoadingPage>
        <HeadBone />
        <CardBone tone="flat" lines={2} />
        <SideBone
          left={
            <>
              <CardBone lines={4} />
              <CardBone lines={4} />
            </>
          }
          right={<CardBone lines={5} />}
        />
      </LoadingPage>
    </VolunteerShellLoading>
  );
}
