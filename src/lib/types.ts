export interface Tool {
  id: string;
  name: string;
  description: string;
  service_id: string;
  service_name?: string;
  parameters?: Record<string, unknown>;
  price_per_call_cents?: number;
  tags?: string[];
  category?: string;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  service_type: string;
  tool_count?: number;
  category?: string;
  logo_url?: string;
  verification_tier?: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  skill_md_content?: string;
  scripts?: unknown[];
  reference_files?: unknown[];
  assets?: unknown[];
  visibility?: string;
  service_id?: string;
  service_name?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  step_count?: number;
  steps?: unknown[];
  visibility?: string;
  tags?: string[];
}

export interface WorkflowExecution {
  id: string;
  status: string;
  result?: unknown;
  error?: string;
  started_at?: string;
  completed_at?: string;
}

export interface WalletBalance {
  balance_cents: number;
  balance_dollars: number;
  lifetime_spent_cents: number;
  lifetime_deposited_cents: number;
}

export interface Transaction {
  id: string;
  type: string;
  amount_cents: number;
  balance_after_cents: number;
  created_at: string;
  description?: string;
}

export interface ApiKeyInfo {
  id: string;
  name: string;
  key_prefix: string;
  key?: string;
  created_at: string;
  last_used?: string;
}

export interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_url: string;
  expires_in: number;
  interval: number;
}

export interface DeviceTokenResponse {
  api_key: string;
  key_prefix?: string;
}

export interface Identity {
  name?: string;
  email?: string;
  profile_id?: string;
  preferences?: Record<string, unknown>;
}

export interface ToolCallResult {
  success: boolean;
  result: unknown;
  error?: string;
  tool_id: string;
  tool_name?: string;
  duration_ms?: number;
}

export interface CredentialStoreResult {
  service_id: string;
  service_name?: string;
  credential_type: string;
}

export interface AgentSite {
  id: string;
  domain: string;
  page_title?: string;
  category?: string;
  description?: string;
}

export interface SpendingLimits {
  id?: string;
  max_per_call_atomic?: number;
  daily_limit_atomic?: number | null;
}

export interface Rating {
  id: string;
  tool_id: string;
  user_id: string;
  rating: number;
  comment?: string;
  created_at: string;
}

export interface ToolRatingAggregates {
  average_rating: number | null;
  total_ratings: number;
}

export interface ToolReport {
  id: string;
  tool_id: string;
  reason: string;
  description?: string;
  created_at: string;
}

export interface AgentRegistration {
  agent_id: string;
  api_key: string;
  wallet_id: string;
  balance_usdc: string;
  deposit_address?: string;
  registration_url: string;
}

export interface AgentInfo {
  agent_id: string;
  name: string;
  agent_type: string;
  operator_email?: string;
  wallet: {
    id: string;
    balance_usdc: string;
    balance_atomic: number;
  };
  deposit_address?: string;
  registration_url: string;
  created_at: string;
}

export interface AgentFundResponse {
  wallet_id: string;
  method: string;
  checkout_url?: string;
  deposit_address?: string;
  network?: string;
  balance_usdc: string;
}

export interface Column {
  header: string;
  key: string;
  style?: "dim" | "bold";
}
