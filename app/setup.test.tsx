import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

function Hello({ name }: { name: string }) {
  return <h1>Hello {name}</h1>;
}

describe("vitest jsdom env smoke", () => {
  it("renders with @testing-library/react in jsdom", () => {
    render(<Hello name="Affiliate" />);
    expect(screen.getByText("Hello Affiliate")).toBeInTheDocument();
  });
});
