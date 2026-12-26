export type Role = "talent" | "company" | "admin";
export type TalentStatus = "pending" | "active" | "passive";
export type UsageType = "figuran" | "oyuncu";

export type Profile = {
  id: string;
  role: Role;
  full_name: string;
  email: string | null;
  phone: string | null;
  iban: string | null;
  created_at: string;
};

export type Talent = {
  id: string;
  display_name: string;
  bio: string | null;
  city: string | null;
  nationality: string | null;
  gender: "kadin" | "erkek" | "diger" | null;
  birth_year: number | null;
  height_cm: number | null;
  appearance_tags: string[];
  restrictions: string[];
  restrictions_note: string | null;
  status: TalentStatus;
  is_test: boolean;
  contract_signed_at: string | null;
  contract_ref: string | null;
  created_at: string;
};

export type Company = {
  id: string;
  company_name: string;
  authorized_person: string | null;
  tax_office: string | null;
  tax_number: string | null;
  address: string | null;
  website: string | null;
  approved: boolean;
  is_test: boolean;
};

export type TalentVideo = {
  id: string;
  talent_id: string;
  kind: "video" | "voice";
  stream_uid: string;
  shot: number | null;
  created_at: string;
};

export type TalentPhoto = {
  id: string;
  talent_id: string;
  storage_path: string;
  title: string | null;
  price: number;
  is_active: boolean;
  is_collage: boolean;
  shot: number | null;
  sort_order: number;
  created_at: string;
};

export type Purchase = {
  id: string;
  contract_no: string;
  company_id: string | null;
  talent_id: string | null;
  photo_id: string | null;
  photo_path: string;
  usage_type: UsageType;
  duration_months: number;
  project_name: string;
  starts_at: string;
  ends_at: string;
  unit_price: number;
  total_price: number;
  talent_share: number;
  agency_share: number;
  restrictions: string[];
  restrictions_note: string | null;
  talent_name: string;
  company_name: string;
  company_tax_number: string | null;
  company_tax_office: string | null;
  company_address: string | null;
  includes_media?: boolean;
  batch_id?: string | null;
  created_at: string;
};
