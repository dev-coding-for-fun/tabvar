import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DisclaimerAcknowledgementProvider } from "~/contexts/DisclaimerContext";
import type { User } from "~/lib/models";
import { DisclaimerBanner } from "./DisclaimerBanner";

const userState = vi.hoisted(() => ({
  user: null as User | null,
}));

vi.mock("~/lib/hooks/useUser", () => ({
  useUser: () => userState.user,
}));

const renderBanner = () =>
  render(
    <DisclaimerAcknowledgementProvider>
      <DisclaimerBanner />
    </DisclaimerAcknowledgementProvider>
  );

describe("DisclaimerBanner (v2)", () => {
  beforeEach(() => {
    userState.user = null;
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
  });

  it("gates guest dismissal behind the acknowledgement checkbox", () => {
    renderBanner();

    const button = screen.getByRole("button", { name: "Acknowledge & Hide" });
    expect(button).toBeDisabled();

    fireEvent.click(screen.getByLabelText("I have read and understand this safety notice."));
    expect(button).toBeEnabled();
    fireEvent.click(button);

    expect(screen.queryByLabelText("Important Safety Notice")).not.toBeInTheDocument();
    expect(window.localStorage.getItem("tabvar.disclaimerAcknowledgedAt")).toEqual(expect.any(String));
  });

  it("does not server-render the guest banner before localStorage can be read", () => {
    const html = renderToString(
      <DisclaimerAcknowledgementProvider>
        <DisclaimerBanner />
      </DisclaimerAcknowledgementProvider>
    );
    expect(html).not.toContain("Important Safety Notice");
  });

  it("persists signed-in acknowledgements via /action/acknowledge-disclaimer", async () => {
    userState.user = {
      uid: "user-1",
      email: "climber@example.com",
      displayName: "Climber",
    };

    renderBanner();

    fireEvent.click(screen.getByLabelText("I have read and understand this safety notice."));
    fireEvent.click(screen.getByRole("button", { name: "Acknowledge & Hide" }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/action/acknowledge-disclaimer", {
        method: "POST",
        credentials: "same-origin",
      });
    });
  });
});
