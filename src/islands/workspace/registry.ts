import type { ComponentType } from 'react';

export interface ToolWorkspaceIslandProps {
  name: string;
  slug: string;
  sample: string;
}

/**
 * Explicit dynamic import map so Vite splits each tool island and worker into its own route-lazy
 * chunk while sharing one Astro host (ADR-024, ADR-036).
 */
export const workspaceLoaders: Record<
  string,
  () => Promise<ComponentType<ToolWorkspaceIslandProps>>
> = {
  'json-minifier': () => import('./JsonMinifier').then((m) => m.JsonMinifier),
  'json-formatter': () => import('./JsonFormatter').then((m) => m.JsonFormatter),
  'json-validator': () => import('./JsonValidator').then((m) => m.JsonValidator),
  'json-schema-generator': () => import('./JsonSchemaGenerator').then((m) => m.JsonSchemaGenerator),
  'json-schema-validator': () => import('./JsonSchemaValidator').then((m) => m.JsonSchemaValidator),
  'json-escape': () => import('./JsonEscape').then((m) => m.JsonEscape),
  'json-unescape': () => import('./JsonUnescape').then((m) => m.JsonUnescape),
  'json-to-csv': () => import('./JsonToCsv').then((m) => m.JsonToCsv),
  'csv-to-json': () => import('./CsvToJson').then((m) => m.CsvToJson),
  'json-to-yaml': () => import('./JsonToYaml').then((m) => m.JsonToYaml),
  'json-to-xml': () => import('./JsonToXml').then((m) => m.JsonToXml),
  'json-viewer': () => import('./JsonViewer').then((m) => m.JsonViewer),
  'json-diff': () => import('./JsonDiff').then((m) => m.JsonDiff),
  'json-to-typescript': () => import('./JsonToTypeScript').then((m) => m.JsonToTypeScript),
  'json-to-csharp': () => import('./JsonToCsharp').then((m) => m.JsonToCsharp),
  'json-to-java': () => import('./JsonToJava').then((m) => m.JsonToJava),
  'json-to-go': () => import('./JsonToGo').then((m) => m.JsonToGo),
  'json-to-python': () => import('./JsonToPython').then((m) => m.JsonToPython),
  'json-to-dart': () => import('./JsonToDart').then((m) => m.JsonToDart),
  'json-to-kotlin': () => import('./JsonToKotlin').then((m) => m.JsonToKotlin),
  'toml-to-json': () => import('./TomlToJson').then((m) => m.TomlToJson),
  'json-to-toml': () => import('./JsonToToml').then((m) => m.JsonToToml),
  'json-repair': () => import('./JsonRepair').then((m) => m.JsonRepair),
  'xml-formatter': () => import('./XmlFormatter').then((m) => m.XmlFormatter),
  'xml-minifier': () => import('./XmlMinifier').then((m) => m.XmlMinifier),
  'xml-validator': () => import('./XmlValidator').then((m) => m.XmlValidator),
  'xml-to-json': () => import('./XmlToJson').then((m) => m.XmlToJson),
  'xml-viewer': () => import('./XmlViewer').then((m) => m.XmlViewer),
  'sql-formatter': () => import('./SqlFormatter').then((m) => m.SqlFormatter),
  'sql-minifier': () => import('./SqlMinifier').then((m) => m.SqlMinifier),
  'base64-encoder': () => import('./Base64Encoder').then((m) => m.Base64Encoder),
  'base64-decoder': () => import('./Base64Decoder').then((m) => m.Base64Decoder),
  'image-to-base64': () => import('./ImageToBase64').then((m) => m.ImageToBase64),
  'base64-to-image': () => import('./Base64ToImage').then((m) => m.Base64ToImage),
  'binary-translator': () => import('./BinaryTranslator').then((m) => m.BinaryTranslator),
  'hex-to-text': () => import('./HexToText').then((m) => m.HexToText),
  'url-encoder': () => import('./UrlEncoder').then((m) => m.UrlEncoder),
  'url-decoder': () => import('./UrlDecoder').then((m) => m.UrlDecoder),
  'jwt-decoder': () => import('./JwtDecoder').then((m) => m.JwtDecoder),
  'jwt-encoder': () => import('./JwtEncoder').then((m) => m.JwtEncoder),
  'html-entity-encoder': () => import('./HtmlEntityEncoder').then((m) => m.HtmlEntityEncoder),
  'html-entity-decoder': () => import('./HtmlEntityDecoder').then((m) => m.HtmlEntityDecoder),
  'html-formatter': () => import('./HtmlFormatter').then((m) => m.HtmlFormatter),
  'html-viewer': () => import('./HtmlViewer').then((m) => m.HtmlViewer),
  'markdown-viewer': () => import('./MarkdownViewer').then((m) => m.MarkdownViewer),
  'svg-viewer': () => import('./SvgViewer').then((m) => m.SvgViewer),
  'svg-to-png': () => import('./SvgToPng').then((m) => m.SvgToPng),
  'css-formatter': () => import('./CssFormatter').then((m) => m.CssFormatter),
  'css-minifier': () => import('./CssMinifier').then((m) => m.CssMinifier),
  'color-converter': () => import('./ColorConverter').then((m) => m.ColorConverter),
  'px-to-rem': () => import('./PxToRem').then((m) => m.PxToRem),
  'uuid-generator': () => import('./UuidGenerator').then((m) => m.UuidGenerator),
  'bcrypt-generator': () => import('./BcryptGenerator').then((m) => m.BcryptGenerator),
  'password-generator': () => import('./PasswordGenerator').then((m) => m.PasswordGenerator),
  'random-string-generator': () =>
    import('./RandomStringGenerator').then((m) => m.RandomStringGenerator),
  'case-converter': () => import('./CaseConverter').then((m) => m.CaseConverter),
  'invisible-character': () => import('./InvisibleCharacter').then((m) => m.InvisibleCharacter),
  'invisible-character-detector': () =>
    import('./InvisibleCharacterDetector').then((m) => m.InvisibleCharacterDetector),
  'word-counter': () => import('./WordCounter').then((m) => m.WordCounter),
  'remove-duplicate-lines': () =>
    import('./RemoveDuplicateLines').then((m) => m.RemoveDuplicateLines),
  'text-diff': () => import('./TextDiff').then((m) => m.TextDiff),
  'yaml-formatter': () => import('./YamlFormatter').then((m) => m.YamlFormatter),
  'yaml-to-json': () => import('./YamlToJson').then((m) => m.YamlToJson),
  'yaml-validator': () => import('./YamlValidator').then((m) => m.YamlValidator),
  'unix-timestamp-converter': () =>
    import('./UnixTimestampConverter').then((m) => m.UnixTimestampConverter),
  'subnet-calculator': () => import('./SubnetCalculator').then((m) => m.SubnetCalculator),
  'lorem-ipsum-generator': () => import('./LoremIpsumGenerator').then((m) => m.LoremIpsumGenerator),
  'image-converter': () => import('./ImageConverter').then((m) => m.ImageConverter),
  'image-compressor': () => import('./ImageCompressor').then((m) => m.ImageCompressor),
  'image-resizer': () => import('./ImageResizer').then((m) => m.ImageResizer),
  'image-color-picker': () => import('./ImageColorPicker').then((m) => m.ImageColorPicker),
  'images-to-pdf': () => import('./ImagesToPdf').then((m) => m.ImagesToPdf),
  'number-base-converter': () => import('./NumberBaseConverter').then((m) => m.NumberBaseConverter),
  'cron-expression-parser': () => import('./CronParser').then((m) => m.CronParser),
  'hash-generator': () => import('./HashGenerator').then((m) => m.HashGenerator),
  'qr-code-generator': () => import('./QrCodeGenerator').then((m) => m.QrCodeGenerator),
  'csv-to-excel': () => import('./CsvToExcel').then((m) => m.CsvToExcel),
  'excel-to-csv': () => import('./ExcelToCsv').then((m) => m.ExcelToCsv),
  'curl-converter': () => import('./CurlConverter').then((m) => m.CurlConverter),
  'jsonpath-tester': () => import('./JsonPathTester').then((m) => m.JsonPathTester),
  'chmod-calculator': () => import('./ChmodCalculator').then((m) => m.ChmodCalculator),
  'regex-tester': () => import('./RegexTester').then((m) => m.RegexTester),
};
