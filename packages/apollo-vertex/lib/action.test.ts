import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { beforeAll, describe, expect, it } from "vitest";

const LIB_DIR = path.dirname(fileURLToPath(import.meta.url));
const APP_FILE = path.join(LIB_DIR, "__app__.ts");

// TypeScript passes "/" paths to the host, also on Windows
const isAppFile = (file: string) => path.resolve(file) === APP_FILE;

const REGISTER_AUGMENTATION = `
declare module "./action" {
  interface Register {
    telemetryName: "supplier_comms_reply" | "supplier_comms_mark_solved";
  }
}
`;

const COMPILER_OPTIONS: ts.CompilerOptions = {
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  types: [],
};

// Parsing the lib and React declarations dominates each run, and CI coverage
// workers are slow enough for it to hit the default test timeout.
const diskHost = ts.createCompilerHost(COMPILER_OPTIONS);
const sourceFileCache = new Map<string, ts.SourceFile | undefined>();

function getTypeErrors(source: string): string[] {
  const host: ts.CompilerHost = {
    ...diskHost,
    readFile: (file) => (isAppFile(file) ? source : diskHost.readFile(file)),
    fileExists: (file) => isAppFile(file) || diskHost.fileExists(file),
    getSourceFile: (file, version, ...rest) => {
      if (isAppFile(file)) {
        return ts.createSourceFile(file, source, version);
      }
      if (!sourceFileCache.has(file)) {
        sourceFileCache.set(
          file,
          diskHost.getSourceFile(file, version, ...rest),
        );
      }
      return sourceFileCache.get(file);
    },
  };

  const program = ts.createProgram([APP_FILE], COMPILER_OPTIONS, host);
  return ts
    .getPreEmitDiagnostics(program, program.getSourceFile(APP_FILE))
    .map((diagnostic) =>
      ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
    );
}

beforeAll(() => {
  getTypeErrors(`import type { Action } from "./action";`);
}, 30_000);

describe("Action telemetryName", () => {
  it("accepts any string when the app registers no names", () => {
    expect(
      getTypeErrors(`
        import type { Action } from "./action";
        declare const name: string;
        export const action: Action = { label: "Reply", onClick() {}, telemetryName: name };
      `),
    ).toEqual([]);
  });

  it("accepts a registered name", () => {
    expect(
      getTypeErrors(`
        import type { Action } from "./action";
        ${REGISTER_AUGMENTATION}
        export const action: Action = {
          label: "Reply",
          onClick() {},
          telemetryName: "supplier_comms_reply",
        };
      `),
    ).toEqual([]);
  });

  it("rejects a name the app did not register", () => {
    const errors = getTypeErrors(`
      import type { Action } from "./action";
      ${REGISTER_AUGMENTATION}
      export const action: Action = {
        label: "Reply",
        onClick() {},
        telemetryName: "supplier_comms_replyy",
      };
    `);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"supplier_comms_replyy"');
  });

  it("rejects a runtime string once the app registers names", () => {
    const errors = getTypeErrors(`
      import type { Action } from "./action";
      ${REGISTER_AUGMENTATION}
      declare const userName: string;
      export const action: Action = { label: "Reply", onClick() {}, telemetryName: userName };
    `);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Type 'string' is not assignable");
  });
});

describe("HeaderAction", () => {
  it("narrows on kind and keeps plain actions valid", () => {
    expect(
      getTypeErrors(`
        import type { Action, HeaderAction } from "./action";
        const plain: Action = { label: "Mark solved", onClick() {} };
        export const actions: HeaderAction[] = [
          plain,
          { kind: "kebab", items: [{ label: "Reply", onClick() {} }] },
        ];
        export function labels(action: HeaderAction): string[] {
          if (action.kind === "kebab") {
            return action.items.map((item) => item.label);
          }
          return [action.label];
        }
      `),
    ).toEqual([]);
  });

  it("rejects a kebab where only buttons are allowed", () => {
    const errors = getTypeErrors(`
      import type { Action } from "./action";
      export const actions: Action[] = [{ kind: "kebab", items: [] }];
    `);

    expect(errors).toHaveLength(1);
  });

  it("rejects a variant on a kebab menu item", () => {
    const errors = getTypeErrors(`
      import type { KebabAction } from "./action";
      export const kebab: KebabAction = {
        kind: "kebab",
        items: [{ label: "Reply", onClick() {}, variant: "outline" }],
      };
    `);

    expect(errors).toHaveLength(1);
  });
});
