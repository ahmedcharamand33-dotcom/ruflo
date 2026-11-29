/** Direction of glucose change reported by the CGM. */
export type Trend =
  | 'doubleUp'
  | 'singleUp'
  | 'fortyFiveUp'
  | 'flat'
  | 'fortyFiveDown'
  | 'singleDown'
  | 'doubleDown'
  | 'unknown';

/** One CGM reading. `t` is epoch milliseconds, `v` is mg/dL. */
export interface Reading {
  t: number;
  v: number;
  trend: Trend;
}

export interface Credentials {
  username: string;
  password: string;
}
