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
import { DyteMeeting } from '@dytesdk/angular-ui-kit';
import DyteClient from '@dytesdk/web-core';

/**
 * Correct flow when using <dyte-meeting> with setup screen:
 * 1. DyteClient.init({ authToken }) — do NOT call join() here
 * 2. Bind [meeting] to <dyte-meeting>
 * 3. User completes setup screen → UI kit calls meeting.joinRoom()
 */
@Component({
  selector: 'app-meeting-call',
  imports: [DyteMeeting, RouterLink],
  templateUrl: './call.html',
  styleUrl: './call.scss',
})
export class MeetingCall implements AfterViewInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('dyteMeetingRef') meetingComponent?: DyteMeeting;

  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected meetingId = '';

  protected dyteClient?: DyteClient;
  private joinTimeout?: ReturnType<typeof setTimeout>;

  private dyteErrorHandler = (event: Event): void => {
    const detail = (event as CustomEvent).detail;
    console.error('Dyte error:', detail);
    const message = detail?.message ?? detail?.toString?.() ?? 'Dyte error';
    if (String(message).includes('401')) {
      this.error.set('Session expired. Go back to the lobby and join again.');
    }
  };

  private showJoinError(message: string): void {
    if (!this.error()) {
      this.error.set(message);
      this.dyteClient = undefined;
      this.cdr.detectChanges();
    }
  }

  async ngAfterViewInit(): Promise<void> {
    this.meetingId = this.route.snapshot.paramMap.get('id') ?? '';
    const authToken = sessionStorage.getItem(`dyte_token_${this.meetingId}`);
    if (!authToken) {
      this.loading.set(false);
      this.error.set('No call token. Go to the lobby and click Join video call first.');
      return;
    }

    window.addEventListener('dyteError', this.dyteErrorHandler);

    try {
      const meeting = await DyteClient.init({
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
              'Go back to the lobby and retry, or check the Dyte dashboard.',
            );
          }
        }, 8000);
        return result;
      };

      // Important: do not call meeting.join() / joinRoom() — setup screen does that
      this.dyteClient = meeting;
      this.loading.set(false);
      this.cdr.detectChanges();

      // Wait for template to render the dyte-meeting element
      await new Promise((resolve) => setTimeout(resolve, 0));
      this.bindMeetingToUiKit(meeting);
    } catch (e) {
      this.loading.set(false);
      this.error.set(e instanceof Error ? e.message : 'Failed to start Dyte call');
      this.cdr.detectChanges();
    }
  }

  private bindMeetingToUiKit(meeting: DyteClient): void {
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
    window.removeEventListener('dyteError', this.dyteErrorHandler);
    if (this.dyteClient?.self?.roomJoined) {
      void this.dyteClient.leave();
    }
    sessionStorage.removeItem(`dyte_token_${this.meetingId}`);
  }
}
