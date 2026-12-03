import {
  createCollection,
  localOnlyCollectionOptions,
} from "@tanstack/react-db";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  type RenderResult,
  render,
  renderHook,
} from "@testing-library/react";
import { createInstance } from "i18next";
import { type ReactNode, Suspense } from "react";
import { I18nextProvider, type TFunction } from "react-i18next";
import { Toaster } from "sonner";
import { afterEach, vi } from "vitest";
import { VERTEX_NAMESPACE } from "@/lib/vertex-translation";
import en from "../../locales/en.json";
import { stubResizeObserver } from "./resize-observer.stub";
import type { SupplierCommunicationsConfig } from "./config";
import { SupplierCommunicationsProvider } from "./context";

// Stands in for Data Fabric behind vs-core and the uipath-typescript SDK. A spec mocks both
// modules with `vsCoreMock` and `entitiesMock`, then serves rows and records writes like MSW would.

type Fields = Record<string, unknown>;

export interface DataFabricWrite {
  entity: string;
  recordId: string | null;
  folderKey: string | null;
  fields: Fields;
}

export const FOLDER_KEY = "comms-folder";
export const INSERTED_RECORD_ID = "inserted-1";

stubResizeObserver();

const i18n = createInstance();
void i18n.init({
  lng: "en",
  resources: { en: { [VERTEX_NAMESPACE]: en } },
  defaultNS: VERTEX_NAMESPACE,
  initAsync: false,
  interpolation: { escapeValue: false },
});

/** The English `t` of the vertex namespace, with the same key checks as the hook's. */
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
export const t = i18n.getFixedT("en", VERTEX_NAMESPACE) as unknown as TFunction;

export type PimsPart = "element-executions" | "variables" | "incidents";

export interface PimsRequest {
  instanceId: string;
  part: PimsPart;
  folderKey: string | null;
}

interface PimsCall {
  url: string;
  authorization: string | null;
}

const PIMS_READ =
  /^https:\/\/cloud\.test\/org\/tenant\/pims_\/api\/v1\/instances\/([^/]+)\/(element-executions|variables|incidents)$/u;

function isPimsPart(part: string | undefined): part is PimsPart {
  return (
    part === "element-executions" ||
    part === "variables" ||
    part === "incidents"
  );
}

/** Answers every PIMS read of a Flow instance and records the reads; `null` never answers. */
export function servePims(
  answer: (instanceId: string, part: PimsPart) => Response | null,
): PimsRequest[] {
  const requests: PimsRequest[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
    const url = input instanceof Request ? input.url : input.toString();
    const [, instanceId = "", part] = PIMS_READ.exec(url) ?? [];
    if (!isPimsPart(part)) {
      return Promise.reject(new Error(`Unexpected request to ${url}`));
    }
    const headers = new Headers(init?.headers);
    state.pimsCalls.push({ url, authorization: headers.get("Authorization") });
    requests.push({
      instanceId,
      part,
      folderKey: headers.get("x-uipath-folderkey"),
    });
    const response = answer(instanceId, part);
    if (response) return Promise.resolve(response);
    return new Promise((_, reject) => {
      const signal = init?.signal;
      const abort = () => reject(new Error(`The read of ${url} was aborted`));
      if (signal?.aborted) abort();
      signal?.addEventListener("abort", abort);
    });
  });
  return requests;
}

/** The URL and the Authorization header of each PIMS read. */
export const pimsCalls = (): readonly PimsCall[] => state.pimsCalls;

interface WriteMode {
  status: number;
  pending: boolean;
  insertedIds: Readonly<Record<string, string>>;
}

const state = {
  rows: new Map<string, readonly Fields[]>(),
  records: new Map<string, Fields>(),
  failingRefetches: new Set<string>(),
  writes: [] as DataFabricWrite[],
  mode: { status: 200, pending: false, insertedIds: {} } as WriteMode,
  solution: null as object | null,
  pimsCalls: [] as PimsCall[],
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  state.pimsCalls = [];
  state.rows.clear();
  state.records.clear();
  state.failingRefetches.clear();
  state.writes = [];
  state.mode = { status: 200, pending: false, insertedIds: {} };
  state.solution = null;
});

/** Answers the queries of one entity with these rows, as a collection loads them. */
export function serveRecords(entity: string, rows: readonly Fields[]): void {
  state.rows.set(
    entity,
    rows.map((row) => ({
      CreateTime: "2026-09-20T09:00:00Z",
      CreatedBy: "test-user",
      ...row,
    })),
  );
}

/** Answers a read of one record by its id. */
export function serveRecord(entity: string, row: Fields & { Id: string }) {
  state.records.set(`${entity}/${row.Id}`, row);
}

/** Fails every refetch of the entity's collection from now on. */
export function failRefetch(entity: string): void {
  state.failingRefetches.add(entity);
}

/** Records every insert and record update, answered with `status`, or never with `pending`. */
export function recordWrites({
  status = 200,
  pending = false,
  insertedIds = {},
}: Partial<WriteMode> = {}): DataFabricWrite[] {
  state.mode = { status, pending, insertedIds };
  return state.writes;
}

async function settle<T>(body: T): Promise<T> {
  if (state.mode.pending) await Promise.withResolvers<never>().promise;
  if (state.mode.status !== 200) {
    throw new Error(`Data Fabric answered ${state.mode.status}`);
  }
  return body;
}

function write(
  entity: string,
  recordId: string | null,
  folderKey: string | null,
  fields: Fields,
) {
  state.writes.push({ entity, recordId, folderKey, fields });
  return settle({
    ...fields,
    Id: recordId ?? state.mode.insertedIds[entity] ?? INSERTED_RECORD_ID,
  });
}

function entityCollection(entity: string) {
  const options = localOnlyCollectionOptions<Fields, string>({
    id: entity,
    getKey: (row) => String(row["Id"]),
    initialData: [...(state.rows.get(entity) ?? [])],
    // vs-core sends a collection update as a batch with the row's Id.
    onUpdate: async ({ transaction }) => {
      await Promise.all(
        transaction.mutations.map((mutation) =>
          write(entity, String(mutation.key), FOLDER_KEY, {
            Id: mutation.key,
            ...mutation.changes,
          }),
        ),
      );
    },
  });
  return createCollection({
    ...options,
    utils: {
      ...options.utils,
      refetch: () =>
        state.failingRefetches.has(entity)
          ? Promise.reject(new Error(`Refetch of ${entity} failed`))
          : Promise.resolve(),
    },
  });
}

const ENTITIES = [
  "CommunicationConversations",
  "CommunicationMessages",
  "CommunicationChangeRequests",
  "CommunicationChangeRequestItems",
  "CommunicationSettings",
];

function createSolution() {
  return {
    api: {
      sdk: {
        core: {
          config: {
            baseUrl: "https://cloud.test",
            orgName: "org",
            tenantName: "tenant",
          },
          getToken: () => "test-token",
        },
      },
      collections: {
        supplierCommunications: Object.fromEntries(
          ENTITIES.map((entity) => [entity, entityCollection(entity)]),
        ),
      },
    },
  };
}

/** Mocks `@uipath/vs-core`: `useSolution` gives collections over the served rows. */
export const vsCoreMock = {
  useSolution: () => {
    state.solution ??= createSolution();
    return state.solution;
  },
};

/** Mocks `@uipath/uipath-typescript/entities`: the SDK writes one record at a time. */
export const entitiesMock = {
  Entities: class {
    insertRecord(
      { name }: { name: string },
      fields: Fields,
      folder?: { folderKey?: string },
    ) {
      return write(name, null, folder?.folderKey ?? null, fields);
    }

    updateRecord(
      { name }: { name: string },
      id: string,
      fields: Fields,
      folder?: { folderKey?: string },
    ) {
      return write(name, id, folder?.folderKey ?? null, fields);
    }

    getRecordByName(name: string, id: string) {
      const row = state.records.get(`${name}/${id}`);
      return row
        ? Promise.resolve(row)
        : Promise.reject(new Error(`${name} ${id} not found`));
    }
  },
};

export const testQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

/** The template's providers, with a Toaster to read the toasts from. */
export function withProviders(
  config: SupplierCommunicationsConfig = {},
  queryClient = testQueryClient(),
) {
  return function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return (
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <SupplierCommunicationsProvider
            config={{ folderKey: FOLDER_KEY, ...config }}
          >
            <Toaster />
            <Suspense>{children}</Suspense>
          </SupplierCommunicationsProvider>
        </QueryClientProvider>
      </I18nextProvider>
    );
  };
}

/** Renders the hook inside the template's providers, with the host's folder. */
export function renderHookWithProviders<T>(
  hook: () => T,
  config: SupplierCommunicationsConfig = {},
) {
  return renderHook(hook, {
    wrapper: withProviders(config),
  });
}

/** Renders the component inside the template's providers, with the host's folder. */
export function renderWithProviders(
  ui: ReactNode,
  config: SupplierCommunicationsConfig = {},
): RenderResult {
  return render(ui, { wrapper: withProviders(config) });
}
