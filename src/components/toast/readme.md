# mnt-toast-container



<!-- Auto Generated Below -->


## Properties

| Property   | Attribute  | Description | Type                                                                                              | Default                  |
| ---------- | ---------- | ----------- | ------------------------------------------------------------------------------------------------- | ------------------------ |
| `limit`    | `limit`    |             | `number`                                                                                          | `TOAST_DEFAULT_LIMIT`    |
| `position` | `position` |             | `"bottom-center" \| "bottom-left" \| "bottom-right" \| "top-center" \| "top-left" \| "top-right"` | `TOAST_DEFAULT_POSITION` |
| `stacked`  | `stacked`  |             | `boolean`                                                                                         | `true`                   |


## Methods

### `dismiss(id?: string) => Promise<void>`



#### Parameters

| Name | Type     | Description |
| ---- | -------- | ----------- |
| `id` | `string` |             |

#### Returns

Type: `Promise<void>`



### `dismissAll() => Promise<void>`



#### Returns

Type: `Promise<void>`



### `show(options: ToastOptions) => Promise<string>`



#### Parameters

| Name      | Type           | Description |
| --------- | -------------- | ----------- |
| `options` | `ToastOptions` |             |

#### Returns

Type: `Promise<string>`




## Dependencies

### Depends on

- [mnt-toast](.)

### Graph
```mermaid
graph TD;
  mnt-toast-container --> mnt-toast
  mnt-toast --> mnt-button
  mnt-toast --> mnt-icon
  mnt-toast --> mnt-button-icon
  mnt-button --> mnt-icon
  mnt-button-icon --> mnt-icon
  style mnt-toast-container fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
