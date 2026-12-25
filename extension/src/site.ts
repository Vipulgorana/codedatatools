/** Origin of the site that this build belongs to: the public site, or a preview for the test build. */
export const SITE = new URL(chrome.runtime.getManifest().homepage_url).origin;
