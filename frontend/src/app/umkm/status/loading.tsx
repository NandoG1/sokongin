import { UmkmShellLoading } from "@/components/app/shells";
import { BannerBone, CardBone, HeadBone, LoadingPage, SideBone, TimelineBone } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <UmkmShellLoading>
      <LoadingPage width="mid">
        <HeadBone />
        <BannerBone />
        <SideBone
          left={<CardBone lines={5} />}
          right={
            <CardBone>
              <TimelineBone />
            </CardBone>
          }
        />
        <CardBone lines={2} />
      </LoadingPage>
    </UmkmShellLoading>
  );
}
