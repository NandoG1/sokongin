import { VolunteerShellLoading } from "@/components/app/shells";
import { CardBone, Lines, LoadingPage, StepsBone, TimelineBone } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <VolunteerShellLoading>
      <LoadingPage width="narrow">
        <StepsBone n={6} />
        <CardBone pad="lg">
          <Lines n={2} />
          <TimelineBone />
        </CardBone>
      </LoadingPage>
    </VolunteerShellLoading>
  );
}
