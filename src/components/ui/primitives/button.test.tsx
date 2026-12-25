import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlusIcon } from "@/components/ui/primitives/icons";
import { Button } from "./button";

// Sizes, padding and ink are measured in a browser by e2e/button-spec.spec.ts.
describe("button label wrapping", () => {
  it("wraps bare text so the rule can see which side the icon is on", () => {
    render(<Button><PlusIcon />Save item</Button>);
    const button = screen.getByRole("button", { name: "Save item" });
    expect(button.firstElementChild?.tagName.toLowerCase()).toBe("svg");
    expect(button.lastElementChild?.tagName.toLowerCase()).toBe("span");
    expect(button.lastElementChild?.textContent).toBe("Save item");
  });

  it("leaves element children as they are", () => {
    render(<Button><span data-testid="label">Done</span></Button>);
    expect(screen.getByTestId("label").parentElement?.tagName.toLowerCase()).toBe("button");
  });
});
