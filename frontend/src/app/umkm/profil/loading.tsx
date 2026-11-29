import { UmkmShellLoading } from "@/components/app/shells";
import { FormPageBones } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <UmkmShellLoading>
      <FormPageBones fields={4} />
    </UmkmShellLoading>
  );
}
