export type FloorStatus = "ACTIVE" | "INACTIVE";

export interface FloorManagerSummary {
  id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  designation: string;
  phone?: string | null;
  status: string;
}

export interface Floor {
  id: string;
  floor_number: number;
  floor_name: string;
  status: FloorStatus;
  manager_staff_id?: string | null;
  manager_staff?: FloorManagerSummary | null;
  _count?: {
    wards_beds: number;
  };
  wards_beds?: Array<{
    id: string;
    ward_code: string;
    ward_name: string;
    ward_type: string;
    bed_number: string;
    charge_per_day: string;
    status: string;
  }>;
}

export interface FloorFilters {
  status?: FloorStatus | "";
}

export interface CreateFloorPayload {
  floor_number: number;
  floor_name: string;
  status: FloorStatus;
  manager_staff_id?: string | null;
}

export interface UpdateFloorPayload {
  floor_number?: number;
  floor_name?: string;
  status?: FloorStatus;
  manager_staff_id?: string | null;
}
