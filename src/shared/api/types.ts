import type { components } from './schema'

type Schemas = components['schemas']

export type Profile = Schemas['Profile']
export type DailySummary = Schemas['DailySummary']
export type DailyRow = Schemas['DailyRow']
export type Attempt = Schemas['Attempt']
export type Employee = Schemas['PanelEmployee']
export type Branch = Schemas['PanelBranch']
export type Shift = Schemas['PanelShift']
export type ShiftDay = Schemas['PanelShiftDay']
export type Holiday = Schemas['PanelHoliday']
export type StatsSummary = Schemas['StatsSummary']
export type StatsEmployeeRow = Schemas['StatsEmployeeRow']
export type ConsentText = Schemas['PanelConsentText']
export type OffsiteCheck = Schemas['OffsiteCheck']
export type EmployeeType = Schemas['EmployeeTypeEnum']

export type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] }
