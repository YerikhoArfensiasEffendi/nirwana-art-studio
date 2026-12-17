import eventsData from "@content/events/events.json";

export interface StudioEvent {
  readonly slug: string;
  readonly title: string;
  readonly category: string;
  readonly date: string;
  readonly isoDate: string;
  readonly location: string;
  readonly status: "published" | "draft";
  readonly image: string;
  readonly summary: string;
  readonly body: readonly string[];
}

export interface StudioAchievement {
  readonly id: string;
  readonly award: string;
  readonly event: string;
  readonly recipient: string;
  readonly year: string;
  readonly image: string;
}

export function getPublishedEvents(): readonly StudioEvent[] {
  return (eventsData.events as readonly StudioEvent[]).filter(
    (event) => event.status === "published"
  );
}

export function getEventBySlug(slug: string): StudioEvent | undefined {
  return getPublishedEvents().find((event) => event.slug === slug);
}

export function getAchievements(): readonly StudioAchievement[] {
  return eventsData.achievements as readonly StudioAchievement[];
}
