export interface FFufResult {
  id: string;
  url: string;
  wordlist?: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  requests: FFufRequest[];
  status: 'running' | 'completed' | 'stopped' | 'error';
  progress: number;
  totalRequests?: number;
  completedRequests?: number;
  error?: string;
}

export interface FFufRequest {
  url: string;
  statusCode: number;
  size: number;
  words: number;
  lines: number;
  duration: number;
  word: string;
  timestamp: Date;
  redirectLocation?: string;
  resultfile?: string;
}

export interface FFufOptions {
  url: string;
  wordlist?: string;
  wordlistFile?: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'HEAD' | 'OPTIONS';
  data?: string;
  headers?: string;
  cookies?: string;
  proxy?: string;
  threads?: number;
  delay?: number;
  timeout?: number;
  followRedirects?: boolean;
  ignoreWordlistComments?: boolean;
  matchStatus?: string;
  matchSize?: string;
  matchWords?: string;
  matchLines?: string;
  matchTime?: string;
  matchRegex?: string;
  filterStatus?: string;
  filterSize?: string;
  filterWords?: string;
  filterLines?: string;
  filterTime?: string;
  filterRegex?: string;
  output?: string;
  outputFormat?: 'json' | 'csv' | 'ejson' | 'html' | 'md' | 'raw';
  quiet?: boolean;
  verbose?: boolean;
  nonInteractive?: boolean;
  rate?: number;
  recursion?: boolean;
  recursionDepth?: number;
  extension?: string;
  requestFile?: string;
  requestProto?: string;
  replayProxy?: string;
  ssl?: boolean;
  sni?: string;
  tlsVersion?: string;
  color?: boolean;
  noColor?: boolean;
}

