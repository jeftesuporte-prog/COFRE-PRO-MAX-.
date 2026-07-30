# Cofre Pro Max — Como rodar no seu computador

O design não foi alterado — é exatamente o mesmo app que você já viu no chat.
Só empacotei tudo num projeto pronto pra rodar.

## Passo 1 — Instalar o Node.js (só na primeira vez)
Se você ainda não tem, baixe em: https://nodejs.org (escolha a versão "LTS")

## Passo 2 — Instalar as dependências do projeto
Abra o terminal dentro da pasta `cofre-pro-max` e rode:

```
npm install
```

## Passo 3 — Rodar o app
```
npm run dev
```

O terminal vai mostrar um link, algo como:
```
Local:   http://localhost:5173/
```

Copia esse link e cola no navegador (ou clica nele, se o terminal permitir).
O app vai abrir com internet de verdade — aí o cadastro e login vão
conversar direitinho com o seu Supabase, sem o erro "Failed to fetch"
que aparecia na prévia do chat.

## Estrutura do projeto
```
cofre-pro-max/
├── index.html          → página HTML base
├── package.json        → lista de dependências
├── vite.config.js       → configuração do Vite
└── src/
    ├── main.jsx          → ponto de entrada do React
    └── App.jsx           → o app inteiro (Login, Cadastro, Cofre, etc.)
```

## Antes de testar cadastro/login
Confirma que você já rodou o `schema.sql` no SQL Editor do Supabase
(se ainda não fez isso, veja as instruções que te mandei antes).

## Se der algum erro
- `npm: command not found` → o Node.js não foi instalado corretamente, reinstale.
- Tela em branco no navegador → confira o terminal, geralmente mostra o motivo do erro.
- "Failed to fetch" mesmo rodando local → confira se a URL/chave do Supabase em
  `src/App.jsx` (linhas `SUPABASE_URL` e `SUPABASE_ANON_KEY`) ainda estão corretas.
