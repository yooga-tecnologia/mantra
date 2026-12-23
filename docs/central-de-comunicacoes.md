# Widget da Central de Comunicações

Um widget só para todos os produtos da Yooga. O produto avisa que algo aconteceu (`login` ou `route_view`), a node-api responde com no máximo uma comunicação e o widget mostra o pop-up.

O widget não decide nada: público, recorrência, prioridade e limite por sessão são do servidor. Ele também só fala com a node-api, nunca com o nest-customers-api.

## Instalação

O pacote fica no GitHub Packages. O `.npmrc` do projeto precisa ter:

```ini
@yooga-tecnologia:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

O widget existe a partir da versão 3.1.0 do Mantra.

**Projeto sem Mantra ou com Mantra 3.x:**

```bash
npm install @yooga-tecnologia/mantra@^3.1.0
```

```ts
import { createCommunicationsWidget } from '@yooga-tecnologia/mantra/communications';
```

**Projeto com Mantra 2.x (caso do Ionic):** instale a 3.x com um apelido, ao lado da 2.x. As telas do app continuam na versão atual.

```bash
npm install @yooga-tecnologia/mantra-communications@npm:@yooga-tecnologia/mantra@^3.1.0
```

```ts
import { createCommunicationsWidget } from '@yooga-tecnologia/mantra-communications/communications';
```

As duas versões convivem na mesma página porque o widget usa tags e classes próprias (`mntc-*`), separadas das do Mantra do app (`mnt-*`).

**Projeto sem bundler:** copie `communications/index.umd.js` do pacote para os arquivos estáticos do projeto. O GitHub Packages não serve arquivos por CDN.

```html
<script src="/assets/mantra-communications.umd.js"></script>
<script>
  const widget = MantraCommunications.createCommunicationsWidget({ /* opções */ });
</script>
```

A fonte é a Poppins que a página já carrega. Sem ela, o pop-up usa a sans-serif do sistema.

## Uso

```ts
const widget = createCommunicationsWidget({
  baseUrl: 'https://api4.yooga.com.br',
  token: () => localStorage.getItem('token'),
  platform: 'web',
  version: '2026.21.0',
});

widget.track('login');
widget.track('route_view', { route: '/pedidos' });

// No logout
widget.destroy();
```

### Opções

| Opção | Obrigatória | O que é |
| --- | --- | --- |
| `baseUrl` | sim | URL da node-api do ambiente, com ou sem `/` no final |
| `token` | sim | JWT do produto, sem `Bearer`. Aceita texto ou função, síncrona ou assíncrona. Prefira a função: ela é lida a cada chamada e acompanha a renovação do token. Sem token, o widget não chama a node-api |
| `platform` | sim | Onde o app roda: `android`, `ios`, `electron` ou `web`. São os mesmos nomes que o editor usa no público da comunicação. Produto que só roda no navegador usa `web` |
| `version` | não | Versão do produto, enviada no header `version`. Com ela, a node-api confere se a sessão do JWT foi revogada. Envie a mesma que o produto já manda nas outras chamadas |
| `context` | não | Dados enviados em todo evento |
| `onAction(url)` | não | Abre o link do botão. Sem ela, link `http(s)` abre em nova aba e caminho interno (`/pedidos`) recarrega a página nesse endereço. Em SPA, use para navegar pelo router |
| `onError(erro)` | não | Recebe falhas de rede, de autenticação e de configuração. Sem ela, viram `console.warn` |

### `baseUrl` por ambiente

É sempre a node-api, a mesma `api_url` do app Ionic:

| Ambiente | `baseUrl` |
| --- | --- |
| Local | `http://localhost:3333` |
| Develop | `https://develop.api.yooga.internal` |
| Homologação | `https://homolog.api.yooga.internal` |
| Produção | `https://api4.yooga.com.br` |

### Eventos

| Evento | Quando chamar |
| --- | --- |
| `track('login', contexto?)` | Uma vez, depois que o JWT estiver disponível |
| `track('route_view', { route })` | A cada troca de rota |

- `track` devolve uma Promise que nunca rejeita. Não precisa de `await` nem de `try/catch`.
- Os eventos são tratados um por vez, então `login` seguido de `route_view` não abre dois pop-ups.
- Com um pop-up aberto, novos eventos são ignorados e não chegam à node-api.
- Se o usuário trocar de rota antes da resposta, a comunicação da rota anterior é descartada, sem `view`. Por isso, o servidor deve contar a exibição no `view`, nunca no `next`.

O widget registra sozinho as interações: `view` ao exibir, `click` no botão e `dismiss` ao fechar no X ou com Esc. Cada pop-up termina em `click` ou `dismiss`, nunca nos dois. O próximo evento só é enviado depois que esse desfecho chega à node-api.

Em link interno, o widget envia o `click` antes de chamar `onAction`. Com `token` assíncrono, essa espera é de no máximo 1 segundo. Se o `onAction` recarregar a página em vez de usar o router, o `click` pode se perder.

Em WebView sem `showModal` (iOS anterior ao 15.4), o pop-up aparece sem o fundo escurecido, e a página atrás dele continua clicável.

## Exemplo: Ionic (Angular)

```ts
import { Injectable, NgZone } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { Platform } from '@ionic/angular';
import { createCommunicationsWidget } from '@yooga-tecnologia/mantra-communications/communications';
import type { CommunicationPlatform, CommunicationsWidget } from '@yooga-tecnologia/mantra-communications/communications';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

import { environment } from 'src/environments/environment';

@Injectable({ providedIn: 'root' })
export class CommunicationsService {
  private widget?: CommunicationsWidget;
  private routes?: Subscription;

  constructor(private router: Router, private zone: NgZone, private platform: Platform) {}

  /** Chame ao entrar no app com o token salvo. `isLogin` separa o login de uma sessão restaurada. */
  start(isLogin: boolean) {
    this.stop();

    const widget = createCommunicationsWidget({
      baseUrl: environment.api_url,
      token: () => localStorage.getItem('token'),
      platform: this.getPlatform(),
      version: environment.version,
      onAction: (url) => (url.startsWith('/') ? this.zone.run(() => this.router.navigateByUrl(url)) : window.open(url, '_blank', 'noopener')),
    });

    this.widget = widget;
    if (isLogin) widget.track('login');

    this.routes = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => widget.track('route_view', { route: event.urlAfterRedirects }));

    // A tela atual já navegou antes da inscrição acima.
    if (this.router.navigated) widget.track('route_view', { route: this.router.url });
  }

  /** Chame no logout. */
  stop() {
    this.routes?.unsubscribe();
    this.widget?.destroy();
  }

  /** No app desktop, o Capacitor responde `web`, então o Electron vem antes. */
  private getPlatform(): CommunicationPlatform {
    return this.platform.is('electron') ? 'electron' : (Capacitor.getPlatform() as CommunicationPlatform);
  }
}
```

## Outros produtos

O código é o mesmo. Produto web usa `platform: 'web'`. Mudam só a origem do token e o router usado em `onAction`:

```ts
const widget = createCommunicationsWidget({
  baseUrl: NODE_API_URL,
  token: () => session.getToken(),
  platform: 'web',
  onAction: (url) => (url.startsWith('/') ? router.push(url) : window.open(url, '_blank', 'noopener')),
});
```

## Contrato com a node-api

As rotas e os formatos ficam só em [`src/communications/contract.ts`](https://github.com/yooga-tecnologia/mantra/blob/main/src/communications/contract.ts).

> As rotas ainda não existem na node-api (TOP-1761). O formato abaixo é o que o widget espera. Se a ponte sair diferente, ajuste esse arquivo.

Toda chamada leva `Authorization: Bearer <jwt>` e, se informado, o header `version`.

**`POST /communications/next`**

```json
{ "event": "route_view", "platform": "android", "context": { "route": "/pedidos" } }
```

Resposta com comunicação:

```json
{
  "communication": {
    "id": 42,
    "template": "popup",
    "blocks": [
      { "type": "text", "variant": "title", "text": "Chegou o novo painel" },
      { "type": "text", "text": "Acompanhe tudo em uma tela só." },
      { "type": "list", "items": ["Pedidos em tempo real", "Filtro por canal"] },
      { "type": "quote", "text": "Economizo uma hora por dia.", "author": "Ana" },
      { "type": "image", "url": "https://exemplo.com/painel.png", "alt": "Tela do painel" },
      { "type": "button", "label": "Conhecer", "url": "/pedidos" }
    ]
  }
}
```

Sem comunicação: `{ "communication": null }` ou `204`.

**`POST /communications/:id/interaction`**

```json
{ "type": "view", "platform": "android" }
```

`type` é `view`, `click` ou `dismiss`. O corpo da resposta é ignorado.

### Blocos

| Tipo | Campos |
| --- | --- |
| `text` | `text`, `variant?` (`title` ou `body`) |
| `list` | `items` (textos) |
| `quote` | `text`, `author?` |
| `image` | `url` (`http(s)`), `alt?` |
| `button` | `label`, `url?` (`http(s)` ou caminho com `/`). Sem `url`, só fecha |
| `html` | `html` (texto) |

O bloco `html` aceita tags, `<style>` e estilo inline. O widget remove script, evento inline (`onclick`), formulário e iframe com o [DOMPurify](https://github.com/cure53/DOMPurify). O CSS do bloco vale só dentro dele, então regras para `body` ou `html` não têm efeito. O `href` dos links vira `data-href`, então use `a` no CSS em vez de `a:link` ou `a[href]`. Clicar num link `http(s)` ou de caminho interno conta como `click`, fecha o pop-up e chama `onAction`, como o botão. Outros links, como `mailto:`, não fazem nada.

Nos outros blocos, HTML aparece como texto. Bloco desconhecido, malformado ou com link inseguro é ignorado, e uma comunicação sem nenhum bloco válido não é exibida. O MVP tem um layout só, usado para qualquer valor de `template`.

Para pré-visualizar os blocos sem chamar a node-api, use o componente `<mnt-communication-popup>` do Mantra 3.x com as propriedades `template` e `blocks`.
