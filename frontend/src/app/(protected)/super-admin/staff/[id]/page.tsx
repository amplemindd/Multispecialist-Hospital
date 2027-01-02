import { StaffDetailView } from "@/features/staff/components/StaffDetailView";

export default async function StaffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StaffDetailView staffId={id} />;
}
