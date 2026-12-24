import { describe, expect, it } from 'vitest';
import { defaultOutput, describeChange, formatFileSize, outputName, uniqueNames } from './index';

describe('image output', () => {
  it('keeps the format where the browser can write it', () => {
    expect(defaultOutput('jpeg', false)).toBe('jpeg');
    expect(defaultOutput('webp', true)).toBe('webp');
    expect(defaultOutput('webp', false)).toBe('png');
    for (const format of ['png', 'gif', 'bmp', 'ico'] as const)
      expect(defaultOutput(format, true)).toBe('png');
  });
  it('replaces the last extension only', () => {
    expect(outputName('photo.old.png', 'jpeg', '-small')).toBe('photo.old-small.jpg');
    expect(outputName('scan', 'webp')).toBe('scan.webp');
    expect(outputName('v1.final version', 'png')).toBe('v1.final version.png');
    expect(outputName('.png', 'png')).toBe('image.png');
  });
  it('numbers names that repeat', () => {
    expect(uniqueNames(['a.jpg', 'A.jpg', 'a (2).jpg', 'a.jpg', 'b'])).toEqual([
      'a.jpg',
      'A (2).jpg',
      'a (2) (2).jpg',
      'a (3).jpg',
      'b',
    ]);
  });
  it('writes file sizes in decimal units', () => {
    expect([999, 1000, 199_600, 999_499, 999_500, 2_449_000].map(formatFileSize)).toEqual([
      '999 bytes',
      '1 KB',
      '200 KB',
      '999 KB',
      '1.0 MB',
      '2.4 MB',
    ]);
  });
  it('describes the change in size', () => {
    expect(describeChange(1000, 280)).toBe('72% smaller');
    expect(describeChange(1000, 1)).toBe('99% smaller');
    expect(describeChange(1000, 1500)).toBe('50% larger');
    expect(describeChange(1000, 999)).toBe('about the same size');
    expect(describeChange(1000, 1000)).toBe('same size');
  });
});
