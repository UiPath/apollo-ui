import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '@uipath/apollo-wind';
import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';
import { loadStoryDocumentViewer } from './__fixtures__/storyDocumentViewer';
import { storyPdf } from './__fixtures__/storyPdf';
import { DocumentCitationsViewer } from './DocumentCitationsViewer';
import type {
  Citation,
  CitationDocument,
  DocumentCitationsViewerProps,
  DocumentCitationsViewerTheme,
} from './DocumentCitationsViewer.types';

const VIEWER_THEMES: readonly string[] = [
  'light',
  'dark',
  'light-hc',
  'dark-hc',
  'future-light',
  'future-dark',
] satisfies DocumentCitationsViewerTheme[];

/** The Storybook theme as the DU viewer takes it; the Wind-only demo themes have no DU theme. */
const viewerThemeOf = (storybookTheme: string | undefined): DocumentCitationsViewerTheme => {
  if (storybookTheme === undefined) return 'future-dark';
  if (VIEWER_THEMES.includes(storybookTheme)) return storybookTheme as DocumentCitationsViewerTheme;
  return storybookTheme === 'wireframe' ? 'light' : 'dark';
};

const ViewerThemeContext = createContext<DocumentCitationsViewerTheme>('future-dark');

const documentOf = (
  id: string,
  name: string,
  pageCount: number,
  load?: () => Promise<Blob>
): CitationDocument => ({
  id,
  name,
  format: { kind: 'pdf', scale: 1000 },
  contentKey: id,
  load:
    load ??
    (() => new Promise((resolve) => setTimeout(() => resolve(storyPdf(name, pageCount)), 400))),
});

const citationOf = (id: string, documentId: string, page: number, top: number): Citation => ({
  id,
  documentId,
  anchor: { kind: 'pageRegions', page, regions: [{ top, left: 100, width: 800, height: 60 }] },
});

const DOCUMENTS = [
  documentOf('policy', 'Lending policy 2026.pdf', 6),
  documentOf('rates', 'Rate sheet.pdf', 4),
];

const CITATIONS: Citation[] = [
  citationOf('age-1', 'policy', 1, 200),
  citationOf('age-2', 'policy', 3, 600),
  citationOf('age-3', 'rates', 2, 120),
  citationOf('income-1', 'policy', 2, 400),
  citationOf('unnamed-1', 'policy', 4, 300),
  citationOf('unnamed-2', 'rates', 1, 500),
  citationOf('unnamed-single', 'policy', 5, 250),
  citationOf('linked-1', 'rates', 3, 350),
  { id: 'page-1', documentId: 'policy', anchor: { kind: 'page', page: 5 } },
  { id: 'page-2', documentId: 'rates', anchor: { kind: 'page', page: 4 } },
];

interface StorySource {
  /** The story's button text. */
  name: string;
  label?: ReactNode;
  citationIds: string[];
}

const AGE: StorySource = {
  name: 'Rule 1: Minors',
  label: 'Rule 1: Minors',
  citationIds: ['age-1', 'age-2', 'age-3'],
};
const PAGE_ONLY: StorySource = {
  name: 'Rule 6: page citations only',
  label: 'Rule 6: Grace period',
  citationIds: ['page-1', 'page-2'],
};
const UNNAMED: StorySource = { name: 'Rule 3, no label', citationIds: ['unnamed-1', 'unnamed-2'] };

const SOURCES: Record<string, StorySource> = {
  'age-1': AGE,
  'age-2': AGE,
  'age-3': AGE,
  'income-1': {
    name: 'Rule 2: Low income',
    label: 'Rule 2: Low income',
    citationIds: ['income-1'],
  },
  'unnamed-1': UNNAMED,
  'unnamed-2': UNNAMED,
  'unnamed-single': { name: 'Rule 4, no label, one citation', citationIds: ['unnamed-single'] },
  'page-1': PAGE_ONLY,
  'page-2': PAGE_ONLY,
  'linked-1': {
    name: 'Rule 5, link label',
    label: (
      <a className="underline" href="#rule-5">
        Rule 5: Late payment
      </a>
    ),
    citationIds: ['linked-1'],
  },
};

/** Which of the viewer's optional actions the story host passes. */
interface ActionArgs {
  back: boolean;
  close: boolean;
  openDocument: boolean;
  addDocument: boolean;
  clearCitation: boolean;
}

type HostProps = Pick<DocumentCitationsViewerProps, 'documents' | 'citations' | 'loadViewer'> &
  ActionArgs & { initialCitationId?: string | null };

const ViewerHost = ({
  documents,
  citations,
  loadViewer,
  initialCitationId = 'age-1',
  back,
  close,
  openDocument,
  addDocument,
  clearCitation,
}: HostProps) => {
  const theme = useContext(ViewerThemeContext);
  const [selectedCitationId, setSelectedCitationId] = useState<string | null>(initialCitationId);
  const [openRequest, setOpenRequest] = useState(0);
  const [open, setOpen] = useState(true);
  const [lastAction, setLastAction] = useState('none');
  const select = (citationId: string) => {
    setSelectedCitationId(citationId);
    setOpenRequest((request) => request + 1);
    setOpen(true);
  };
  const hide = (action: string) => {
    setOpen(false);
    setLastAction(action);
  };
  const selectedSource = selectedCitationId ? SOURCES[selectedCitationId] : undefined;
  return (
    <div className="flex h-[640px] w-[520px] flex-col gap-2">
      <div className="flex flex-wrap gap-1 text-xs">
        {Object.entries(SOURCES).map(([citationId, source]) => (
          <Button key={citationId} variant="outline" size="sm" onClick={() => select(citationId)}>
            {source.name} ({citationId})
          </Button>
        ))}
      </div>
      <p className="text-xs text-foreground-de-emp" data-testid="story-last-action">
        Last action: {lastAction}
      </p>
      <div className="min-h-0 flex-1 border border-border-de-emp">
        {open ? (
          <DocumentCitationsViewer
            documents={documents}
            citations={citations}
            selectedCitationId={selectedCitationId}
            openRequest={openRequest}
            onCitationSelect={select}
            selectedSource={selectedSource}
            onCitationStep={select}
            loadViewer={loadViewer}
            theme={theme}
            language="en"
            onBack={back ? () => hide('back') : undefined}
            onClose={close ? () => hide('close') : undefined}
            onOpenDocument={
              openDocument ? (documentId) => setLastAction(`open ${documentId}`) : undefined
            }
            onAddDocument={addDocument ? () => setLastAction('add document') : undefined}
            onCitationClear={
              clearCitation
                ? () => {
                    setSelectedCitationId(null);
                    setLastAction('clear citation');
                  }
                : undefined
            }
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
              Open the viewer again
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

const meta: Meta<ActionArgs> = {
  title: 'Document Citations',
  parameters: { layout: 'padded' },
  args: { back: false, close: true, openDocument: true, addDocument: true, clearCitation: true },
  decorators: [
    (Story, { globals }) => (
      <ViewerThemeContext.Provider value={viewerThemeOf(globals.theme)}>
        <Story />
      </ViewerThemeContext.Provider>
    ),
  ],
};
export default meta;

export const Default: StoryObj<ActionArgs> = {
  render: (args) => (
    <ViewerHost
      {...args}
      documents={DOCUMENTS}
      citations={CITATIONS}
      loadViewer={loadStoryDocumentViewer}
    />
  ),
};

/** The viewer covers what opened it, so the host passes a back button instead of a close button. */
export const Covering: StoryObj<ActionArgs> = {
  ...Default,
  args: { back: true, close: false },
};

const FailingFirstViewerLoad = (args: ActionArgs) => {
  const loadViewer = useMemo(() => {
    let attempts = 0;
    return () => {
      attempts += 1;
      return attempts === 1
        ? Promise.reject(new Error('The viewer scripts were blocked.'))
        : loadStoryDocumentViewer();
    };
  }, []);
  return (
    <ViewerHost {...args} documents={DOCUMENTS} citations={CITATIONS} loadViewer={loadViewer} />
  );
};

/** The first viewer load fails. Reload loads it again. */
export const ViewerLoadFails: StoryObj<ActionArgs> = {
  render: (args) => <FailingFirstViewerLoad {...args} />,
};

/** The cited document cannot be read. Reload reads it again, and fails again. */
export const DocumentLoadFails: StoryObj<ActionArgs> = {
  render: (args) => (
    <ViewerHost
      {...args}
      documents={[
        documentOf(
          'policy',
          'Lending policy 2026.pdf',
          6,
          () =>
            new Promise((_resolve, reject) =>
              setTimeout(() => reject(new Error('403 Forbidden')), 400)
            )
        ),
      ]}
      citations={CITATIONS.filter(({ documentId }) => documentId === 'policy')}
      loadViewer={loadStoryDocumentViewer}
    />
  ),
};

export const NoDocuments: StoryObj<ActionArgs> = {
  render: (args) => (
    <ViewerHost
      {...args}
      documents={[]}
      citations={[]}
      loadViewer={loadStoryDocumentViewer}
      initialCitationId={null}
    />
  ),
};
