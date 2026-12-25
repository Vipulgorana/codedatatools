// Injects dev-only fixture routes (src/dev/pages/*) for `astro dev` and for builds with
// PUBLIC_CDT_FIXTURES=1 (scripts/build-fixtures.mjs → dist-fixtures, never deployed). In normal
// production builds nothing is injected, so fixture code and its bundles are never emitted.

/** @returns {import('astro').AstroIntegration} */
export default function fixtureRoutes() {
  return {
    name: 'codedatatools:fixture-routes',
    hooks: {
      'astro:config:setup': ({ command, injectRoute, logger }) => {
        const enabled = command === 'dev' || process.env.PUBLIC_CDT_FIXTURES === '1';
        if (!enabled) return;
        injectRoute({ pattern: '/dev/workspace', entrypoint: './src/dev/pages/workspace.astro' });
        injectRoute({ pattern: '/dev/fit', entrypoint: './src/dev/pages/fit.astro' });
        logger.info('fixture routes enabled: /dev/workspace, /dev/fit');
      },
    },
  };
}
