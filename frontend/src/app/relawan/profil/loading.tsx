import { VolunteerShellLoading } from "@/components/app/shells";
import { CardBone, HeadBone, LoadingPage, PersonBone } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <VolunteerShellLoading>
      <LoadingPage width="mid">
        <HeadBone action={150} />
        <PersonBone />
        <CardBone lines={5} />
        <CardBone lines={3} />
        <CardBone lines={3} />
      </LoadingPage>
    </VolunteerShellLoading>
  );
}
