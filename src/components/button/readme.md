# mnt-button-icon



<!-- Auto Generated Below -->


## Properties

| Property            | Attribute  | Description | Type                                                                                          | Default     |
| ------------------- | ---------- | ----------- | --------------------------------------------------------------------------------------------- | ----------- |
| `color`             | `color`    |             | `"critical" \| "neutral" \| "primary" \| "secondary" \| "success" \| "tertiary" \| "warning"` | `'neutral'` |
| `disabled`          | `disabled` |             | `boolean`                                                                                     | `false`     |
| `icon` _(required)_ | `icon`     |             | `string`                                                                                      | `undefined` |
| `size`              | `size`     |             | `"large" \| "medium" \| "small" \| "tiny"`                                                    | `'medium'`  |
| `variant`           | `variant`  |             | `"emphasis" \| "filter" \| "link" \| "plain" \| "regular" \| "stroke"`                        | `'regular'` |


## Events

| Event         | Description | Type                      |
| ------------- | ----------- | ------------------------- |
| `buttonClick` |             | `CustomEvent<MouseEvent>` |


## Shadow Parts

| Part       | Description |
| ---------- | ----------- |
| `"button"` |             |


## Dependencies

### Used by

 - [mnt-date-picker](../date-picker)
 - [mnt-field-number](../field-number)
 - [mnt-toast](../toast)

### Depends on

- [mnt-icon](../icon)

### Graph
```mermaid
graph TD;
  mnt-button-icon --> mnt-icon
  mnt-date-picker --> mnt-button-icon
  mnt-field-number --> mnt-button-icon
  mnt-toast --> mnt-button-icon
  style mnt-button-icon fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
