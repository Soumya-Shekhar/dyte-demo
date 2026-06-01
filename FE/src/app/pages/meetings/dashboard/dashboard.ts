import { JsonPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, MeetingResponse } from '../../../core/api.service';

@Component({
  selector: 'app-meetings-dashboard',
  imports: [FormsModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class MeetingsDashboard implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected readonly meetings = signal<MeetingResponse[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected title = '';

  ngOnInit(): void {
    this.loadMeetings();
  }

  protected createMeeting(): void {
    if (!this.title.trim()) {
      return;
    }
    this.error.set(null);
    this.loading.set(true);
    this.api.createMeeting(this.title.trim()).subscribe({
      next: (meeting) => {
        this.title = '';
        this.loading.set(false);
        this.router.navigate(['/meetings', meeting.id, 'lobby']);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.detail ?? 'Failed to create meeting. Check RTK_PRESET_NAME in BE/.env');
      },
    });
  }

  protected loadMeetings(): void {
    this.api.listMeetings().subscribe({
      next: (list) => this.meetings.set(list),
      error: () => this.error.set('Could not load meetings'),
    });
  }
}
