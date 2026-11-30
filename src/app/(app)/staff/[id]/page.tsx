import { EmployeeProgressPage } from "@/components/features/staffProgress/EmployeeProgressPage";

type EmployeePageProps = { params: Promise<{ id: string }> };

/**
 * One employee's page under Employees, `/staff/<id>`, on its Progress tab (issue 84). An old
 * `?tab=wfh` link (Work From Home, removed by ADR 0028) opens Progress too.
 */
export default async function EmployeePage({ params }: EmployeePageProps) {
  const { id } = await params;
  return <EmployeeProgressPage idText={id} />;
}
