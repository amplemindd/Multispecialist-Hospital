import { PayrollSlipDetailView } from "@/features/payroll/components/PayrollSlipDetailView";

export default async function PayrollDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PayrollSlipDetailView slipId={id} />;
}
