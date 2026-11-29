import { AuthLoading } from "@/components/app/Skeleton";

/** Also covers /register/data-usaha (same large card). */
export default function Loading() {
  return <AuthLoading size="lg" fields={4} />;
}
