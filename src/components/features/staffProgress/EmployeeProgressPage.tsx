"use client";

import Link from "next/link";

import { useCurrentStaff } from "@/components/features/shell/useCurrentStaff";
import { Avatar } from "@/components/ui/Avatar";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { Icon } from "@/components/ui/Icon";
import { Panel } from "@/components/ui/Panel";
import { Tabs } from "@/components/ui/Tabs";
import { LABELS, MESSAGES } from "@/constants/messages";
import { Role, ROLE_LABELS } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { PROGRESS_TEXT } from "@/constants/staffProgress";
import type { StaffProgress } from "@/lib/api";
import { parseRecordId, type RecordId } from "@/lib/recordId";

import { ProgressBody } from "./ProgressBody";
import { useProgressPeriod } from "./useProgressPeriod";
import { useStaffProgress } from "./useStaffProgress";

const PROGRESS_TAB = { id: "progress", label: PROGRESS_TEXT.tab };
const TABS = [PROGRESS_TAB];

const BACK = (
  <Link
    href={ROUTES.staff}
    className="text-secondary text-ink-2 min-h-control inline-flex items-center gap-1.5 self-start"
  >
    <Icon name="left" />
    {PROGRESS_TEXT.allEmployees}
  </Link>
);

type EmployeeProgressPageProps = { idText: string };

/**
 * One employee's page under Employees, `/staff/<id>`, for Admins (spec 125, 133; issue 84): who
 * they are and their Progress tab.
 */
export function EmployeeProgressPage({ idText }: EmployeeProgressPageProps) {
  const { staff } = useCurrentStaff();
  const staffId = parseRecordId(idText);
  if (staff.role !== Role.Admin) return <NotAvailable />;
  if (staffId === null) return <NotFound />;
  return <EmployeePage key={staffId} staffId={staffId} />;
}

function EmployeePage({ staffId }: { staffId: RecordId }) {
  const choice = useProgressPeriod();
  const { state, staff } = useStaffProgress(staffId, choice.range);
  if (state.status === "missing") return <NotFound />;
  if (state.status === "forbidden") return <NotAvailable />;
  return (
    <div className="grid gap-8">
      <div className="grid min-w-0 gap-2">
        {BACK}
        {staff !== null && <Person staff={staff} />}
      </div>
      <Tabs label={PROGRESS_TEXT.tabs} tabs={TABS} selected={PROGRESS_TAB.id} onSelect={noOtherTab}>
        <ProgressBody
          state={state}
          {...choice}
          listTitle={PROGRESS_TEXT.whatTheyDid}
          canOpenStudents
        />
      </Tabs>
    </div>
  );
}

/** Progress is the only tab, so choosing it changes nothing. */
const noOtherTab = (): undefined => undefined;

function Person({ staff }: { staff: StaffProgress["staff"] }) {
  return (
    <div className="flex min-w-0 items-center gap-4">
      <Avatar name={staff.name} size="lg" />
      <div className="grid min-w-0 gap-1">
        <h1 className="text-page-title-sm wide:text-page-title break-words">{staff.name}</h1>
        <p className="text-secondary text-ink-2 flex flex-wrap gap-x-4 gap-y-1">
          {staff.jobTitle !== "" && <span className="break-words">{staff.jobTitle}</span>}
          <span>{ROLE_LABELS[staff.role]}</span>
          {staff.mobile !== "" && <span className="tabular-nums">{staff.mobile}</span>}
          {staff.status === "deactivated" && <span>{LABELS.hasLeft}</span>}
        </p>
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <Panel>
      <EmptyState
        action={<ButtonLink href={ROUTES.staff}>{PROGRESS_TEXT.allEmployees}</ButtonLink>}
      >
        {PROGRESS_TEXT.notFound}
      </EmptyState>
    </Panel>
  );
}

function NotAvailable() {
  return (
    <Panel>
      <EmptyState action={<ButtonLink href={ROUTES.home}>{LABELS.goHome}</ButtonLink>}>
        {MESSAGES.notAvailable}
      </EmptyState>
    </Panel>
  );
}
