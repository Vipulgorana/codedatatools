/** The few extension APIs used here; @types/chrome would be a dependency for one folder (AGENTS R3). */
interface ExtensionEvent<Listener> {
  addListener(listener: Listener): void;
}
interface ExtensionTab {
  id?: number;
  index: number;
  windowId: number;
}
interface ExtensionStorageArea {
  get(keys: string | readonly string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | readonly string[]): Promise<void>;
}
interface MenuClick {
  menuItemId: string | number;
  selectionText?: string;
  frameId?: number;
}
interface MenuItem {
  id: string;
  title: string;
  parentId?: string;
  contexts: ['selection'];
}
interface MessageSender {
  url?: string;
  tab?: ExtensionTab;
}

declare const chrome: {
  runtime: {
    getManifest(): { homepage_url: string };
    getURL(path: string): string;
    openOptionsPage(): Promise<void>;
    readonly lastError?: unknown;
    onInstalled: ExtensionEvent<() => void>;
    onMessageExternal: ExtensionEvent<
      (message: unknown, sender: MessageSender, reply: (answer: unknown) => void) => boolean
    >;
  };
  contextMenus: {
    create(item: MenuItem, done?: () => void): void;
    removeAll(): Promise<void>;
    onClicked: ExtensionEvent<(click: MenuClick, tab?: ExtensionTab) => void>;
  };
  scripting: {
    executeScript(injection: {
      target: { tabId: number; frameIds: number[] };
      func: () => string;
    }): Promise<{ result?: string }[]>;
  };
  storage: {
    local: ExtensionStorageArea;
    /** Kept in memory by the browser, never on disk. */
    session: ExtensionStorageArea;
    onChanged: ExtensionEvent<(changes: Record<string, unknown>, area: string) => void>;
  };
  tabs: {
    create(tab: {
      url: string;
      active?: boolean;
      index?: number;
      windowId?: number;
      openerTabId?: number;
    }): Promise<ExtensionTab>;
    query(filter: { active: true; currentWindow: true }): Promise<ExtensionTab[]>;
    onRemoved: ExtensionEvent<(tabId: number) => void>;
  };
  commands: {
    getAll(): Promise<{ name?: string; shortcut?: string }[]>;
  };
};
