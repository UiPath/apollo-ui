import { act, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_MAIL_TEMPLATES } from "./mail-templates";
import { useMailTemplates, useSaveMailTemplates } from "./use-mail-templates";
import {
  FOLDER_KEY,
  failRefetch,
  INSERTED_RECORD_ID,
  recordWrites,
  renderHookWithProviders,
  serveRecords,
} from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const SETTINGS = "CommunicationSettings";
const SAVED = "Mail templates saved";
const SAVE_FAILED = "The mail templates could not be saved. Try again.";

const EDITED = {
  StatusInquiry: "Hi {{supplier_name}}, {{reply_body}}",
  VendorMasterChange: "Dear {{supplier_name}}, {{reply_body}}",
  ApprovalReminder: "Please review {{subject}}: {{message_link}}",
};

function storeValue(value: string) {
  serveRecords(SETTINGS, [
    { Id: "setting-1", Key: "MailTemplates", Value: value },
  ]);
}

async function renderTemplates() {
  const { result } = renderHookWithProviders(() => ({
    stored: useMailTemplates(),
    save: useSaveMailTemplates(),
  }));
  await waitFor(() => expect(result.current).not.toBeNull());
  return result;
}

async function stored() {
  return (await renderTemplates()).current.stored;
}

describe("useMailTemplates", () => {
  it("reads the stored templates", async () => {
    storeValue(JSON.stringify(EDITED));

    expect(await stored()).toEqual({ recordId: "setting-1", value: EDITED });
  });

  it("loads a stored template that breaks the rules as it is", async () => {
    storeValue(
      JSON.stringify({ ...EDITED, StatusInquiry: "No placeholder here" }),
    );

    expect((await stored()).value).toEqual({
      ...EDITED,
      StatusInquiry: "No placeholder here",
    });
  });

  it("falls back to the default of a workflow whose stored value is not text", async () => {
    storeValue(JSON.stringify({ ...EDITED, StatusInquiry: 42 }));

    expect((await stored()).value).toEqual({
      ...EDITED,
      StatusInquiry: DEFAULT_MAIL_TEMPLATES.StatusInquiry,
    });
  });

  it("uses the defaults when the value is not JSON", async () => {
    storeValue("{not json");

    expect((await stored()).value).toEqual(DEFAULT_MAIL_TEMPLATES);
  });

  it("uses the defaults when there is no row", async () => {
    serveRecords(SETTINGS, []);

    expect(await stored()).toEqual({
      value: DEFAULT_MAIL_TEMPLATES,
    });
  });

  it("updates the stored row", async () => {
    storeValue(JSON.stringify(DEFAULT_MAIL_TEMPLATES));
    const writes = recordWrites();
    const result = await renderTemplates();

    act(() =>
      result.current.save.mutate({ recordId: "setting-1", value: EDITED }),
    );

    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(writes).toEqual([
      {
        entity: SETTINGS,
        recordId: "setting-1",
        folderKey: FOLDER_KEY,
        fields: { Id: "setting-1", Value: JSON.stringify(EDITED) },
      },
    ]);
  });

  it("inserts the row when the deploy has not seeded it", async () => {
    serveRecords(SETTINGS, []);
    const writes = recordWrites();
    const result = await renderTemplates();

    act(() => result.current.save.mutate({ value: EDITED }));

    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(writes).toEqual([
      {
        entity: SETTINGS,
        recordId: null,
        folderKey: FOLDER_KEY,
        fields: { Key: "MailTemplates", Value: JSON.stringify(EDITED) },
      },
    ]);
  });

  it("updates the inserted row when the refetch has not returned it yet", async () => {
    serveRecords(SETTINGS, []);
    const writes = recordWrites();
    const result = await renderTemplates();

    act(() => result.current.save.mutate({ value: EDITED }));
    expect(await screen.findByText(SAVED)).toBeTruthy();
    act(() => result.current.save.mutate({ value: EDITED }));
    await waitFor(() => expect(screen.getAllByText(SAVED)).toHaveLength(2));

    expect(writes).toEqual([
      {
        entity: SETTINGS,
        recordId: null,
        folderKey: FOLDER_KEY,
        fields: { Key: "MailTemplates", Value: JSON.stringify(EDITED) },
      },
      {
        entity: SETTINGS,
        recordId: INSERTED_RECORD_ID,
        folderKey: FOLDER_KEY,
        fields: { Value: JSON.stringify(EDITED) },
      },
    ]);
  });

  it("counts an insert as saved when the refetch after it fails", async () => {
    serveRecords(SETTINGS, []);
    recordWrites();
    const result = await renderTemplates();
    failRefetch(SETTINGS);

    act(() => result.current.save.mutate({ value: EDITED }));

    expect(await screen.findByText(SAVED)).toBeTruthy();
    expect(screen.queryByText(SAVE_FAILED)).toBeNull();
  });

  it("tells the user when saving fails", async () => {
    storeValue(JSON.stringify(DEFAULT_MAIL_TEMPLATES));
    recordWrites({ status: 403 });
    const result = await renderTemplates();

    act(() =>
      result.current.save.mutate({ recordId: "setting-1", value: EDITED }),
    );

    expect(await screen.findByText(SAVE_FAILED)).toBeTruthy();
    expect(screen.queryByText(SAVED)).toBeNull();
  });
});
