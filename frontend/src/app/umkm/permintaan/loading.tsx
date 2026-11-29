import { UmkmShellLoading } from "@/components/app/shells";
import { FormPageBones } from "@/components/app/Skeleton";
import { REQUEST_STEPS } from "@/components/match/parts";
import { Steps } from "@/components/ui/Steps";

export default function Loading() {
  return (
    <UmkmShellLoading>
      <FormPageBones steps={<Steps steps={REQUEST_STEPS} current={0} />} fields={4} textarea />
    </UmkmShellLoading>
  );
}
