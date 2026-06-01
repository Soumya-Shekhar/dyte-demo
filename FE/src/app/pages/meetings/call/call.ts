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

  private dyteErrorHandler = (event: Event): void => {
    const detail = (event as CustomEvent).detail;
    console.error('Dyte error:', detail);
    const message = detail?.message ?? detail?.toString?.() ?? 'Dyte error';
    if (String(message).includes('401')) {
      this.error.set('Session expired. Go back to the lobby and join again.');
    }
  };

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
    window.removeEventListener('dyteError', this.dyteErrorHandler);
    if (this.dyteClient?.self?.roomJoined) {
      void this.dyteClient.leave();
    }
    sessionStorage.removeItem(`dyte_token_${this.meetingId}`);
  }
}
