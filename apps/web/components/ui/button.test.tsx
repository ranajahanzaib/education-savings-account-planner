// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Button } from "./button";
afterEach(cleanup);
it("renders an accessible outlined button", () => {
  render(<Button variant="outline">Cancel</Button>);
  expect(screen.getByRole("button", { name: "Cancel" }).className).toContain(
    "ghost",
  );
});
