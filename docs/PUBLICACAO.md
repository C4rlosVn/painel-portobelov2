# Painel Porto Belo: como publicar

Orientações para a equipe de TI da Prefeitura.

## O que é

Site estático (HTML, CSS e JavaScript). Não usa banco de dados, PHP, Node nem senha. Basta copiar os arquivos da pasta `site` para o servidor web. Funciona na raiz do domínio ou em uma subpasta.

Não há cadastro nem gravação de dados no servidor. O chamado da Fiscalização é montado no aparelho do cidadão, que envia pelo próprio WhatsApp.

## O que o servidor precisa ter

1. **HTTPS válido (obrigatório).** Sem HTTPS, o navegador bloqueia a localização por GPS, a busca por voz e o funcionamento sem internet.
2. **Compressão gzip ou brotli** para HTML, CSS, JS e SVG. Sem ela o site fica cerca de 3 vezes maior.
3. **Tipos de arquivo:** `.webmanifest` como `application/manifest+json`, `.woff2` como `font/woff2` e `.svg` como `image/svg+xml`. O IIS pode responder erro 404 para tipos que não conhece.
4. **Cache:** `index.html` e `sw.js` com `Cache-Control: no-cache`. Os demais arquivos podem ficar alguns dias em cache.

### Exemplo para Apache (`.htaccess`)

```apache
AddType application/manifest+json .webmanifest
AddType font/woff2 .woff2
AddType image/svg+xml .svg
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript application/manifest+json image/svg+xml
</IfModule>
<IfModule mod_headers.c>
  <FilesMatch "^(index\.html|sw\.js)$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
</IfModule>
```

### Exemplo para IIS (`web.config`)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <staticContent>
      <remove fileExtension=".webmanifest" />
      <mimeMap fileExtension=".webmanifest" mimeType="application/manifest+json" />
      <remove fileExtension=".woff2" />
      <mimeMap fileExtension=".woff2" mimeType="font/woff2" />
    </staticContent>
    <urlCompression doStaticCompression="true" />
  </system.webServer>
  <location path="index.html">
    <system.webServer><staticContent><clientCache cacheControlMode="DisableCache" /></staticContent></system.webServer>
  </location>
  <location path="sw.js">
    <system.webServer><staticContent><clientCache cacheControlMode="DisableCache" /></staticContent></system.webServer>
  </location>
</configuration>
```

Os dois exemplos são pontos de partida e não foram testados no servidor da Prefeitura.

## Serviços externos

O navegador do cidadão acessa estes endereços. Se houver política de segurança (CSP), libere:

| Endereço | Para quê |
|---|---|
| `api.open-meteo.com` e `marine-api.open-meteo.com` | clima, ondas e temperatura do mar |
| `tile.openstreetmap.org` e `www.openstreetmap.org` | mapas |
| `wa.me` e `www.google.com/maps` | só como links, quando a pessoa toca |

Se clima ou mapa ficarem fora do ar, os telefones e a Fiscalização continuam funcionando. A Open-Meteo gratuita é para uso não comercial: confirme se o uso pela Prefeitura se enquadra nos termos.

CSP e permissões testadas com o site:

```
Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://tile.openstreetmap.org; connect-src 'self' https://api.open-meteo.com https://marine-api.open-meteo.com; frame-src https://www.openstreetmap.org
Permissions-Policy: geolocation=(self), microphone=(self)
```

## Na VPS (Docker)

O arquivo `deploy/compose.yml` publica o site num servidor com Docker, isolado dos outros sistemas. Ele baixa do GitHub só os arquivos do site, no commit indicado em `PAINEL_VERSAO`, e serve na porta 8080 com compressão, cache e cabeçalhos de segurança já configurados.

- **Pelo Gerenciador Docker da Hostinger:** projeto `painel-porto-belo`, com o conteúdo de `deploy/compose.yml`.
- **Pelo terminal:** `docker compose -f deploy/compose.yml up -d --wait`.
- **Atualizar:** envie as mudanças ao GitHub, troque o commit completo (40 caracteres) em `PAINEL_VERSAO` e publique o projeto de novo.

A porta 8080 responde só em HTTP. Nela os telefones, a busca por texto e o chamado funcionam, mas GPS, busca por voz e uso sem internet não. Para liberar tudo, coloque um proxy com HTTPS na frente, apontando para `127.0.0.1:8080`. Se outro site no mesmo domínio envia HSTS, o navegador força HTTPS também na porta 8080 e a página não abre: teste pelo IP do servidor (`http://IP:8080`).

O repositório precisa continuar público, porque o servidor baixa os arquivos sem senha.

## Conferir depois de publicar

- [ ] Abre com `https://` e sem aviso de segurança.
- [ ] No celular, ABRIR CHAMADO prepara a mensagem e abre o WhatsApp da Fiscalização.
- [ ] "Usar minha localização atual" pede permissão e marca o ponto no mapa.
- [ ] `/manifest.webmanifest` e `/sw.js` respondem 200.
- [ ] Depois da primeira visita, o site abre em modo avião.
- [ ] Teste de velocidade no endereço final: https://pagespeed.web.dev

## Como atualizar

1. Substitua os arquivos.
2. Troque o número de `VERSION` no começo do `sw.js` (por exemplo, de `pb-v8` para `pb-v9`).

Telefones e WhatsApp ficam em `js/fiscalizacao-contatos.js` (Fiscalização) e `js/data.js` (demais serviços).
