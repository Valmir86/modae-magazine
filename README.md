# Moda & Magazine — pacote inicial

Loja demonstrativa em React + Vite, preparada para publicação estática na Vercel.

## Executar localmente
1. Instale Node.js LTS.
2. Extraia o ZIP.
3. Abra a pasta no terminal.
4. Execute `npm install`.
5. Execute `npm run dev`.
6. Acesse o endereço local mostrado no terminal.

## Publicar na Vercel
1. Envie os arquivos deste projeto para um repositório GitHub.
2. Na Vercel, selecione **Add New Project** e importe o repositório.
3. Framework: Vite. Build command: `npm run build`. Output directory: `dist`.
4. Clique em Deploy.

## O que já funciona nesta versão
- Catálogo responsivo com categorias e busca.
- Produtos de demonstração.
- Seleção de cor e tamanho.
- Sacola com alteração de quantidade e subtotal.
- Cadastro simples demonstrativo de cliente.
- Painel administrativo visual com cadastro, edição e exclusão de produtos.
- Registro demonstrativo de pedidos.
- Persistência local no navegador via localStorage.

## Acesso administrativo de demonstração
- E-mail: `admin@modamagazine.com`
- Senha: `Moda@2026!`

**ATENÇÃO:** este login é apenas demonstrativo e está implementado no navegador. Não publique esta versão como loja de produção com dados reais ou acesso administrativo público. O localStorage é específico do navegador/dispositivo e não é um banco de dados compartilhado.

## O que falta configurar antes de vender de verdade
Esta entrega não processa pagamentos reais e não possui backend de produção. Para operar com clientes reais, é necessário:
- Configurar Supabase/PostgreSQL e mover cadastro, produtos, estoque e pedidos para o servidor.
- Implementar autenticação real com papéis de cliente e administrador.
- Proteger rotas e operações administrativas no backend.
- Integrar um provedor de pagamento (ex.: Mercado Pago ou Asaas), com credenciais guardadas em variáveis de ambiente e confirmação por webhook.
- Integrar cálculo de frete e política de entrega.
- Configurar domínio, e-mail transacional, LGPD e políticas comerciais.

Nunca coloque chaves secretas de pagamento no código frontend.

## Estrutura
- `src/main.jsx`: aplicação e funcionalidades demonstrativas.
- `src/style.css`: identidade visual e layout responsivo.
- `index.html`: metadados e ponto de entrada.

## Observação
Produtos, preços, estoque e pedidos iniciais são dados ilustrativos. Substitua-os pelos dados reais da loja.
