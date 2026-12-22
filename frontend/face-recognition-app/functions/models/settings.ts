// Organization-wide clock format chosen by the admin.
export type TimeFormat = '12h' | '24h';

export interface SettingsResponse {
    time_format: TimeFormat
}

export interface SettingsUpdate {
    time_format: TimeFormat
}
