import { Component, Element, Host, Listen, Method, Prop, State, Watch, h } from '@stencil/core';

import {
  TOAST_DEFAULT_LIMIT,
  TOAST_DEFAULT_POSITION,
  type ToastHideDetail,
  type ToastItem,
  type ToastOptions,
  type ToastPosition,
} from './toast.types';
import { createToastId } from './toast.utils';

@Component({
  tag: 'mnt-toast-container',
  styleUrl: 'toast-container.scss',
  shadow: false,
})
export class ToastContainer {
  @Element() el!: HTMLElement;

  @Prop({ mutable: true, reflect: true }) position: ToastPosition = TOAST_DEFAULT_POSITION;
  @Prop() limit: number = TOAST_DEFAULT_LIMIT;
  @Prop() stacked: boolean = true;

  @State() private items: ToastItem[] = [];

  @Watch('position')
  handlePositionChange() {
    this.el.className = `mnt-toast-container--${this.position}`;
  }

  componentWillLoad() {
    this.handlePositionChange();
  }

  @Listen('toastHide')
  handleToastHide(event: CustomEvent<ToastHideDetail>) {
    const id = event.detail?.id;
    if (!id) {
      return;
    }

    this.items = this.items.filter((item) => item.id !== id);
  }

  @Method()
  async show(options: ToastOptions): Promise<string> {
    if (options.position) {
      this.position = options.position;
    }

    const item: ToastItem = {
      ...options,
      id: options.id ?? createToastId(),
      label: options.label,
    };

    const nextItems = this.stacked ? [item, ...this.items.filter((current) => current.id !== item.id)] : [item];
    const limit = Math.max(Number(this.limit) || TOAST_DEFAULT_LIMIT, 1);
    this.items = nextItems.slice(0, limit);

    return item.id;
  }

  @Method()
  async dismiss(id?: string): Promise<void> {
    if (!id) {
      await this.dismissAll();
      return;
    }

    const toast = Array.from(this.el.querySelectorAll('mnt-toast')).find((item) => item.toastId === id);

    if (toast) {
      await toast.hide();
      return;
    }

    this.items = this.items.filter((item) => item.id !== id);
  }

  @Method()
  async dismissAll(): Promise<void> {
    const toasts = Array.from(this.el.querySelectorAll('mnt-toast'));

    if (toasts.length === 0) {
      this.items = [];
      return;
    }

    await Promise.all(toasts.map((toast) => toast.hide()));
  }

  render() {
    return (
      <Host class={`mnt-toast-container--${this.position}`}>
        {this.items.map((item) => (
          <mnt-toast
            key={item.id}
            toastId={item.id}
            label={item.label}
            description={item.description}
            structure={item.structure ?? (item.description || item.actions?.length ? 'expanded' : 'default')}
            variant={item.variant ?? 'primary'}
            elevation={item.elevation ?? 'medium'}
            icon={item.icon}
            dismiss={item.dismiss ?? true}
            duration={item.duration}
            progress={item.progress ?? false}
            linkText={item.linkText}
            linkHref={item.linkHref}
            actions={item.actions}
            open={true}
          />
        ))}
      </Host>
    );
  }
}
