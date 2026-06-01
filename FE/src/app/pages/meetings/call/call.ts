import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  inject,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RtkMeeting } from '@cloudflare/realtimekit-angular-ui';
import RealtimeKitClient from '@cloudflare/realtimekit';

/**
 * Correct flow when using <rtk-meeting> with setup screen:
 * 1. RealtimeKitClient.init({ authToken }) — do NOT call join() here
 * 2. Bind [meeting] to <rtk-meeting>
 * 3. User completes setup screen → UI kit calls meeting.joinRoom()
 */
@Component({
  selector: 'app-meeting-call',
  imports: [RtkMeeting, RouterLink],
  templateUrl: './call.html',
  styleUrl: './call.scss',
})
export class MeetingCall implements AfterViewInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('rtkMeetingRef') meetingComponent?: RtkMeeting;

  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected meetingId = '';

  protected rtkClient?: RealtimeKitClient;
  private joinTimeout?: ReturnType<typeof setTimeout>;

  private rtkErrorHandler = (event: Event): void => {
    const detail = (event as CustomEvent).detail;
    console.error('RTK error:', detail);
    const message = detail?.message ?? detail?.toString?.() ?? 'RealtimeKit error';
    if (String(message).includes('401')) {
      this.error.set('Session expired. Go back to the lobby and join again.');
    }
  };

  private showJoinError(message: string): void {
    if (!this.error()) {
      this.error.set(message);
      this.rtkClient = undefined;
      this.cdr.detectChanges();
    }
  }

  async ngAfterViewInit(): Promise<void> {
    this.meetingId = this.route.snapshot.paramMap.get('id') ?? '';
    const authToken = sessionStorage.getItem(`rtk_token_${this.meetingId}`);
    if (!authToken) {
      this.loading.set(false);
      this.error.set('No call token. Go to the lobby and click Join video call first.');
      return;
    }

    window.addEventListener('dyteError', this.rtkErrorHandler);

    try {
      const meeting = await RealtimeKitClient.init({
        authToken,
        defaults: { video: true, audio: true },
      });

      meeting.self.on('roomLeft', ({ state }) => {
        if (state === 'failed' || state === 'disconnected') {
          clearTimeout(this.joinTimeout);
          this.showJoinError('Failed to join the meeting — go back to the lobby and retry.');
        }
      });

      meeting.self.on('roomJoined', () => clearTimeout(this.joinTimeout));

      // Wrap joinRoom so we can detect silent failures.
      // The SDK resolves joinRoom() before the server actually confirms the join.
      // Errors like "preset not found" arrive later via WebSocket and are never
      // surfaced through the Promise, roomLeft, or onError — they just throw as
      // uncaught errors leaving the setup screen spinner stuck forever.
      const origJoinRoom = meeting.joinRoom.bind(meeting);
      meeting.joinRoom = async () => {
        const result = await origJoinRoom();
        this.joinTimeout = setTimeout(() => {
          if (!meeting.self.roomJoined) {
            this.showJoinError(
              'Join timed out — the room preset may be misconfigured. ' +
              'Go back to the lobby and retry, or check the RTK dashboard.',
            );
          }
        }, 8000);
        return result;
      };

      // Important: do not call meeting.join() / joinRoom() — setup screen does that
      this.rtkClient = meeting;
      this.loading.set(false);
      this.cdr.detectChanges();

      // Wait for template to render the rtk-meeting element
      await new Promise((resolve) => setTimeout(resolve, 0));
      this.bindMeetingToUiKit(meeting);
    } catch (e) {
      this.loading.set(false);
      this.error.set(e instanceof Error ? e.message : 'Failed to start RealtimeKit call');
      this.cdr.detectChanges();
    }
  }

  private bindMeetingToUiKit(meeting: RealtimeKitClient): void {
    if (this.meetingComponent) {
      this.meetingComponent.meeting = meeting;
      this.cdr.detectChanges();
      return;
    }
    // Retry a few times if component not yet available
    let retries = 5;
    const retryBind = () => {
      if (this.meetingComponent) {
        this.meetingComponent.meeting = meeting;
        this.cdr.detectChanges();
        return;
      }
      if (retries > 0) {
        retries--;
        setTimeout(retryBind, 100);
      }
    };
    retryBind();
  }

  ngOnDestroy(): void {
    clearTimeout(this.joinTimeout);
    window.removeEventListener('dyteError', this.rtkErrorHandler);
    if (this.rtkClient?.self?.roomJoined) {
      void this.rtkClient.leave();
    }
    sessionStorage.removeItem(`rtk_token_${this.meetingId}`);
  }
}
