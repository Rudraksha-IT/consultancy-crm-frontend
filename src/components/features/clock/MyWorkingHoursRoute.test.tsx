import { uid } from "@/test/ids";
import { render, screen } from "@testing-library/react";

import { StaffContextContext } from "@/components/features/shell/staffContext";
import { ToastProvider } from "@/components/ui/ToastProvider";
import type { StaffContext } from "@/lib/api";
import { backend, on } from "@/test/backend";
import { consultancySummary } from "@/test/consultancy";

import { novemberMonth } from "./clockFixtures";
import { MyWorkingHoursRoute } from "./MyWorkingHoursRoute";

const navigation = vi.hoisted(() => ({ search: new URLSearchParams() }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => navigation.search,
}));

const COUNSELLOR: StaffContext = {
  staff: { id: uid(3), name: "Bikash Thapa", email: "bikash@acme.test", role: "counsellor" },
  consultancy: consultancySummary(),
  modules: ["students", "clock_in"],
  dateDisplay: "AD",
  colourMode: "light",
  supportAccess: null,
};

function renderRoute() {
  backend(
    on("GET", "/api/clock/month/?month=2026-11", novemberMonth()),
    on("GET", "/api/clock/holidays/", { holidays: [] }),
  );
  render(
    <StaffContextContext value={COUNSELLOR}>
      <ToastProvider>
        <MyWorkingHoursRoute />
      </ToastProvider>
    </StaffContextContext>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-05T05:15:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("MyWorkingHoursRoute", () => {
  it("opens my hours at /clock", async () => {
    navigation.search = new URLSearchParams();

    renderRoute();

    expect(
      await screen.findByRole("group", { name: "Clock-ins, November 2026" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Working hours" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("opens the Holidays tab at /clock?tab=holidays", async () => {
    navigation.search = new URLSearchParams("tab=holidays");

    renderRoute();

    expect(await screen.findByRole("tab", { name: "Holidays" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("opens my hours for the removed Work From Home tab's old link, /clock?tab=wfh", async () => {
    navigation.search = new URLSearchParams("tab=wfh");

    renderRoute();

    expect(
      await screen.findByRole("group", { name: "Clock-ins, November 2026" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Working hours" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.queryByRole("tab", { name: "Work from home" })).toBeNull();
  });
});
