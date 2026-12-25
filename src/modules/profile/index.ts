import studioData from "@content/profile/studio.json";
import organizationData from "@content/profile/organization.json";

export interface HeroSlide {
  readonly id: string;
  readonly tabLabel: string;
  readonly badge: string;
  readonly title: string;
  readonly subtitle: string;
  readonly ctaLabel: string;
  readonly ctaHref: string;
  readonly secondaryLabel: string;
  readonly secondaryHref: string;
  readonly image: string;
  readonly imageAlt: string;
}

export interface StudioMetric {
  readonly value: string;
  readonly label: string;
  readonly detail: string;
}

export interface MajorWork {
  readonly year: string;
  readonly title: string;
  readonly detail: string;
}

export interface FounderProfile {
  readonly name: string;
  readonly role: string;
  readonly instagram: string;
  readonly instagramUrl: string;
  readonly image: string;
  readonly summary: string;
  readonly credentials: readonly string[];
  readonly majorWorks: readonly MajorWork[];
  readonly activeInstructorsNote: string;
}

export interface PartnerSchool {
  readonly name: string;
  readonly category: string;
}

export interface MissionItem {
  readonly title: string;
  readonly detail: string;
}

export interface StudioProfile {
  readonly heroSlides: readonly HeroSlide[];
  readonly philosophy: {
    readonly meaning: string;
    readonly vision: string;
    readonly missions: readonly MissionItem[];
    readonly foundedDate: string;
    readonly legalStatus: string;
    readonly grandLaunching: string;
    readonly firstBatchHighlight: string;
    readonly goals: readonly string[];
  };
  readonly metrics: readonly StudioMetric[];
  readonly founder: FounderProfile;
  readonly partnerSchools: readonly PartnerSchool[];
  readonly endorsements: {
    readonly government: readonly string[];
    readonly nationalArtists: readonly string[];
    readonly partnerStudios: readonly string[];
  };
}

export interface OrgNode {
  readonly memberId?: string;
  readonly role: string;
  readonly name: string;
  readonly detail: string;
  readonly verified: boolean;
}

export interface OrgLevel {
  readonly level: number;
  readonly title: string;
  readonly nodes: readonly OrgNode[];
}

export interface BoardMember {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly division: string;
  readonly photo: string;
  readonly hasRealPhoto: boolean;
  readonly photoPosition?: string;
  readonly contact: string;
  readonly socialLabel?: string;
  readonly socialUrl?: string;
  readonly bio: string;
}

export interface OrganizationData {
  readonly structureLevels: readonly OrgLevel[];
  readonly members: readonly BoardMember[];
  readonly updateNote: string;
}

export function getStudioProfile(): StudioProfile {
  return studioData as StudioProfile;
}

export function getOrganizationData(): OrganizationData {
  return organizationData as OrganizationData;
}
