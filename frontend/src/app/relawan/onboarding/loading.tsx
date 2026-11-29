import { VolunteerShellLoading } from "@/components/app/shells";
import { CardBone, FieldsBone, HeadBone, LoadingPage, StepsBone } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <VolunteerShellLoading>
      <LoadingPage width="narrow">
        <HeadBone eyebrow />
        <StepsBone n={6} />
        <CardBone pad="lg">
          <FieldsBone n={4} />
        </CardBone>
      </LoadingPage>
    </VolunteerShellLoading>
  );
}
