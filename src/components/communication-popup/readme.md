# mnt-communication-popup



<!-- Auto Generated Below -->


## Properties

| Property   | Attribute  | Description                                                                                                                 | Type                   | Default |
| ---------- | ---------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------- |
| `blocks`   | --         | Blocos JSON. Bloco desconhecido ou malformado é ignorado.                                                                   | `CommunicationBlock[]` | `[]`    |
| `template` | `template` | Template da comunicação. O MVP tem um layout só: o nome vira `data-template` e um template desconhecido usa o mesmo layout. | `string`               | `''`    |


## Events

| Event          | Description                                                  | Type                                          |
| -------------- | ------------------------------------------------------------ | --------------------------------------------- |
| `popupAction`  | O usuário clicou em um bloco de botão ou em um link do HTML. | `CustomEvent<CommunicationPopupActionDetail>` |
| `popupDismiss` | O usuário fechou sem clicar em um botão do conteúdo.         | `CustomEvent<void>`                           |
| `popupView`    | O pop-up foi exibido.                                        | `CustomEvent<void>`                           |


## Dependencies

### Depends on

- [mnt-button](../button)
- [mnt-icon](../icon)

### Graph
```mermaid
graph TD;
  mnt-communication-popup --> mnt-button
  mnt-communication-popup --> mnt-icon
  mnt-button --> mnt-icon
  style mnt-communication-popup fill:#f9f,stroke:#333,stroke-width:4px
```

----------------------------------------------

*Built with [StencilJS](https://stenciljs.com/)*
