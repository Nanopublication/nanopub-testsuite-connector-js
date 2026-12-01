/**
 * Tests that `TestSuiteEntry.readText` returns file content exactly as stored, whatever its line endings.
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { TestSuiteEntry, TestSuiteSubfolder } from '../src/index.js';

const LINE_ENDING_SAMPLES: Record<string, string> = {
  lf: '@prefix ex: <http://example.org/> .\nex:s ex:p ex:o .\n',
  crlf: '@prefix ex: <http://example.org/> .\r\nex:s ex:p ex:o .\r\n',
  lone_cr: '@prefix ex: <http://example.org/> .\rex:s ex:p ex:o .\r',
  mixed: '@prefix ex: <http://example.org/> .\r\nex:s ex:p ex:o .\nex:s ex:p ex:o2 .\r',
  crlf_inside_literal: '@prefix ex: <http://example.org/> .\nex:s ex:p """first line\r\nsecond line""" .\n',
  cr_inside_literal: '@prefix ex: <http://example.org/> .\nex:s ex:p """first line\rsecond line""" .\n',
  no_trailing_newline: '@prefix ex: <http://example.org/> .\r\nex:s ex:p ex:o .',
  unicode_line_breaks: '@prefix ex: <http://example.org/> .\nex:s ex:p "a b c\u0085d\u000be\u000cf" .\n',
};

/**
 * Write content as raw UTF-8 bytes and wrap the file in a test suite entry.
 *
 * @param directory - The directory to write the file into.
 * @param name - The base name of the file.
 * @param content - The exact text content of the file.
 * @returns A valid plain test suite entry for the written file.
 */
function makeEntry(directory: string, name: string, content: string): TestSuiteEntry {
  const filePath = path.join(directory, `${name}.trig`);
  fs.writeFileSync(filePath, Buffer.from(content, 'utf8'));
  return new TestSuiteEntry(path.basename(filePath), filePath, TestSuiteSubfolder.PLAIN, true);
}

describe('TestSuiteEntry - readText line endings', () => {
  let directory: string;

  beforeAll(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'line-endings-'));
  });

  afterAll(() => {
    fs.rmSync(directory, { recursive: true, force: true });
  });

  it.each(Object.entries(LINE_ENDING_SAMPLES))('readText returns %s content unchanged', (name, content) => {
    const entry = makeEntry(directory, name, content);
    expect(entry.readText()).toBe(content);
  });

  it.each(Object.entries(LINE_ENDING_SAMPLES))('readText matches readBytes for %s content', (name, content) => {
    const entry = makeEntry(directory, name, content);
    expect(entry.readText()).toBe(entry.readBytes().toString('utf8'));
  });

  it('readText keeps every carriage return', () => {
    const content = LINE_ENDING_SAMPLES.mixed;
    const entry = makeEntry(directory, 'mixed', content);
    expect(entry.readText().split('\r').length).toBe(content.split('\r').length);
  });
});
