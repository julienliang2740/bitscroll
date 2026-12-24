import { isList, isObject } from './json.ts';
import type { Report } from './report.ts';

/**
 * The fields of one object in a book file. Reading a field that is not what the format says reports it
 * and gives `undefined`, the same as a field that is not there.
 */
export class Fields {
  readonly #object: Readonly<Record<string, unknown>>;
  readonly report: Report;

  constructor(object: Readonly<Record<string, unknown>>, report: Report) {
    this.#object = object;
    this.report = report;
  }

  /** The fields of something called `name`, if it is an object at all. */
  static of(value: unknown, name: string, around: Report): Fields | undefined {
    if (isObject(value)) return new Fields(value, around.inside(`${name}: `));
    around.add(`${name} must be written inside { }.`);
    return undefined;
  }

  raw(field: string): unknown {
    return Object.hasOwn(this.#object, field) ? this.#object[field] : undefined;
  }

  text(field: string): string | undefined {
    const value = this.raw(field);
    if (value === undefined || typeof value === 'string') return value;
    this.report.add(`"${field}" must be written as text, in quotes.`);
    return undefined;
  }

  /** Text the format requires. `missing` reports that it is absent or empty. */
  requiredText(field: string, missing: () => void): string | undefined {
    const text = this.text(field);
    if (text !== undefined && text !== '') return text;
    if (text === '' || this.raw(field) === undefined) missing();
    return undefined;
  }

  list(field: string): readonly unknown[] | undefined {
    const value = this.raw(field);
    if (value === undefined || isList(value)) return value;
    this.report.add(`"${field}" must be a list, inside [ ].`);
    return undefined;
  }

  object(field: string): Fields | undefined {
    const value = this.raw(field);
    return value === undefined ? undefined : Fields.of(value, `"${field}"`, this.report);
  }

  /** The object as it was written, with one field set to something else. */
  replacing(field: string, value: unknown): Readonly<Record<string, unknown>> {
    return { ...this.#object, [field]: value };
  }

  entries(): readonly (readonly [name: string, value: unknown])[] {
    return Object.entries(this.#object);
  }
}
