import { UmkmShellLoading } from "@/components/app/shells";
import { FormPageBones } from "@/components/app/Skeleton";

export default function Loading() {
  return (
    <UmkmShellLoading>
      <FormPageBones banner fields={4} />
    </UmkmShellLoading>
  );
}
