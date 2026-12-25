import programsData from "@content/programs/programs.json";

export interface Discipline {
  readonly id: string;
  readonly name: string;
  readonly summary: string;
  readonly repertoire: readonly string[];
}

export interface DanceProgram {
  readonly slug: string;
  readonly name: string;
  readonly shortLabel: string;
  readonly level: string;
  readonly ageGroup: string;
  readonly category: "reguler" | "privat";
  readonly isActive: boolean;
  readonly scheduleSummary: string;
  readonly image: string;
  readonly summary: string;
  readonly highlights: readonly string[];
  readonly requirements: readonly string[];
}

export interface StudioService {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly image: string;
  readonly imagePosition?: string;
  readonly gallery?: readonly string[];
  readonly href: string;
}

export function getDisciplines(): readonly Discipline[] {
  return programsData.disciplines as readonly Discipline[];
}

export function getAllPrograms(): readonly DanceProgram[] {
  return programsData.programs as readonly DanceProgram[];
}

export function getActivePrograms(): readonly DanceProgram[] {
  return getAllPrograms().filter((program) => program.isActive);
}

export function getRegularPrograms(): readonly DanceProgram[] {
  return getActivePrograms().filter((program) => program.category === "reguler");
}

export function getProgramBySlug(slug: string): DanceProgram | undefined {
  return getAllPrograms().find((program) => program.slug === slug);
}

export function isActiveProgramSlug(slug: string): boolean {
  const program = getProgramBySlug(slug);
  return Boolean(program && program.isActive);
}

export function getStudioServices(): readonly StudioService[] {
  return programsData.services as readonly StudioService[];
}
