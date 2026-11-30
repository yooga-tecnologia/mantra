import { Component, Element, Host, Prop, Event, EventEmitter, h, State, Watch } from '@stencil/core';

import { classNames, setComponentClass } from '../../../utils/utils';
import { TabItem } from './tab-item-group.types';
import { TabItemGroupProps } from './tab-item-group.types';

@Component({
  tag: 'mnt-tab-item-group',
  styleUrl: 'tab-item-group.scss',
  shadow: false,
})
export class TabItemGroup {
  @Element() el!: HTMLElement;

  @Prop() tabs!: TabItem[] | string;
  @Prop() selectedId?: string;
  @Prop() orientation: TabItemGroupProps['orientation'] = 'horizontal';
  /** Divides the container into equal sections, one per tab, while they fit. */
  @Prop() fullWidth: TabItemGroupProps['fullWidth'] = false;

  @State() isScrollable = false;

  private resizeObserver?: ResizeObserver;

  private get parsedTabs(): TabItem[] {
    if (typeof this.tabs === 'string') {
      try {
        return JSON.parse(this.tabs);
      } catch (e) {
        console.error('Failed to parse tabs:', e);
        return [];
      }
    }
    return this.tabs || [];
  }

  @Event() tabChange!: EventEmitter<string>;

  @State() internalSelectedId: string = '';

  componentWillLoad() {
    this.updateSelectedId();
  }

  componentDidLoad() {
    if (typeof ResizeObserver === 'undefined') return;

    this.resizeObserver = new ResizeObserver(() => this.updateScrollable());
    this.observeContainer();
  }

  componentDidRender() {
    this.observeContainer();
  }

  connectedCallback() {
    this.observeContainer();
  }

  disconnectedCallback() {
    this.resizeObserver?.disconnect();
  }

  private get container(): HTMLElement | null {
    return this.el.querySelector(`.${this.groupClass}`);
  }

  private observeContainer() {
    const container = this.container;
    if (!this.resizeObserver || !container) return;

    this.resizeObserver.observe(this.el);
    this.resizeObserver.observe(container);
  }

  // The offset padding is subtracted so adding it does not keep the group scrollable on its own.
  private updateScrollable() {
    const container = this.container;
    if (!container) return;

    const offset = parseFloat(getComputedStyle(container).paddingLeft) || 0;
    this.isScrollable = container.offsetWidth - offset > this.el.clientWidth;
  }

  @Watch('tabs')
  @Watch('selectedId')
  onTabsOrSelectedIdChange() {
    this.updateSelectedId();
  }

  private updateSelectedId() {
    const tabs = this.parsedTabs;
    if (this.selectedId !== undefined) {
      this.internalSelectedId = this.selectedId;
    } else if (tabs && tabs.length > 0) {
      // Select first non-disabled tab, or first tab if all are disabled
      const firstEnabledTab = tabs.find((tab: TabItem) => !tab.disabled);
      this.internalSelectedId = firstEnabledTab ? firstEnabledTab.id : tabs[0].id;
    }
  }

  private handleTabClick = (event: CustomEvent<string>) => {
    const tabId = event.detail;
    this.internalSelectedId = tabId;
    this.tabChange.emit(tabId);
  };

  get groupClass() {
    return setComponentClass('tab-item-group', this.orientation);
  }

  private renderTabItem(tab: TabItem) {
    return (
      <mnt-tab-item
        tabId={tab.id}
        label={tab.label}
        icon={tab.icon}
        selected={this.internalSelectedId === tab.id}
        disabled={tab.disabled}
        orientation={this.orientation}
        onTabItemClick={this.handleTabClick}
      />
    );
  }

  render() {
    const tabs = this.parsedTabs;
    if (!tabs || tabs.length === 0) {
      return null;
    }

    return (
      <Host>
        <div
          class={classNames(
            this.groupClass,
            this.fullWidth && setComponentClass('tab-item-group', 'full-width'),
            this.isScrollable && setComponentClass('tab-item-group', 'scrollable'),
          )}
          part="tab-group"
        >
          {tabs.map((tab: TabItem) => this.renderTabItem(tab))}
        </div>
      </Host>
    );
  }
}
