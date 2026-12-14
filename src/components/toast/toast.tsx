import { Component, Element, Event, EventEmitter, Host, Method, Prop, State, Watch, h } from '@stencil/core';

import { classNames } from '../../utils/utils';
import type { ExtendedIconName } from '../icon/icon.types';
import {
  COMPONENT_PREFIX,
  TOAST_DEFAULT_DURATION,
  TOAST_HIDE_ANIMATION_DURATION_MS,
  toastDefaultIconMap,
  type ToastAction,
  type ToastElevation,
  type ToastHideDetail,
  type ToastStructure,
  type ToastVariant,
} from './toast.types';
import { resolveDuration } from './toast.utils';

@Component({
  tag: 'mnt-toast',
  styleUrl: 'toast.scss',
  shadow: false,
})
export class Toast {
  @Element() el!: HTMLElement;

  @Prop() label?: string;
  @Prop() description?: string;
  @Prop() structure: ToastStructure = 'default';
  @Prop() variant: ToastVariant = 'primary';
  @Prop() elevation: ToastElevation = 'medium';
  @Prop() icon?: ExtendedIconName | '';
  @Prop() dismiss: boolean = true;
  @Prop() duration: number = TOAST_DEFAULT_DURATION;
  @Prop() progress: boolean = false;
  @Prop() linkText?: string;
  @Prop() linkHref?: string;
  @Prop() actions?: ToastAction[];
  @Prop() toastId?: string;
  @Prop({ mutable: true, reflect: true }) open: boolean = true;

  @State() private paused = false;
  @State() private hasActionSlot = false;
  @State() private removing = false;

  @Event() toastShow!: EventEmitter<void>;
  @Event() toastHide!: EventEmitter<ToastHideDetail>;
  @Event() toastLinkClick!: EventEmitter<MouseEvent>;
  @Event() toastAction!: EventEmitter<{ label: string; index: number }>;

  private timeoutId?: number;
  private hideTimeoutId?: number;
  private hidePromise?: Promise<void>;
  private resolveHide?: () => void;
  private remaining = TOAST_DEFAULT_DURATION;
  private startedAt = 0;

  componentWillLoad() {
    this.syncActionSlot();
  }

  componentDidLoad() {
    if (this.open) {
      this.toastShow.emit();
      this.startTimer();
    }
  }

  disconnectedCallback() {
    this.clearTimer();
    this.clearHideAnimation();
  }

  @Watch('open')
  handleOpenChange(isOpen: boolean) {
    if (isOpen) {
      this.startTimer();
      return;
    }

    this.clearTimer();
  }

  @Watch('duration')
  handleDurationChange() {
    if (this.open) {
      this.startTimer();
    }
  }

  @Method()
  async show(): Promise<void> {
    this.clearHideAnimation();
    this.removing = false;
    this.el.classList.remove('mnt-toast--removing');
    this.el.style.removeProperty('--toast-height');
    this.open = true;
  }

  @Method()
  async hide(): Promise<void> {
    await this.close('programmatic');
  }

  private get resolvedIcon(): ExtendedIconName | undefined {
    if (this.icon === '') {
      return undefined;
    }

    return this.icon ?? toastDefaultIconMap[this.variant] ?? toastDefaultIconMap.primary;
  }

  private get isExpanded(): boolean {
    return this.structure === 'expanded' || Boolean(this.description) || Boolean(this.actions?.length) || this.hasActionSlot;
  }

  private get shouldAutoClose(): boolean {
    return resolveDuration(this.duration) > 0;
  }

  private syncActionSlot() {
    this.hasActionSlot = Boolean(this.el.querySelector('[slot="actions"]'));
  }

  private startTimer() {
    this.clearTimer();

    if (!this.shouldAutoClose) {
      return;
    }

    this.remaining = resolveDuration(this.duration);
    this.startedAt = Date.now();
    this.timeoutId = window.setTimeout(() => this.close('timeout'), this.remaining);
  }

  private clearTimer() {
    if (this.timeoutId !== undefined) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = undefined;
    }
  }

  private pauseTimer = () => {
    if (!this.shouldAutoClose || this.paused) {
      return;
    }

    this.paused = true;
    this.clearTimer();
    this.remaining = Math.max(this.remaining - (Date.now() - this.startedAt), 0);
  };

  private resumeTimer = () => {
    if (!this.paused) {
      return;
    }

    this.paused = false;

    if (!this.shouldAutoClose || !this.open) {
      return;
    }

    this.startedAt = Date.now();
    this.timeoutId = window.setTimeout(() => this.close('timeout'), this.remaining);
  };

  private close(reason: ToastHideDetail['reason']): Promise<void> {
    if (!this.open) {
      return Promise.resolve();
    }

    if (this.removing) {
      return this.hidePromise ?? Promise.resolve();
    }

    this.clearTimer();

    const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      this.finishHide(reason);
      return Promise.resolve();
    }

    const rect = this.el.getBoundingClientRect();
    this.el.style.setProperty('--toast-height', `${rect.height}px`);
    this.removing = true;
    this.el.classList.add('mnt-toast--removing');

    this.hidePromise = new Promise((resolve) => {
      this.resolveHide = resolve;
    });

    this.hideTimeoutId = window.setTimeout(() => this.finishHide(reason), TOAST_HIDE_ANIMATION_DURATION_MS);

    return this.hidePromise;
  }

  private finishHide(reason: ToastHideDetail['reason']) {
    this.hideTimeoutId = undefined;
    this.removing = false;
    this.el.classList.remove('mnt-toast--removing');
    this.open = false;
    this.el.style.removeProperty('--toast-height');
    this.toastHide.emit({ id: this.toastId, reason });
    this.resolveHide?.();
    this.resolveHide = undefined;
    this.hidePromise = undefined;
  }

  private clearHideAnimation() {
    if (this.hideTimeoutId !== undefined) {
      window.clearTimeout(this.hideTimeoutId);
      this.hideTimeoutId = undefined;
    }

    this.resolveHide?.();
    this.resolveHide = undefined;
    this.hidePromise = undefined;
  }

  private handleDismiss = () => {
    this.close('dismiss');
  };

  private handleLinkClick = (event: MouseEvent) => {
    this.toastLinkClick.emit(event);
  };

  private handleActionClick = (action: ToastAction, index: number) => {
    action.onClick?.();
    this.toastAction.emit({ label: action.label, index });
    this.close('action');
  };

  private renderLink() {
    if (!this.linkText) {
      return null;
    }

    if (this.linkHref) {
      return (
        <a
          class={`${COMPONENT_PREFIX}__link`}
          href={this.linkHref}
          onClick={this.handleLinkClick}
        >
          {this.linkText}
        </a>
      );
    }

    return (
      <button
        type="button"
        class={`${COMPONENT_PREFIX}__link`}
        onClick={this.handleLinkClick}
      >
        {this.linkText}
      </button>
    );
  }

  private renderActions() {
    return (
      <div class={`${COMPONENT_PREFIX}__actions`}>
        {this.actions?.map((action, index) => (
          <mnt-button
            label={action.label}
            variant="regular"
            color="neutral"
            size="small"
            onButtonClick={() => this.handleActionClick(action, index)}
          />
        ))}
        <slot
          name="actions"
          onSlotchange={() => this.syncActionSlot()}
        />
      </div>
    );
  }

  render() {
    const iconName = this.resolvedIcon;
    const duration = resolveDuration(this.duration);
    const role = this.variant === 'critical' || this.variant === 'warning' ? 'alert' : 'status';

    return (
      <Host
        hidden={!this.open}
        onMouseEnter={this.pauseTimer}
        onMouseLeave={this.resumeTimer}
        onFocusIn={this.pauseTimer}
        onFocusOut={this.resumeTimer}
      >
        <div
          class={classNames(
            COMPONENT_PREFIX,
            `${COMPONENT_PREFIX}--${this.variant}`,
            `${COMPONENT_PREFIX}--elevation-${this.elevation}`,
            this.isExpanded && `${COMPONENT_PREFIX}--expanded`,
            this.paused && `${COMPONENT_PREFIX}--paused`,
          )}
          role={role}
          aria-live={role === 'alert' ? 'assertive' : 'polite'}
        >
          <div class={`${COMPONENT_PREFIX}__header`}>
            <div class={`${COMPONENT_PREFIX}__content`}>
              {iconName && (
                <mnt-icon
                  icon={iconName}
                  size={20}
                  class={`${COMPONENT_PREFIX}__icon`}
                />
              )}
              <p class={`${COMPONENT_PREFIX}__label`}>{this.label ?? <slot />}</p>
              {this.renderLink()}
            </div>
            {this.dismiss && (
              <mnt-button-icon
                class={`${COMPONENT_PREFIX}__dismiss`}
                icon="close"
                size="tiny"
                color={this.variant}
                variant="plain"
                onButtonClick={this.handleDismiss}
                aria-label="Fechar"
              ></mnt-button-icon>
            )}
          </div>

          {this.isExpanded && (
            <div class={`${COMPONENT_PREFIX}__body`}>
              {this.description && <p class={`${COMPONENT_PREFIX}__description`}>{this.description}</p>}
              {(Boolean(this.actions?.length) || this.hasActionSlot) && this.renderActions()}
            </div>
          )}

          {this.progress && this.shouldAutoClose && (
            <div
              class={`${COMPONENT_PREFIX}__progress`}
              aria-hidden="true"
            >
              <div
                class={`${COMPONENT_PREFIX}__progress-bar`}
                style={{ animationDuration: `${duration}ms` }}
              />
            </div>
          )}
        </div>
      </Host>
    );
  }
}
