import scheduleData from "@content/schedule/schedule.json";

export interface ClassSession {
  readonly className: string;
  readonly programSlug: string;
  readonly level: string;
  readonly day: string;
  readonly time: string;
  readonly location: string;
  readonly availability: string;
}

export interface PricingItem {
  readonly item: string;
  readonly amountIDR: number;
  readonly formatted: string;
  readonly note: string;
}

export interface ScheduleData {
  readonly regularSchedule: {
    readonly day: string;
    readonly time: string;
    readonly mode: string;
    readonly venueName: string;
    readonly venueLabel: string;
    readonly address: string;
    readonly mapsUrl: string;
    readonly coordinates: {
      readonly lat: number;
      readonly lng: number;
    };
  };
  readonly classSessions: readonly ClassSession[];
  readonly pricing: readonly PricingItem[];
  readonly availabilityNote: string;
}

export function getScheduleData(): ScheduleData {
  return scheduleData as ScheduleData;
}
