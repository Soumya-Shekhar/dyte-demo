import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, MeetingResponse } from '../../../core/api.service';

@Component({
  selector: 'app-meeting-lobby',
  imports: [RouterLink],
  templateUrl: './lobby.html',
  styleUrl: './lobby.scss',
})
export class MeetingLobby implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly meeting = signal<MeetingResponse | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly joining = signal(false);
  protected readonly copyMessage = signal<string | null>(null);
  protected meetingId = '';
  protected inviteUrl = '';

  protected readonly presetNames = signal<string[]>([]);

  ngOnInit(): void {
    this.meetingId = this.route.snapshot.paramMap.get('id') ?? '';
    this.inviteUrl = `${window.location.origin}/meetings/${this.meetingId}/lobby`;
    this.api.getMeeting(this.meetingId).subscribe({
      next: (m) => this.meeting.set(m),
      error: () => this.error.set('Meeting not found'),
    });
    this.api.listDytePresets().subscribe({
      next: (res) => {
        const names = res.data?.map((p) => p.name) ?? [];
        this.presetNames.set(names);
      },
      error: () => {},
    });
  }

  protected async copyInviteLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.inviteUrl);
      this.copyMessage.set('Invite link copied!');
      setTimeout(() => this.copyMessage.set(null), 3000);
    } catch {
      this.copyMessage.set('Copy failed — select the link and copy manually');
    }
  }

  protected joinCall(): void {
    this.joining.set(true);
    this.error.set(null);
    this.api.joinMeeting(this.meetingId).subscribe({
      next: ({ auth_token }) => {
        sessionStorage.setItem(`dyte_token_${this.meetingId}`, auth_token);
        this.router.navigate(['/meetings', this.meetingId, 'call']);
      },
      error: (err) => {
        this.joining.set(false);
        const detail = err.error?.detail;
        this.error.set(typeof detail === 'string' ? detail : 'Join failed — check Dyte preset in BE/.env');
      },
    });
  }
}
