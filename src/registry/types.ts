/**
 * Tool & category registry contracts (docs/ARCHITECTURE.md §4, ADR-007).
 * Metadata only: this module and the registry data files must never import engines,
 * workspace components or content. Fields are limited to what pages, routing, search,
 * validation and the documented SEO inputs actually consume.
 */
import type { IconName } from '../icons/material-symbols';

export type ToolStatus = 'draft' | 'published';

/** Workspace templates (docs/TOOLS.md §2). A template exists only once a real tool needs it. */
export type TemplateId =
  'transform' | 'generate' | 'compare' | 'form-convert' | 'regex' | 'stats' | 'tree' | 'image';

/** Data formats a tool reads or produces. `report` = diagnostics/metrics rather than a document. */
export type DataFormat =
  | 'json'
  | 'xml'
  | 'yaml'
  | 'csv'
  | 'sql'
  | 'html'
  | 'svg'
  | 'xlsx'
  | 'zip'
  | 'markdown'
  | 'css'
  | 'text'
  | 'binary'
  | 'base64'
  | 'url-encoded'
  | 'jwt'
  | 'typescript'
  | 'cron'
  | 'timestamp'
  | 'regex'
  | 'report';

/** v1 allows only browser-local processing (SECURITY.md). Widening this requires an ADR. */
export type PrivacyClass = 'local';

export type WorkerMode = 'never' | 'threshold' | 'always';

export interface EngineBinding {
  /** Folder under src/engines/ (resolved lazily, ADR-024). */
  module: string;
  worker: WorkerMode;
}

export interface Reference {
  title: string;
  url: string;
}

export interface ToolDefinition {
  /** Stable identifier (kebab-case). Never changes, even if the slug does. */
  id: string;
  /** URL path segment: https://codedatatools.com/<slug> (ADR-008). */
  slug: string;
  /** Retired slugs that must 301 to the current one (SEO.md §7). */
  previousSlugs?: readonly string[];
  name: string;
  /** Monochrome card icon (Material Symbols, DESIGN.md §5.4). */
  icon: IconName;
  /** Card / palette text. Factual, ≤ ~90 characters. */
  shortDescription: string;
  primaryCategory: string;
  secondaryCategories: readonly string[];
  /** Search-only synonyms; never generate pages from these (SEO.md §11). */
  aliases: readonly string[];
  template: TemplateId;
  io: { input: readonly DataFormat[]; output: readonly DataFormat[] };
  /** Compare template only: names of the two inputs when they are not two versions of one text. */
  inputNames?: { left: string; right: string };
  /** Required once published. Absent while no implementation exists. */
  engine?: EngineBinding;
  limits?: {
    hardBytes: number;
    softBytes: number;
    workerThresholdBytes: number;
    timeoutMs: number;
  };
  relatedToolIds: readonly string[];
  /** Eligible for "Featured tools" — only takes effect once published. */
  featured: boolean;
  status: ToolStatus;
  privacy: PrivacyClass;
  /** Required once published; the SEO engine (Prompt 06) may derive defaults later. */
  seo?: { title?: string; description?: string };
  /** Authoritative specifications (RFCs, ECMA, WHATWG, …). Required ≥1 once published. */
  references: readonly Reference[];
  /** ISO date; bump only on substantive change. Required once published. */
  lastMeaningfulModified?: string;
}

export interface TaskGroup {
  heading: string;
  toolIds: readonly string[];
}

export interface CategoryDefinition {
  /** Also the URL slug (ADR-019 pattern `<topic>-tools`). */
  id: string;
  name: string;
  icon: IconName;
  /** Tile text (≤ ~70 characters). */
  shortDescription: string;
  /** Factual introduction shown on the category page (1–2 sentences, no marketing). */
  intro: string;
  /** Search title and description of the category page; default: name and shortDescription. */
  seo?: { title: string; description: string };
  /** Optional task grouping for the category page (Stitch screen 6). */
  taskGroups?: readonly TaskGroup[];
}

export interface Registry {
  tools: readonly ToolDefinition[];
  categories: readonly CategoryDefinition[];
}
