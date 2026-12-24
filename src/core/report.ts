/** Collects problems in plain words. Each report knows the place it speaks about, such as "Chapter 1, line 3: ". */
export class Report {
  readonly #problems: string[];
  readonly #place: string;

  private constructor(problems: string[], place: string) {
    this.#problems = problems;
    this.#place = place;
  }

  static empty(): Report {
    return new Report([], '');
  }

  /** A report about something inside this place. Its problems land in the same list. */
  inside(place: string): Report {
    return new Report(this.#problems, this.#place + place);
  }

  add(problem: string): void {
    this.#problems.push(this.#place + problem);
  }

  get problems(): readonly string[] {
    return this.#problems;
  }
}
