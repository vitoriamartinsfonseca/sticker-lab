# Sticker Lab

Biblioteca de adesivos de eventos em PNG transparente para os Stories do Instagram.

## Rodar

```bash
ADMIN_PASSWORD='sua-senha' npm start
```

Abra http://localhost:3000. Não há dependências para instalar (Node 18 ou mais novo).

## Publicar

Use qualquer hospedagem de Node ou Docker que ofereça **HTTPS** e **disco persistente**.

- Comando de início: `npm start`
- `ADMIN_PASSWORD`: senha do painel (obrigatória na prática; sem ela, uma senha aleatória aparece no log a cada início)
- `DATA_DIR`: pasta no disco persistente, por exemplo `/data`. Sem disco persistente, os adesivos enviados somem a cada nova publicação.

O HTTPS é obrigatório: celulares só permitem copiar imagens em páginas seguras.

## Onde fica cada coisa

- `public/index.html`: o aplicativo e o painel
- `public/tipo.js`: motor do editor de texto (leitura de fontes, efeitos e exportação)
- `public/catalog.json`, `fonts.json` e `styles.json`: adesivos, fontes e modelos iniciais, carregados só no primeiro início
- `public/fonts/`: fontes de exemplo do Google Fonts (licença SIL OFL 1.1), reduzidas aos caracteres latinos
- `server.js`: API, senha e arquivos enviados
- `tools/`: scripts que desenharam os adesivos (`sub018.js` e `acabamento.py` para a SUB 018; não são usados pelo app)

## Fontes dos eventos

Envie TTF ou OTF em Administração, Fontes. Os modelos prontos sem fonte fixa passam a usar a fonte marcada como principal. As fontes enviadas ficam acessíveis no navegador de quem abre o app: confira se a licença permite uso na web.
