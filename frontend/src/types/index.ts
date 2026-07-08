export interface FishboneNode {
  id: string;
  title: string;
  branch: string;
  summary: string;
  category: string;
  detail?: string;
  score?: number;
  status?: string;
}

export interface Citation {
  title: string;
  url: string;
  snippet?: string;
}

export interface AnalysisNode {
  id: string;
  title: string;
  category: 'company' | 'position' | 'resume' | 'interview';
  branch: string;
  summary: string;
  detail: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  score?: number;
  citations?: Citation[];
}

export interface TaskData {
  task_id: string;
  status: string;
  progress: number;
  status_msg: string;
  logs: string[];
  created_at: number;
  query: string;
  urls: string[];
  analyses: AnalysisNode[];
  candidates: any[];
  resumeText: string;
  overallScore: number;
  matchVerdict?: 'MATCH' | 'NOT_MATCH';
}
