import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface HealthResponse {
  status: string;
  dyte_configured: boolean;
  dyte_org_id: string | null;
  dyte_preset_name: string;
  database_url: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface UserResponse {
  id: string;
  email: string;
  display_name: string;
}

export interface MeetingResponse {
  id: string;
  title: string;
  dyte_meeting_id: string;
  host_user_id: string;
  created_at: string;
}

export interface JoinMeetingResponse {
  auth_token: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  health(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(`${this.base}/health`);
  }

  register(email: string, password: string, displayName: string): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.base}/auth/register`, {
      email,
      password,
      display_name: displayName,
    });
  }

  login(email: string, password: string): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.base}/auth/login`, { email, password });
  }

  me(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.base}/auth/me`);
  }

  createMeeting(title: string): Observable<MeetingResponse> {
    return this.http.post<MeetingResponse>(`${this.base}/meetings`, { title });
  }

  listMeetings(): Observable<MeetingResponse[]> {
    return this.http.get<MeetingResponse[]>(`${this.base}/meetings`);
  }

  getMeeting(id: string): Observable<MeetingResponse> {
    return this.http.get<MeetingResponse>(`${this.base}/meetings/${id}`);
  }

  joinMeeting(id: string): Observable<JoinMeetingResponse> {
    return this.http.post<JoinMeetingResponse>(`${this.base}/meetings/${id}/join`, {});
  }

  listDytePresets(): Observable<{ success: boolean; data: { name: string }[] }> {
    return this.http.get<{ success: boolean; data: { name: string }[] }>(`${this.base}/meetings/presets`);
  }
}
