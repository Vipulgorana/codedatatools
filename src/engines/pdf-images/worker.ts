import { deflate } from '../../workspace/deflate';
import { filterRows } from './index';

export interface RowsRequest {
  data: Uint8ClampedArray;
  width: number;
}

self.onmessage = (event: MessageEvent<RowsRequest>) => {
  const { data, width } = event.data;
  deflate(filterRows(data, width)).then(
    (bytes) => self.postMessage({ bytes }),
    (error: unknown) => self.postMessage({ error: String(error) }),
  );
};
