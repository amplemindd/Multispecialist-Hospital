export interface DepartmentHeadSummary {
  id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  designation: string;
  phone?: string | null;
  status: string;
}

export interface Department {
  id: string;
  department_code: string;
  department_name: string;
  description: string | null;
  head_staff_id?: string | null;
  head_staff?: DepartmentHeadSummary | null;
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
  head_staff_id?: string | null;
}

export interface UpdateDepartmentPayload {
  department_code?: string;
  department_name?: string;
  description?: string | null;
  head_staff_id?: string | null;
}
