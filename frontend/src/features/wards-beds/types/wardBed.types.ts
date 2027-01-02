export type WardType = "GENERAL" | "SEMI_PRIVATE" | "DELUXE" | "ICU" | "OT";
export type BedStatus = "AVAILABLE" | "OCCUPIED" | "CLEANING" | "MAINTENANCE";

export interface WardBed {
  id: string;
  floor_id: string;
  ward_code: string;
  ward_name: string;
  ward_type: WardType;
  bed_number: string;
  charge_per_day: string;
  status: BedStatus;
  floors?: {
    id: string;
    floor_number: number;
    floor_name: string;
  };
}

export interface WardBedFilters {
  floor_id?: string;
  ward_type?: WardType | "";
  status?: BedStatus | "";
}

export interface CreateWardBedPayload {
  floor_id: string;
  ward_code: string;
  ward_name: string;
  ward_type: WardType;
  bed_number: string;
  charge_per_day: number;
  status: BedStatus;
}

export interface UpdateWardBedPayload {
  floor_id?: string;
  ward_code?: string;
  ward_name?: string;
  ward_type?: WardType;
  bed_number?: string;
  charge_per_day?: number;
  status?: BedStatus;
}
