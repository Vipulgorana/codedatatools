import { exposeEngine } from '../../workspace/expose-engine';
import { fixtureEngine } from './index';

// @@crash: an UNCAUGHT error inside the worker (surfaces as the Worker "error" event), raised
// before the engine host can answer. stopImmediatePropagation keeps the host from replying.
self.addEventListener('message', (event: MessageEvent<unknown>) => {
  const data = event.data as { input?: unknown } | null;
  if (typeof data?.input === 'string' && data.input.includes('@@crash')) {
    event.stopImmediatePropagation();
    throw new Error('The fixture worker crashed on purpose.');
  }
});

exposeEngine(fixtureEngine);
