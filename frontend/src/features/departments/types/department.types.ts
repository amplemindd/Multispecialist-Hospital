export interface Department {
  id: string;
  department_code: string;
  department_name: string;
  description: string | null;
  _count?: {
    staff: number;
    visits_admissions: number;
  };
}

export interface DepartmentFilters {
  search?: string;
}

export interface CreateDepartmentPayload {
  department_code: string;
  department_name: string;
  description?: string;
}

export interface UpdateDepartmentPayload {
  department_code?: string;
  department_name?: string;
  description?: string | null;
}
