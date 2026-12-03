import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { type AddressField, addressField } from "./address-field";
import { AddressInput } from "./address-input";
import { renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

function Harness({ initial }: Readonly<{ initial: string[] }>) {
  const [value, setValue] = useState<AddressField>(() => addressField(initial));
  return <AddressInput label="Cc" value={value} onChange={setValue} />;
}

function setup(initial: string[] = []) {
  renderWithProviders(<Harness initial={initial} />);
  return screen.getByRole<HTMLInputElement>("textbox", { name: "Cc" });
}

const type = (input: HTMLInputElement, text: string) => {
  fireEvent.change(input, { target: { value: input.value + text } });
};

const chips = () =>
  screen
    .queryAllByRole("button", { name: "Remove address" })
    .map((button) => button.parentElement?.textContent);

describe("AddressInput", () => {
  it("turns an address into a chip once a separator ends it", () => {
    const input = setup();

    type(input, "a@acme.test, b@acme");

    expect(chips()).toEqual(["a@acme.test"]);
    expect(input.value).toBe("b@acme");
  });

  it("turns what is typed into a chip on Enter and when the field is left", () => {
    const input = setup();

    type(input, "a@acme.test");
    fireEvent.keyDown(input, { key: "Enter" });
    type(input, "b@acme.test");
    fireEvent.blur(input);

    expect(chips()).toEqual(["a@acme.test", "b@acme.test"]);
    expect(input.value).toBe("");
  });

  it("keeps an address once, whatever its case", () => {
    const input = setup(["a@acme.test"]);

    type(input, "A@acme.test");
    fireEvent.keyDown(input, { key: "Enter" });

    expect(chips()).toEqual(["a@acme.test"]);
  });

  it("marks a chip that is not an e-mail address", () => {
    const input = setup();

    type(input, "controller");
    fireEvent.keyDown(input, { key: "Enter" });

    const [chip] = screen.getAllByRole("button", { name: "Remove address" });
    expect(chip?.parentElement?.getAttribute("aria-invalid")).toBe("true");
  });

  it("removes the last chip on Backspace in an empty field", () => {
    const input = setup(["a@acme.test", "b@acme.test"]);

    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "Backspace" });

    expect(chips()).toEqual(["a@acme.test"]);
  });

  it("lists the addresses without inputs when read-only", () => {
    renderWithProviders(
      <AddressInput label="Cc" value={addressField(["a@acme.test"])} />,
    );

    expect(screen.getByRole("list", { name: "Cc" }).textContent).toContain(
      "a@acme.test",
    );
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});
