import { AdminShellLoading } from "@/components/app/shells";
import { HeadBone, LoadingPage, StatsBone, TableBone, TabsBone } from "@/components/app/Skeleton";

/** Verification queue. */
export default function Loading() {
  return (
    <AdminShellLoading>
      <LoadingPage>
        <HeadBone eyebrow sub={false} action="min(340px, 100%)" />
        <StatsBone />
        <TabsBone widths={[112, 100, 92, 72]} />
        <TableBone rows={6} />
      </LoadingPage>
    </AdminShellLoading>
  );
}
