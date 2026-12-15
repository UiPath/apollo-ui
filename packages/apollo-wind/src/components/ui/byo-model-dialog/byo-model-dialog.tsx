import {
  AlertCircle,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  KeyRound,
  TriangleAlert,
  X,
} from 'lucide-react';
import * as React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { PortalContainerOverride } from '@/components/ui/portal-container';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib';
import { type ByoModelDialogLabels, resolveByoModelDialogLabels } from './labels';
import { type ModelAlias, ModelAliasPicker } from './model-alias-picker';
import type {
  ByoConnection,
  ByoConnectionChange,
  ByoConnectionForm,
  ByoDialogContext,
  ByoEditTarget,
  ByoFailure,
  ByoFormField,
  ByoModelDialogApi,
  ByoModelToEdit,
  ByoProviderModel,
  ByoProviderModels,
  ByoSavedModel,
} from './types';

export interface ByoModelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  api: ByoModelDialogApi;
  /** Called once the model passed its test and was saved. The dialog closes itself afterwards. */
  onSaved: (model: ByoSavedModel) => Promise<void> | void;
  /** A saved model to edit. Without it the dialog adds a new model. */
  editing?: ByoEditTarget;
  labels?: Partial<ByoModelDialogLabels>;
  /** Where the dialog portals to; defaults to the nearest `PortalContainerProvider`. */
  container?: PortalContainerOverride;
}

/**
 * "Use your own model": pick a provider, reuse a saved connection or create
 * one inline from the provider's credentials, pick a model, name it or pick the
 * UiPath model it replaces, choose the API it is called through, then test and
 * add it. A saved connection can be edited in place. With `editing`, the same
 * steps start from a saved model and save the changes to it.
 * Every call goes through `api`.
 */
export function ByoModelDialog({ open, onOpenChange, ...rest }: ByoModelDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Mounted only while open, so every opening starts clean. */}
      {open && <DialogBody {...rest} onClose={() => onOpenChange(false)} />}
    </Dialog>
  );
}

/**
 * A connection secret is a provider key, not a sign-in, so browsers and password managers must not
 * offer to save it. A `type="password"` field is what they detect, so the field is a text field whose
 * characters are masked with `-webkit-text-security`, and the managers that read markup are told to skip it.
 */
const secretInputProps = {
  type: 'text',
  autoComplete: 'off',
  'data-1p-ignore': 'true',
  'data-lpignore': 'true',
  'data-bwignore': 'true',
  'data-form-type': 'other',
} as const;

const NEW = '__new__';
const NO_FORM: FormState = {
  status: 'idle',
  form: { authTypes: [], defaultAuthType: null, fields: [] },
};
const NO_MODELS: ModelsState = { status: 'idle', models: { compatible: [], incompatible: [] } };

type FormState =
  | { status: 'idle' | 'loading' | 'ok'; form: ByoConnectionForm }
  | { status: 'error'; form: ByoConnectionForm; failure: ByoFailure };
type ModelsState = {
  /** `change`: the connection needs a change the user has not agreed to yet. */
  status: 'idle' | 'checking' | 'loading' | 'ok' | 'error' | 'change';
  models: ByoProviderModels;
  /** Why the list could not be loaded, set with `error`; or why the change failed, with `change`. */
  failure?: ByoFailure;
  /** Set with `change`. */
  change?: ByoConnectionChange;
  /** Set with `error` when the connection check itself failed, so it was never cleared for use. */
  unchecked?: boolean;
};
type Attempt<T> =
  | { status: 'idle' | 'running' }
  | { status: 'ok'; value: T }
  | { status: 'error'; failure: ByoFailure };
/** What Connect did: created a connection, or updated the saved one being edited. */
interface ConnectOutcome {
  connection: ByoConnection;
  updated: boolean;
}

/** "OpenAI", or "OpenAI 2" if that one is taken. */
function defaultConnectionName(providerName: string, connections: ByoConnection[]) {
  const base = providerName;
  const taken = new Set(connections.map((c) => c.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  let n = 2;
  while (taken.has(`${base} ${n}`.toLowerCase())) n += 1;
  return `${base} ${n}`;
}

const shownFields = (form: ByoConnectionForm, authType: string | null) =>
  form.fields.filter((f) => !f.group || f.group === authType);

const defaultsOf = (form: ByoConnectionForm) =>
  Object.fromEntries(form.fields.filter((f) => f.defaultValue).map((f) => [f.key, f.defaultValue]));

interface DialogBodyProps extends Omit<ByoModelDialogProps, 'open' | 'onOpenChange'> {
  onClose: () => void;
}

function DialogBody({
  api: apiProp,
  onSaved,
  editing,
  labels: labelOverrides,
  container,
  onClose,
}: DialogBodyProps) {
  const labels = resolveByoModelDialogLabels(labelOverrides);
  // The body mounts once per opening, so its calls and the model being edited are fixed for its
  // lifetime: a host that recreates `api` while the dialog is open does not reload it.
  const [api] = React.useState(apiProp);
  const [editTarget] = React.useState(editing);

  // A provider or connection switch, or the dialog closing, bumps this; each
  // call drops its result when it changed while the call was in flight.
  const generation = React.useRef(0);
  // The connector form depends only on the provider, so it has its own counter: switching
  // connection must not drop a form that is still loading.
  const formLoad = React.useRef(0);
  // Failures that stopped a connection edit before anything was sent: Connect does not retry them.
  const stoppedEdits = React.useRef(new WeakSet<ByoFailure>());
  // The folder the form last loaded for, which Try again loads it for again.
  const formFolder = React.useRef('');
  React.useEffect(
    () => () => {
      generation.current += 1;
      formLoad.current += 1;
    },
    []
  );

  const [context, setContext] = React.useState<Attempt<ByoDialogContext>>({ status: 'running' });
  const [connections, setConnections] = React.useState<ByoConnection[]>([]);
  const [modelToEdit, setModelToEdit] = React.useState<ByoModelToEdit | null>(null);

  const [providerId, setProviderId] = React.useState('');
  const [connectionChoice, setConnectionChoice] = React.useState(NEW);
  const [connName, setConnName] = React.useState('');
  const [folderId, setFolderId] = React.useState('');
  const [formState, setFormState] = React.useState<FormState>(NO_FORM);
  const [authType, setAuthType] = React.useState<string | null>(null);
  // The authentication type of the connection being edited, whose secrets it already holds.
  const [savedAuthType, setSavedAuthType] = React.useState<string | null>(null);
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [editingConnection, setEditingConnection] = React.useState(false);
  const [loadingConnectionValues, setLoadingConnectionValues] = React.useState(false);
  const [connect, setConnect] = React.useState<Attempt<ConnectOutcome>>({ status: 'idle' });

  const [modelsState, setModelsState] = React.useState<ModelsState>(NO_MODELS);
  const [changeAgreed, setChangeAgreed] = React.useState(false);
  const [applyingChange, setApplyingChange] = React.useState(false);
  const [modelId, setModelId] = React.useState('');
  const [modelQuery, setModelQuery] = React.useState('');
  const [modelListOpen, setModelListOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  // A name of the user's own, or the UiPath model the model replaces, whose name it then takes.
  const [useAs, setUseAs] = React.useState<'own' | 'replacement'>('replacement');
  // Kept by identity: each failure the dialog shows is its own copy, so an adapter that answers
  // a retry with the same object still shows it again.
  const [dismissedFailures, setDismissedFailures] = React.useState<ByoFailure[]>([]);
  const [replaces, setReplaces] = React.useState('');
  const [apiType, setApiType] = React.useState('');
  const [test, setTest] = React.useState<Attempt<ByoSavedModel>>({ status: 'idle' });

  const ctx = context.status === 'ok' ? context.value : null;
  const providers = ctx?.providers ?? [];
  const folders = ctx?.folders ?? [];
  const folderLabel = (id: string) => folders.find((f) => f.id === id)?.label ?? id;

  const provider = providers.find((p) => p.id === providerId);
  const providerName = provider?.name ?? '';
  const providerConnections = connections.filter((c) => c.providerId === providerId);

  const form = formState.form;
  const isNew = connectionChoice === NEW;
  const connection = connections.find((c) => c.id === connectionChoice) ?? null;
  const connectOutcome = connect.status === 'ok' ? connect.value : null;
  // While its form is open, the connection is not usable yet.
  const connected = Boolean(connection) && !editingConnection;

  const loadModels = async (pid: string, conn: ByoConnection | null, gen: number) => {
    if (!conn) {
      setModelsState(NO_MODELS);
      return;
    }
    setChangeAgreed(false);
    // A check that throws has not cleared the connection either.
    let cleared = !api.checkConnection;
    try {
      if (api.checkConnection) {
        setModelsState({ ...NO_MODELS, status: 'checking' });
        const checked = await api.checkConnection(pid, conn);
        if (gen !== generation.current) return;
        if (!checked.ok) {
          setModelsState({
            ...NO_MODELS,
            status: 'error',
            failure: { ...checked.failure },
            unchecked: true,
          });
          return;
        }
        if (checked.value) {
          setModelsState({ ...NO_MODELS, status: 'change', change: checked.value });
          return;
        }
        cleared = true;
      }
      setModelsState({ ...NO_MODELS, status: 'loading' });
      const result = await api.listModels(pid, conn);
      if (gen !== generation.current) return;
      if (result.ok) {
        setModelsState({ status: 'ok', models: result.value });
      } else {
        setModelsState({ ...NO_MODELS, status: 'error', failure: { ...result.failure } });
      }
    } catch (err) {
      if (gen === generation.current) {
        setModelsState({
          ...NO_MODELS,
          status: 'error',
          failure: unexpected(err),
          ...(cleared ? {} : { unchecked: true }),
        });
      }
    }
  };

  const loadForm = async (pid: string, folder: string) => {
    formFolder.current = folder;
    formLoad.current += 1;
    const load = formLoad.current;
    setFormState({ ...NO_FORM, status: 'loading' });
    setValues({});
    try {
      const result = await api.loadForm(pid, folder || null);
      if (load !== formLoad.current) return;
      if (!result.ok) {
        setFormState({ ...NO_FORM, status: 'error', failure: result.failure });
        return;
      }
      setFormState({ status: 'ok', form: result.value });
      setAuthType(result.value.defaultAuthType);
      setValues(defaultsOf(result.value));
    } catch (err) {
      if (load === formLoad.current)
        setFormState({ ...NO_FORM, status: 'error', failure: unexpected(err) });
    }
  };

  /** Empties the credentials form back to the connector's defaults. */
  const resetFormValues = () => {
    setAuthType(form.defaultAuthType);
    setValues(defaultsOf(form));
  };

  /** Fills every step from the saved model being edited. */
  const startFromSavedModel = (
    model: ByoModelToEdit,
    loaded: ByoDialogContext,
    defaultFolder: string
  ) => {
    const gen = generation.current;
    // A connection the dialog does not list, such as one in a personal workspace, gives way to
    // the provider's first saved one, whose models are picked afresh: the same id on another
    // account can be another deployment.
    const ownConnection = loaded.connections.find((c) => c.id === model.connectionId) ?? null;
    const savedConnection =
      ownConnection ?? loaded.connections.find((c) => c.providerId === model.providerId) ?? null;
    const savedProvider = loaded.providers.find((p) => p.id === model.providerId);
    setModelToEdit(model);
    setProviderId(model.providerId);
    setConnectionChoice(savedConnection ? savedConnection.id : NEW);
    setConnName(defaultConnectionName(savedProvider?.name ?? model.providerId, loaded.connections));
    setModelId(ownConnection ? model.modelId : '');
    setName(model.replaces ? '' : model.name);
    setUseAs(model.replaces ? 'replacement' : 'own');
    setReplaces(model.replaces ?? '');
    setApiType(model.apiType ?? '');
    loadModels(model.providerId, savedConnection, gen);
    loadForm(model.providerId, savedConnection?.folderId ?? defaultFolder);
  };

  // Bumped by Try again after the context failed to load.
  const [contextAttempt, setContextAttempt] = React.useState(0);
  // Runs once per opening, and again on Try again: `api` and `editTarget` are fixed while the
  // dialog is open.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the helpers it calls are recreated on every render
  React.useEffect(() => {
    const gen = generation.current;
    setContext({ status: 'running' });
    const load = async () => {
      const contextResult = await api.loadContext();
      if (gen !== generation.current) return;
      if (!contextResult.ok) {
        setContext({ status: 'error', failure: contextResult.failure });
        return;
      }
      const loaded = contextResult.value;

      let savedModel: ByoModelToEdit | null = null;
      if (editTarget) {
        const modelResult = await api.loadModel(editTarget);
        if (gen !== generation.current) return;
        if (!modelResult.ok) {
          setContext({ status: 'error', failure: modelResult.failure });
          return;
        }
        savedModel = modelResult.value;
      }

      const defaultFolder = loaded.defaultFolderId ?? loaded.folders[0]?.id ?? '';
      setContext({ status: 'ok', value: loaded });
      setConnections(loaded.connections);
      setFolderId(defaultFolder);
      if (savedModel) startFromSavedModel(savedModel, loaded, defaultFolder);
    };
    load().catch((err: unknown) => {
      if (gen === generation.current) setContext({ status: 'error', failure: unexpected(err) });
    });
  }, [api, editTarget, contextAttempt]);

  const resetDownstream = () => {
    setModelQuery('');
    setModelListOpen(false);
    setModelId('');
    setTest({ status: 'idle' });
  };

  const chooseProvider = (id: string) => {
    if (id === providerId) return;
    generation.current += 1;
    const gen = generation.current;
    const p = providers.find((candidate) => candidate.id === id);
    const existing = connections.filter((c) => c.providerId === id);
    setProviderId(id);
    setConnectionChoice(existing[0]?.id ?? NEW);
    setConnName(defaultConnectionName(p?.name ?? id, connections));
    setMoreOpen(false);
    setEditingConnection(false);
    setConnect({ status: 'idle' });
    resetDownstream();
    setApiType('');
    loadModels(id, existing[0] ?? null, gen);
    loadForm(id, folderId);
  };

  /** Drops the provider and everything chosen after it. */
  const clearProvider = () => {
    generation.current += 1;
    formLoad.current += 1;
    setProviderId('');
    setConnectionChoice(NEW);
    setMoreOpen(false);
    setEditingConnection(false);
    setConnect({ status: 'idle' });
    resetDownstream();
    setApiType('');
    setModelsState(NO_MODELS);
    setFormState(NO_FORM);
  };

  const chooseConnection = (id: string) => {
    generation.current += 1;
    setConnectionChoice(id);
    if (id === NEW) setConnName(defaultConnectionName(providerName, connections));
    setEditingConnection(false);
    setConnect({ status: 'idle' });
    resetFormValues();
    resetDownstream();
    loadModels(providerId, connections.find((c) => c.id === id) ?? null, generation.current);
  };

  // A form not filled with the connection's settings would clear the ones it does not show
  // when saved, so the edit stops; the failure stays shown and Edit connection reads again.
  // Starting the edit dropped any model list still loading, so the list loads again.
  const failConnectionEdit = (failure: ByoFailure) => {
    setEditingConnection(false);
    resetFormValues();
    const stopped = { ...failure };
    stoppedEdits.current.add(stopped);
    setConnect({ status: 'error', failure: stopped });
    loadModels(providerId, connection, generation.current);
  };

  /** Opens the credentials form for the selected saved connection, filled with its current settings. */
  const startConnectionEdit = async () => {
    if (!connection) return;
    generation.current += 1;
    const gen = generation.current;
    setEditingConnection(true);
    setConnName(connection.name);
    setMoreOpen(false);
    setConnect({ status: 'idle' });
    setTest({ status: 'idle' });
    resetFormValues();
    setLoadingConnectionValues(true);
    try {
      const result = await api.loadConnectionValues(providerId, connection);
      if (gen !== generation.current) return;
      if (!result.ok) {
        failConnectionEdit(result.failure);
        return;
      }
      const saved = result.value.authType ?? form.defaultAuthType;
      setSavedAuthType(saved);
      setAuthType(saved);
      setValues({ ...defaultsOf(form), ...result.value.values });
    } catch (err) {
      if (gen === generation.current) failConnectionEdit(unexpected(err));
    } finally {
      if (gen === generation.current) setLoadingConnectionValues(false);
    }
  };

  /** Makes the change the user agreed to, then lists the connection's models. */
  const applyChange = async () => {
    if (!connection || !api.applyConnectionChange || modelsState.status !== 'change') return;
    const gen = generation.current;
    const pending = modelsState;
    setApplyingChange(true);
    try {
      const result = await api.applyConnectionChange(providerId, connection);
      if (gen !== generation.current) return;
      if (!result.ok) {
        setChangeAgreed(false);
        // A switch the host will never make is not offered again: the failure says what to do.
        setModelsState(
          result.failure.final
            ? { ...NO_MODELS, status: 'error', failure: { ...result.failure }, unchecked: true }
            : { ...pending, failure: { ...result.failure } }
        );
        return;
      }
      // What the host answered is the connection from now on, for Test and add too.
      const switched = result.value;
      setConnections((prev) => prev.map((c) => (c.id === switched.id ? switched : c)));
      loadModels(providerId, switched, gen);
    } catch (err) {
      if (gen === generation.current) {
        setChangeAgreed(false);
        setModelsState({ ...pending, failure: unexpected(err) });
      }
    } finally {
      // Also when the user moved on meanwhile: a switch they start next must not look busy.
      setApplyingChange(false);
    }
  };

  const cancelConnectionEdit = () => {
    generation.current += 1;
    setEditingConnection(false);
    setLoadingConnectionValues(false);
    setConnect({ status: 'idle' });
    resetFormValues();
    loadModels(providerId, connection, generation.current);
  };

  const setValue = (key: string, v: string) => {
    setValues((prev) => ({ ...prev, [key]: v }));
    if (connect.status === 'error') setConnect({ status: 'idle' });
  };

  const showConnectionForm = Boolean(provider) && (isNew || editingConnection);
  // An edited connection lives in its own folder; only a new one picks a folder.
  const formFolderId = editingConnection && connection ? connection.folderId : folderId;
  // A secret left blank keeps the connection's current value.
  // A secret the edited connection holds keeps its value when left blank; a secret of another
  // authentication type has none to keep.
  const keepsCurrentValue = (f: ByoFormField) =>
    editingConnection && f.secret && (!f.group || f.group === savedAuthType);
  const isRequired = (f: ByoFormField) => f.required && !keepsCurrentValue(f);
  const fields = shownFields(form, authType);
  const mainFields = fields.filter((f) => !f.advanced);
  const advancedFields = fields.filter((f) => f.advanced);
  const requiredFilled =
    formState.status === 'ok' &&
    fields.filter(isRequired).every((f) => (values[f.key] ?? '').trim());
  const otherConnections = editingConnection
    ? connections.filter((c) => c.id !== connection?.id)
    : connections;
  const connNameClash =
    showConnectionForm &&
    otherConnections.some((c) => c.name.toLowerCase() === connName.trim().toLowerCase());
  const keyLocked = connect.status === 'running' || loadingConnectionValues;
  const canConnect =
    showConnectionForm &&
    requiredFilled &&
    Boolean(connName.trim()) &&
    Boolean(formFolderId) &&
    !connNameClash &&
    !keyLocked;

  /** Creates the connection, or saves the changes to the one being edited. */
  const runConnect = async () => {
    if (!canConnect) return;
    const gen = generation.current;
    const existing = editingConnection && connection ? connection : undefined;
    setConnect({ status: 'running' });
    let result: Awaited<ReturnType<ByoModelDialogApi['connect']>>;
    try {
      result = await api.connect({
        providerId,
        form,
        authType,
        values,
        name: connName.trim(),
        folderId: formFolderId,
        existing,
      });
    } catch (err) {
      result = { ok: false, failure: unexpected(err) };
    }
    if (gen !== generation.current) return;
    if (!result.ok) {
      setConnect({ status: 'error', failure: { ...result.failure } });
      return;
    }

    // The connection joins (or replaces its entry in) the saved ones, so the form collapses into the dropdown.
    const saved = result.value;
    if (existing) {
      setConnections((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
    } else {
      setConnections((prev) => [...prev, saved]);
    }
    setConnectionChoice(saved.id);
    setEditingConnection(false);
    resetFormValues();
    setConnect({ status: 'ok', value: { connection: saved, updated: Boolean(existing) } });
    loadModels(providerId, saved, gen);
  };

  const pickModel = (id: string) => {
    setModelId(id);
    setTest({ status: 'idle' });
  };

  const takenNames = new Set((ctx?.takenModelNames ?? []).map((n) => n.toLowerCase()));
  // The edited model's own name is not a clash.
  if (editTarget) takenNames.delete(editTarget.name.toLowerCase());
  const reservedNames = new Set((ctx?.reservedModelNames ?? []).map((n) => n.toLowerCase()));
  const ownName = name.trim();
  let nameProblem: string | null = null;
  if (ownName && takenNames.has(ownName.toLowerCase())) nameProblem = labels.nameTaken(ownName);
  else if (ownName && reservedNames.has(ownName.toLowerCase()))
    nameProblem = labels.nameReserved(ownName);

  // The UiPath models some provider can serve, apart from those already replaced; the edited
  // model keeps its own.
  const replacementOptions = (ctx?.replaceableModels ?? []).filter(
    (m) =>
      (!m.replaced || m.name === modelToEdit?.replaces) &&
      providers.some((p) => api.apiTypes(p.id, m.name).length > 0)
  );
  const canUseOwnName = ctx?.allowsNewNames ?? false;
  const replacing = useAs === 'replacement';
  const replacement = replacementOptions.find((m) => m.name === replaces) ?? null;
  const chosenName = replacing ? (replacement?.name ?? '') : ownName;
  const nameReady = replacing ? Boolean(replacement) : Boolean(ownName) && !nameProblem;
  let alias: ModelAlias | null = null;
  if (replacing && replacement) alias = { kind: 'replacement', name: replacement.name };
  else if (!replacing && ownName) alias = { kind: 'custom', name: ownName };

  const apiTypesFor = (pid: string, a: ModelAlias | null) =>
    api.apiTypes(pid, a?.kind === 'replacement' ? a.name : null);
  // Only the providers with an API type that can serve the chosen name.
  const providerOptions = providers.filter((p) => apiTypesFor(p.id, alias).length > 0);

  const chooseAlias = (next: ModelAlias) => {
    if (next.kind === 'replacement') {
      setUseAs('replacement');
      setReplaces(next.name);
    } else {
      setUseAs('own');
      setName(next.name);
    }
    setTest({ status: 'idle' });
    if (providerId && apiTypesFor(providerId, next).length === 0) clearProvider();
  };

  const apiTypeOptions = provider && alias ? apiTypesFor(providerId, alias) : [];
  const apiTypeKey = apiTypeOptions.map((t) => t.value).join('|');
  // As in AI Trust Layer, the first API type offered is taken. With no selector, the type is
  // always derived: an edited model keeps its own whenever the current options offer it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the options are compared by their values
  React.useEffect(() => {
    const saved = modelToEdit?.apiType;
    const next =
      saved && apiTypeOptions.some((o) => o.value === saved)
        ? saved
        : (apiTypeOptions[0]?.value ?? '');
    if (apiType !== next) setApiType(next);
  }, [apiTypeKey, apiType, modelToEdit]);
  const apiTypeReady = apiTypeOptions.some((t) => t.value === apiType);

  const busy = keyLocked || test.status === 'running' || test.status === 'ok';
  const hasModel = Boolean(modelId.trim());
  // Until the check clears the connection, or while it still needs the agreed change, it is
  // not usable: neither for saving a model nor for editing the connection itself.
  const connectionCleared =
    modelsState.status !== 'checking' && modelsState.status !== 'change' && !modelsState.unchecked;
  // Each step opens only once every step before it is done, and closes again, keeping what was
  // entered in it, when one of them stops being done.
  const providerOpen = nameReady;
  const providerDone = providerOpen && Boolean(provider);
  const connectionDone = providerDone && connected && connectionCleared;
  const modelDone = connectionDone && hasModel;
  const readyToSave = modelDone && apiTypeReady;

  /** Tests the model, then adds it or saves the changes to the one being edited. */
  const runTest = async () => {
    if (!connection || !readyToSave || busy) return;
    const gen = generation.current;
    setTest({ status: 'running' });
    let result: Awaited<ReturnType<ByoModelDialogApi['testAndSave']>>;
    try {
      result = await api.testAndSave({
        providerId,
        connection,
        modelId: modelId.trim(),
        name: chosenName,
        replaces: replacing ? chosenName : null,
        apiType,
        editing: modelToEdit ?? undefined,
      });
    } catch (err) {
      result = { ok: false, failure: unexpected(err) };
    }
    const stillOpen = gen === generation.current;
    if (!result.ok) {
      if (stillOpen) setTest({ status: 'error', failure: { ...result.failure } });
      return;
    }

    // The model is saved, so the dialog's work is done: close it now rather than wait on
    // the host, whose refresh can be slow. The host hears about the model even when the
    // dialog was closed meanwhile.
    if (stillOpen) onClose();
    try {
      await onSaved(result.value);
    } catch (err) {
      // The save itself succeeded; what the host does next is the host's to report.
      console.error('ByoModelDialog: onSaved failed after the model was saved', err);
    }
  };

  const models = modelsState.models;
  const q = modelQuery.trim().toLowerCase();
  const shownCompatible = models.compatible.filter((m) => m.id.toLowerCase().includes(q));
  const shownIncompatible = models.incompatible.filter((m) => m.id.toLowerCase().includes(q));
  // A provider that lists no models gets a plain field.
  const freeTextModel =
    modelsState.status === 'ok' && models.compatible.length + models.incompatible.length === 0;

  const modelTriggerRef = React.useRef<HTMLButtonElement & HTMLInputElement>(null);
  const modelSearchRef = React.useRef<HTMLInputElement>(null);
  // After Connect, the model field is the next step; it can take focus once the models are listed.
  React.useEffect(() => {
    if (connect.status === 'ok' && modelsState.status === 'ok') modelTriggerRef.current?.focus();
  }, [connect.status, modelsState.status]);

  const fieldInput = (f: ByoFormField, main: boolean) => {
    return (
      <Field
        key={f.key}
        id={`byo-${f.key}`}
        label={f.label}
        hint={keepsCurrentValue(f) ? labels.secretKeepHint : f.hint}
        required={isRequired(f)}
      >
        {f.options?.length ? (
          <Select
            value={values[f.key] ?? ''}
            onValueChange={(v) => setValue(f.key, v)}
            disabled={keyLocked}
          >
            <SelectTrigger
              id={`byo-${f.key}`}
              className="w-full"
              aria-required={isRequired(f) || undefined}
            >
              <SelectValue placeholder={f.placeholder || undefined} />
            </SelectTrigger>
            <SelectContent container={container}>
              {f.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Input
            id={`byo-${f.key}`}
            {...(f.secret ? secretInputProps : { type: 'text', autoComplete: 'off' })}
            spellCheck={false}
            placeholder={f.placeholder}
            value={values[f.key] ?? ''}
            disabled={keyLocked}
            aria-required={isRequired(f) || undefined}
            onChange={(e) => setValue(f.key, e.target.value)}
            onKeyDown={
              main
                ? (e) => {
                    if (e.key === 'Enter') runConnect();
                  }
                : undefined
            }
            className={f.secret ? 'font-mono [-webkit-text-security:disc]' : undefined}
          />
        )}
      </Field>
    );
  };

  const modelTriggerText = (() => {
    if (!connected) return labels.modelNeedsConnection(providerName);
    if (modelsState.status === 'checking') return labels.checkingConnection;
    if (modelsState.status === 'change') return labels.modelNeedsConnection(providerName);
    if (modelsState.status === 'loading') return labels.modelsLoading(providerName);
    if (modelsState.status === 'error') return labels.modelsFailed(providerName);
    return labels.modelSelect(models.compatible.length);
  })();

  const connectMessage = (() => {
    if (!connectOutcome || editingConnection) return null;
    if (connectionChoice !== connectOutcome.connection.id) return null;
    if (connectOutcome.updated) return labels.connectionUpdated;
    return labels.connectedIn(folderLabel(connectOutcome.connection.folderId));
  })();

  const modelsFailure = modelsState.status === 'error' ? (modelsState.failure ?? null) : null;
  // The button that gets past a failed action, named so it is found without searching.
  const failureHint = (f: ByoFailure) => {
    if (f.final) return undefined;
    if (connect.status === 'error' && f === connect.failure) {
      if (stoppedEdits.current.has(f)) return undefined;
      return labels.retryConnect(editingConnection ? labels.saveConnection : labels.connect);
    }
    if (test.status === 'error' && f === test.failure) return labels.retryTest(saveLabel);
    if (modelsState.status === 'change' && f === modelsState.failure) return labels.retrySwitch;
    return undefined;
  };
  // A dismissed failure stays hidden, and does not hide one that came after it.
  const failure =
    [
      connect.status === 'error' ? connect.failure : null,
      test.status === 'error' ? test.failure : null,
      modelsState.status === 'error' || modelsState.status === 'change'
        ? (modelsState.failure ?? null)
        : null,
    ].find((f) => f && !dismissedFailures.includes(f)) ?? null;

  let aliasHint = { text: labels.nameHint, tone: 'text-foreground-muted' };
  if (replacing && replacement?.retiresOn) {
    aliasHint = { text: labels.retiresOn(replacement.retiresOn), tone: 'text-warning' };
  } else if (replacing && replacement) {
    aliasHint = { text: labels.replacementHint, tone: 'text-foreground-muted' };
  } else if (!replacing && nameProblem) {
    aliasHint = { text: nameProblem, tone: 'text-error' };
  }

  const title = editTarget ? labels.editTitle : labels.title;
  const description = editTarget ? labels.editDescription : labels.description;
  const saveLabel = editTarget ? labels.testAndSave : labels.testAndAdd;
  const saveHint = editTarget ? labels.testAndSaveHint : labels.testAndAddHint;

  return (
    <DialogContent
      container={container}
      strings={{ close: labels.close }}
      className="!flex h-[min(780px,90vh)] !max-w-[600px] flex-col gap-0 overflow-hidden p-0"
    >
      <DialogHeader className="shrink-0 px-[min(calc(var(--spacing)*6),var(--apollo-dialog-padding,calc(var(--spacing)*6)))] pt-[min(calc(var(--spacing)*6),var(--apollo-dialog-padding,calc(var(--spacing)*6)))] pb-[min(calc(var(--spacing)*4),var(--apollo-dialog-padding,calc(var(--spacing)*4)))]">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-6 overflow-y-auto overflow-x-hidden px-[min(calc(var(--spacing)*6),var(--apollo-dialog-padding,calc(var(--spacing)*6)))] pb-[min(calc(var(--spacing)*4),var(--apollo-dialog-padding,calc(var(--spacing)*4)))]">
        {context.status === 'running' && (
          <div className="flex items-center gap-2 text-xs text-foreground-muted">
            <Spinner size="sm" /> {editTarget ? labels.loadingModel : labels.loadingContext}
          </div>
        )}
        {context.status === 'error' && (
          <FailureAlert
            failure={context.failure}
            labels={labels}
            onRetry={() => setContextAttempt((n) => n + 1)}
          />
        )}

        {ctx && (
          <>
            <Step n={1} title={labels.nameStep} done={nameReady}>
              <div className="flex flex-col gap-1.5">
                <ModelAliasPicker
                  replaceable={replacementOptions}
                  allowsCustom={canUseOwnName}
                  value={alias}
                  onChange={chooseAlias}
                  disabled={busy}
                  invalid={Boolean(nameProblem) && !replacing}
                  container={container}
                  labels={labels}
                />
                <p className={cn('text-xs', aliasHint.tone)}>{aliasHint.text}</p>
              </div>
            </Step>

            <Step n={2} title={labels.providerStep} done={providerDone} disabled={!providerOpen}>
              {/* The fieldset greys the trigger out but does not stop Radix opening it on pointer down. */}
              <Select
                value={providerId}
                onValueChange={chooseProvider}
                disabled={busy || !providerOpen}
              >
                <SelectTrigger className="w-full" aria-label={labels.providerStep}>
                  <SelectValue placeholder={labels.providerPlaceholder} />
                </SelectTrigger>
                <SelectContent container={container}>
                  {providerOptions.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Step>

            <Step
              n={3}
              title={labels.connectionStep}
              done={connectionDone}
              disabled={!providerDone}
            >
              <div className="flex flex-col gap-3">
                {!provider && (
                  <Input
                    disabled
                    aria-label={labels.connectionStep}
                    placeholder={labels.connectionNeedsProvider}
                  />
                )}
                {provider && providerConnections.length > 0 && (
                  <Select
                    value={connectionChoice}
                    onValueChange={chooseConnection}
                    disabled={busy || !providerDone}
                  >
                    <SelectTrigger className="w-full" aria-label={labels.connectionStep}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent container={container}>
                      {providerConnections.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {labels.savedConnection(c.name, folderLabel(c.folderId))}
                        </SelectItem>
                      ))}
                      <SelectItem value={NEW}>{labels.newConnection}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                {connectMessage && (
                  <p className="flex items-center gap-1.5 text-xs text-success">
                    <CircleCheck size={14} className="shrink-0" />
                    {connectMessage}
                  </p>
                )}
                {connection && !editingConnection && modelsState.status === 'change' && (
                  <ConnectionChangeNotice
                    change={modelsState.change as ByoConnectionChange}
                    agreed={changeAgreed}
                    applying={applyingChange}
                    disabled={busy}
                    labels={labels}
                    onAgreedChange={setChangeAgreed}
                    onApply={applyChange}
                    onSeparate={() => chooseConnection(NEW)}
                  />
                )}
                {connection && !editingConnection && connectionCleared && (
                  <div>
                    <Button
                      variant="link"
                      size="2xs"
                      className="h-auto p-0 text-xs"
                      disabled={busy || formState.status !== 'ok'}
                      onClick={startConnectionEdit}
                    >
                      {labels.editConnection}
                    </Button>
                  </div>
                )}
                {/* Edit connection needs the form: say why it is off, and offer to load it again. */}
                {connection && !showConnectionForm && formState.status === 'error' && (
                  <FailureAlert
                    failure={formState.failure}
                    labels={labels}
                    onRetry={() => loadForm(providerId, formFolder.current)}
                  />
                )}

                {showConnectionForm && (
                  <>
                    <Group
                      icon={KeyRound}
                      title={labels.credentialsTitle(providerName)}
                      caption={labels.credentialsCaption(providerName)}
                    >
                      {formState.status === 'loading' && (
                        <div className="flex items-center gap-2 text-xs text-foreground-muted">
                          <Spinner size="sm" /> {labels.loadingForm(providerName)}
                        </div>
                      )}
                      {formState.status === 'error' && (
                        <FailureAlert
                          failure={formState.failure}
                          labels={labels}
                          onRetry={() => loadForm(providerId, formFolder.current)}
                        />
                      )}
                      {loadingConnectionValues && (
                        <div className="flex items-center gap-2 text-xs text-foreground-muted">
                          <Spinner size="sm" /> {labels.loadingConnection}
                        </div>
                      )}
                      {form.authTypes.length > 1 && (
                        <Field id="byo-auth-type" label={labels.authType}>
                          <Select
                            value={authType ?? undefined}
                            onValueChange={setAuthType}
                            disabled={keyLocked}
                          >
                            <SelectTrigger id="byo-auth-type" className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent container={container}>
                              {form.authTypes.map((t) => (
                                <SelectItem key={t.value} value={t.value}>
                                  {t.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>
                      )}
                      {mainFields.map((f) => fieldInput(f, true))}
                      {advancedFields.length > 0 && (
                        <Collapsible open={moreOpen} onOpenChange={setMoreOpen}>
                          <CollapsibleTrigger className="flex items-center gap-1 text-xs font-medium text-foreground-muted hover:text-foreground">
                            <ChevronRight
                              size={14}
                              className={cn('transition-transform', moreOpen && 'rotate-90')}
                            />
                            {labels.moreSettings(providerName)}
                            <span className="font-normal text-foreground-subtle">
                              · {labels.optional}
                            </span>
                          </CollapsibleTrigger>
                          <CollapsibleContent className="mt-3 flex flex-col gap-3">
                            {advancedFields.map((f) => fieldInput(f, false))}
                          </CollapsibleContent>
                        </Collapsible>
                      )}
                    </Group>

                    <Group
                      icon={Building2}
                      title={labels.inUiPathTitle}
                      caption={labels.inUiPathCaption(providerName)}
                    >
                      <div className="grid min-w-0 grid-cols-2 gap-3">
                        <Field id="byo-conn-name" label={labels.connectionName}>
                          <Input
                            id="byo-conn-name"
                            value={connName}
                            disabled={keyLocked}
                            onChange={(e) => setConnName(e.target.value)}
                            aria-invalid={connNameClash}
                          />
                        </Field>
                        <Field id="byo-folder" label={labels.folder}>
                          <Select
                            value={formFolderId}
                            onValueChange={setFolderId}
                            disabled={keyLocked || editingConnection}
                          >
                            <SelectTrigger id="byo-folder" className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent container={container}>
                              {folders.map((f) => (
                                <SelectItem key={f.id} value={f.id}>
                                  {f.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>
                      </div>
                      <p
                        className={cn(
                          'text-xs',
                          connNameClash ? 'text-error' : 'text-foreground-muted'
                        )}
                      >
                        {connNameClash ? labels.connectionNameTaken : labels.folderHint}
                      </p>
                    </Group>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!canConnect}
                        onClick={runConnect}
                      >
                        <ConnectButtonText
                          running={connect.status === 'running'}
                          editing={editingConnection}
                          labels={labels}
                        />
                      </Button>
                      {editingConnection && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={connect.status === 'running'}
                          onClick={cancelConnectionEdit}
                        >
                          {labels.cancelConnectionEdit}
                        </Button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </Step>

            <Step n={4} title={labels.modelStep} done={modelDone} disabled={!connectionDone}>
              {freeTextModel ? (
                <Input
                  ref={modelTriggerRef}
                  aria-label={labels.modelIdLabel}
                  placeholder={labels.modelIdPlaceholder}
                  value={modelId}
                  disabled={busy}
                  onChange={(e) => pickModel(e.target.value)}
                />
              ) : (
                <Popover
                  open={modelListOpen}
                  onOpenChange={(next) => {
                    setModelListOpen(next);
                    if (!next) setModelQuery('');
                  }}
                  modal
                >
                  <PopoverTrigger asChild>
                    <Button
                      ref={modelTriggerRef}
                      variant="outline"
                      role="combobox"
                      aria-expanded={modelListOpen}
                      aria-label={labels.modelStep}
                      disabled={!connected || busy || modelsState.status !== 'ok'}
                      className="w-full justify-between font-normal"
                    >
                      {modelId ? (
                        <span className="truncate font-mono text-xs">{modelId}</span>
                      ) : (
                        <span className="truncate text-foreground-muted">{modelTriggerText}</span>
                      )}
                      <ChevronDown className="shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    container={container}
                    align="start"
                    className="w-[var(--radix-popover-trigger-width)] overflow-hidden p-0"
                    onOpenAutoFocus={(e) => {
                      e.preventDefault();
                      modelSearchRef.current?.focus();
                    }}
                  >
                    <Command shouldFilter={false}>
                      <CommandInput
                        ref={modelSearchRef}
                        aria-label={labels.modelStep}
                        placeholder={labels.modelSearch(
                          models.compatible.length + models.incompatible.length
                        )}
                        value={modelQuery}
                        onValueChange={setModelQuery}
                      />
                      <CommandList className="max-h-[280px]">
                        <CommandEmpty>{labels.modelNoMatch(modelQuery)}</CommandEmpty>
                        {shownCompatible.length > 0 && (
                          <CommandGroup
                            heading={
                              models.incompatible.length > 0
                                ? labels.compatibleGroup(shownCompatible.length)
                                : undefined
                            }
                          >
                            {shownCompatible.map((m) => (
                              <ModelRow
                                key={m.id}
                                model={m}
                                selected={m.id === modelId}
                                onSelect={() => {
                                  pickModel(m.id);
                                  setModelListOpen(false);
                                  setModelQuery('');
                                }}
                              />
                            ))}
                          </CommandGroup>
                        )}
                        {shownIncompatible.length > 0 && (
                          <CommandGroup
                            heading={labels.incompatibleGroup(shownIncompatible.length)}
                          >
                            {shownIncompatible.map((m) => (
                              <ModelRow key={m.id} model={m} disabled />
                            ))}
                          </CommandGroup>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              )}
            </Step>
          </>
        )}
      </div>

      {failure && (
        <div className="max-h-[40%] shrink-0 overflow-y-auto border-t border-border-subtle px-[min(calc(var(--spacing)*6),var(--apollo-dialog-padding,calc(var(--spacing)*6)))] py-[min(calc(var(--spacing)*3),var(--apollo-dialog-padding,calc(var(--spacing)*3)))]">
          <FailureAlert
            failure={failure}
            labels={labels}
            onDismiss={() => setDismissedFailures((prev) => [...prev, failure])}
            // Only what the dialog loaded on its own is tried again from here: a failed Connect,
            // switch or Test and add is tried again with its own button.
            onRetry={
              failure === modelsFailure && connection && !busy
                ? () => loadModels(providerId, connection, generation.current)
                : undefined
            }
            hint={failureHint(failure)}
          />
        </div>
      )}

      <DialogFooter className="shrink-0 items-center border-t border-border-subtle px-[min(calc(var(--spacing)*6),var(--apollo-dialog-padding,calc(var(--spacing)*6)))] py-[min(calc(var(--spacing)*4),var(--apollo-dialog-padding,calc(var(--spacing)*4)))]">
        <Button variant="secondary" onClick={onClose}>
          {labels.cancel}
        </Button>
        <span title={provider ? saveHint(providerName) : undefined}>
          <Button onClick={runTest} disabled={!readyToSave || busy}>
            {test.status === 'running' ? (
              <>
                <Spinner size="sm" /> {labels.testing}
              </>
            ) : (
              saveLabel
            )}
          </Button>
        </span>
      </DialogFooter>
    </DialogContent>
  );
}

interface ConnectButtonTextProps {
  running: boolean;
  editing: boolean;
  labels: ByoModelDialogLabels;
}

/** "Connect" for a new connection, "Save connection" for an edited one. */
function ConnectButtonText({ running, editing, labels }: ConnectButtonTextProps) {
  if (running) {
    return (
      <>
        <Spinner size="sm" /> {editing ? labels.savingConnection : labels.connecting}
      </>
    );
  }
  return <>{editing ? labels.saveConnection : labels.connect}</>;
}

const unexpected = (err: unknown): ByoFailure => ({
  title: err instanceof Error ? err.message : String(err),
});

interface StepProps {
  n: number;
  title: string;
  done: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}

function Step({ n, title, done, disabled, children }: StepProps) {
  return (
    // A disabled fieldset disables every control inside it, so a locked step
    // is out of the tab order too.
    <fieldset
      disabled={disabled}
      className={cn('m-0 min-w-0 border-0 p-0', disabled && 'opacity-40')}
    >
      <legend className="mb-2 flex items-center gap-2 p-0">
        <span
          className={cn(
            'grid size-5 shrink-0 place-items-center rounded-full text-xs font-semibold',
            done
              ? 'bg-brand text-foreground-on-accent'
              : 'border border-border text-foreground-muted'
          )}
        >
          {done ? <Check size={12} /> : n}
        </span>
        <span className="text-sm font-medium text-foreground">{title}</span>
      </legend>
      <div className="min-w-0 pl-7">{children}</div>
    </fieldset>
  );
}

interface GroupProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  caption: string;
  children: React.ReactNode;
}

/** A labelled group inside the Connection step: the provider's side or UiPath's side. */
function Group({ icon: Icon, title, caption, children }: GroupProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border-subtle p-3">
      <div className="flex items-center gap-1.5 text-xs">
        <Icon size={13} className="shrink-0 text-foreground-muted" />
        <span className="font-semibold text-foreground">{title}</span>
        <span className="truncate text-foreground-muted">· {caption}</span>
      </div>
      {children}
    </div>
  );
}

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

function Field({ id, label, hint, required, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
        {required && (
          <span aria-hidden className="text-error">
            {' *'}
          </span>
        )}
      </Label>
      {children}
      {hint && <p className="text-xs text-foreground-muted">{hint}</p>}
    </div>
  );
}

/** What failed, with the raw response one click away (or the message, when there is none). */
interface ConnectionChangeNoticeProps {
  change: ByoConnectionChange;
  agreed: boolean;
  applying: boolean;
  disabled: boolean;
  labels: ByoModelDialogLabels;
  onAgreedChange: (agreed: boolean) => void;
  onApply: () => void;
  onSeparate: () => void;
}

/** The change a saved connection needs, which the user agrees to before it is made. */
function ConnectionChangeNotice({
  change,
  agreed,
  applying,
  disabled,
  labels,
  onAgreedChange,
  onApply,
  onSeparate,
}: ConnectionChangeNoticeProps) {
  const id = React.useId();
  return (
    <Alert variant="warning" className="min-w-0">
      <TriangleAlert />
      <AlertTitle>{change.title}</AlertTitle>
      <AlertDescription className="flex flex-col gap-3 break-words">
        <span>{change.message}</span>
        <div className="flex items-start gap-2">
          <Checkbox
            id={id}
            checked={agreed}
            disabled={disabled || applying}
            onCheckedChange={(v) => onAgreedChange(v === true)}
            className="mt-0.5"
          />
          <Label
            htmlFor={id}
            className="text-xs font-normal leading-[min(calc(var(--spacing)*4),var(--apollo-host-font-s-line-height,calc(var(--spacing)*4)))]"
          >
            {change.agreement}
          </Label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="2xs" disabled={!agreed || disabled || applying} onClick={onApply}>
            {applying && <Spinner size="sm" />}
            {applying ? labels.applyingChange : labels.applyChange}
          </Button>
          <Button
            variant="link"
            size="2xs"
            className="h-auto p-0 text-xs"
            disabled={disabled || applying}
            onClick={onSeparate}
          >
            {labels.separateConnection}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

function FailureAlert({
  failure,
  labels,
  onDismiss,
  onRetry,
  hint,
}: {
  failure: ByoFailure;
  labels: ByoModelDialogLabels;
  onDismiss?: () => void;
  /** Offered only for a failure that asking again can change. */
  onRetry?: () => void;
  /** The step that gets past the failure, when a button of the dialog's own is it. */
  hint?: string;
}) {
  const [showRaw, setShowRaw] = React.useState(false);
  return (
    <Alert variant="destructive" className={cn('min-w-0', onDismiss && 'pr-9')}>
      {/* Ahead of the icon, so the alert's indent for what follows its icon does not apply. */}
      {onDismiss && (
        <Button
          variant="ghost"
          size="3xs"
          icon
          className="absolute top-2 right-2"
          aria-label={labels.dismiss}
          onClick={onDismiss}
        >
          <X />
        </Button>
      )}
      <AlertCircle />
      <AlertTitle>{failure.title}</AlertTitle>
      {failure.detail && (
        <AlertDescription className="break-words">
          <Button
            variant="link"
            size="2xs"
            className="mt-1 block h-auto p-0 text-xs"
            onClick={() => setShowRaw((v) => !v)}
          >
            {showRaw ? labels.hideResponse : labels.showResponse}
          </Button>
          {showRaw && (
            <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-md bg-surface p-2 font-mono text-xs leading-4 text-foreground-muted">
              {failure.detail}
            </pre>
          )}
        </AlertDescription>
      )}
      {!failure.detail && failure.message && (
        <AlertDescription className="break-words">{failure.message}</AlertDescription>
      )}
      {hint && <AlertDescription className="text-foreground-muted">{hint}</AlertDescription>}
      {onRetry && !failure.final && (
        <AlertDescription>
          <Button variant="link" size="2xs" className="mt-1 h-auto p-0 text-xs" onClick={onRetry}>
            {labels.tryAgain}
          </Button>
        </AlertDescription>
      )}
    </Alert>
  );
}

interface ModelRowProps {
  model: ByoProviderModel;
  selected?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
}

function ModelRow({ model, selected, disabled, onSelect }: ModelRowProps) {
  return (
    <CommandItem
      value={model.id}
      onSelect={onSelect}
      disabled={disabled}
      title={model.reason}
      // Disabled rows keep pointer events so the reason tooltip still shows.
      className="gap-2 py-1.5 py-row-1.5 data-[disabled=true]:pointer-events-auto data-[disabled=true]:cursor-default"
    >
      <Check
        size={14}
        className={cn('shrink-0', selected ? 'text-foreground-accent' : 'opacity-0')}
      />
      <span className="min-w-0 truncate font-mono text-xs text-foreground">{model.id}</span>
      <span className="ml-auto min-w-0 shrink truncate pl-2 text-right text-xs text-foreground-muted">
        {model.short ?? model.note}
      </span>
    </CommandItem>
  );
}
