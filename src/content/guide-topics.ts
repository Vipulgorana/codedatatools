/** Headings of the guides index, in display order. A guide names its topic in its front matter. */
export const GUIDE_TOPICS = {
  data: 'JSON, YAML and XML',
  text: 'Text and characters',
  code: 'Web pages, code and SQL',
  security: 'Encoding and security',
  time: 'Times, IDs and servers',
  images: 'Images and colors',
  pdf: 'PDF files',
  files: 'File sizes and sending files',
} as const;

export type GuideTopic = keyof typeof GUIDE_TOPICS;

/** Topics that have guides, each with its guides in the order given. */
export function groupGuides<G extends { topic: GuideTopic }>(guides: readonly G[]) {
  return (Object.keys(GUIDE_TOPICS) as GuideTopic[])
    .map((id) => ({ id, heading: GUIDE_TOPICS[id], guides: guides.filter((g) => g.topic === id) }))
    .filter((group) => group.guides.length > 0);
}
