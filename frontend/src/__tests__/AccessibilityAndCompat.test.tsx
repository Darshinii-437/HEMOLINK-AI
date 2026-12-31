import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BloodGroupCompatibilityCard } from "../components/common/BloodGroupCompatibilityCard";
import { EmergencyHelplineStrip } from "../components/common/EmergencyHelplineStrip";
import { I18nProvider } from "../i18n/I18nContext";

describe("BloodGroupCompatibilityCard & EmergencyHelplineStrip", () => {
  it("shows ABO/Rh educational compatibility and mandatory cross-match disclaimer", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <BloodGroupCompatibilityCard />
      </I18nProvider>
    );

    expect(screen.getByText(/never use for transfusion decisions/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "O-" }));
    expect(screen.getByText(/Universal RBC Donor/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "AB+" }));
    expect(screen.getByText(/Universal RBC Recipient/i)).toBeInTheDocument();
  });

  it("renders one-tap tel: emergency helplines and e-RaktKosh portal link", () => {
    render(
      <I18nProvider>
        <EmergencyHelplineStrip />
      </I18nProvider>
    );

    expect(screen.getByRole("link", { name: /108 Ambulance/i })).toHaveAttribute("href", "tel:108");
    expect(screen.getByRole("link", { name: /104 Health Info/i })).toHaveAttribute("href", "tel:104");
    expect(screen.getByRole("link", { name: /112 Emergency/i })).toHaveAttribute("href", "tel:112");
    expect(screen.getByRole("link", { name: /e-RaktKosh Portal/i })).toHaveAttribute(
      "href",
      "https://eraktkosh.mohfw.gov.in/"
    );
  });
});
