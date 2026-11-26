# mnt-field-text



<!-- Auto Generated Below -->


## Properties

| Property        | Attribute         | Description | Type                             | Default                   |
| --------------- | ----------------- | ----------- | -------------------------------- | ------------------------- |
| `fullWidth`     | `full-width`      |             | `boolean`                        | `false`                   |
| `items`         | `items`           |             | `OptionsListRawItem[] \| string` | `'[]'`                    |
| `labelText`     | `label-text`      |             | `string`                         | `undefined`               |
| `name`          | `name`            |             | `string`                         | `undefined`               |
| `noResultsText` | `no-results-text` |             | `string`                         | `DEFAULT_NO_RESULTS_TEXT` |
| `placeholder`   | `placeholder`     |             | `string`                         | `undefined`               |
| `searchable`    | `searchable`      |             | `boolean`                        | `false`                   |
| `value`         | `value`           |             | `string`                         | `undefined`               |


## Events

| Event          | Description | Type                                   |
| -------------- | ----------- | -------------------------------------- |
| `optionSelect` |             | `CustomEvent<OptionsListChangeDetail>` |


## Dependencies

### Depends on

- [mnt-icon](../icon)

### Graph
```mermaid
graph TD;
  mnt-options-list --> mnt-icon
  style mnt-options-list fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
