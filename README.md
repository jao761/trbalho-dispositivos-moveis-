
# Aplicativo de Gestão e Geração de Orçamentos

Aplicativo mobile desenvolvido para pequenos negócios e profissionais autônomos que precisam criar, gerenciar e acompanhar orçamentos comerciais.

O objetivo do projeto é substituir processos manuais de elaboração de orçamentos, geralmente realizados por meio de planilhas, documentos de texto ou papel, por um fluxo estruturado em um aplicativo. A solução permite cadastrar clientes, consultar produtos, selecionar itens, calcular valores automaticamente e gerar documentos em PDF para compartilhar com os clientes.

Além da criação de orçamentos, o sistema contempla outras etapas do processo comercial, como histórico de clientes, acompanhamento de propostas, conversão em pedidos e registro de pagamentos.

A arquitetura foi projetada para suportar múltiplas empresas na mesma plataforma, mantendo os dados de cada organização isolados.

> **Estado do projeto:** protótipo funcional desenvolvido em contexto acadêmico. Os principais fluxos estão implementados e foram submetidos a validações técnicas. Entretanto, o sistema ainda possui limitações e não está homologado para implantação em produção.

---

## Índice

- [Funcionalidades](#funcionalidades)
- [Fluxo principal](#fluxo-principal)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Pré-requisitos](#pré-requisitos)
- [Execução local](#execução-local)
- [Configuração do aplicativo mobile](#configuração-do-aplicativo-mobile)
- [Documentação das APIs](#documentação-das-apis)
- [Testes e validação](#testes-e-validação)
- [Catálogo de produtos](#catálogo-de-produtos)
- [Limitações e segurança](#limitações-e-segurança)
- [Evoluções futuras](#evoluções-futuras)
- [Documentação complementar](#documentação-complementar)
- [Projeto acadêmico](#projeto-acadêmico)

---

## Funcionalidades

### Autenticação e gerenciamento de contas

- Cadastro de usuários.
- Login e autenticação.
- Autenticação baseada em JWT.
- Cadastro e gerenciamento de dados da empresa.
- Associação de usuários às respectivas empresas.
- Controle de acesso e isolamento de dados entre organizações.
- Armazenamento seguro da sessão no dispositivo utilizando `expo-secure-store`.

**Pendente:** recuperação de senha e fluxo completo de redefinição de credenciais.

### Clientes

- Cadastro de clientes.
- Edição de clientes.
- Consulta e pesquisa de clientes.
- Visualização do histórico comercial.
- Consulta dos orçamentos relacionados a cada cliente.

### Orçamentos

- Criação e edição de orçamentos.
- Seleção e associação de clientes.
- Pesquisa de produtos.
- Adição de produtos e serviços.
- Edição de quantidades.
- Definição de preços unitários.
- Aplicação de descontos.
- Cálculo automático de subtotais.
- Cálculo automático do valor total.
- Inserção de observações.
- Definição de prazo de validade.
- Alteração e acompanhamento do status do orçamento.
- Histórico de alterações e eventos.
- Visualização dos orçamentos em formato de documento.

### Produtos e catálogo

- Pesquisa de produtos por nome.
- Consulta de informações dos produtos.
- Consulta de preços.
- Consulta de categorias.
- Consulta de disponibilidade e estoque, conforme os dados disponibilizados pela API.
- Integração com uma API própria de produtos.
- Utilização de um catálogo centralizado para composição dos orçamentos.

**Observação:** os preços, estoques e demais indicadores da carga de demonstração não representam informações comerciais reais ou atualizadas de mercado.

### Documentos e compartilhamento

- Geração de orçamentos em PDF.
- Visualização dos documentos gerados.
- Salvamento e download dos documentos.
- Compartilhamento de orçamentos.
- Utilização dos recursos de compartilhamento disponíveis no dispositivo, incluindo aplicativos compatíveis como WhatsApp e e-mail.

A geração dos documentos utiliza `expo-print`, enquanto o compartilhamento é realizado por meio de `expo-sharing`.

### Pedidos

- Conversão de orçamentos aprovados em pedidos.
- Registro de pedidos.
- Consulta de pedidos.
- Acompanhamento do status dos pedidos.
- Integração com o fluxo de pagamentos.

### Pagamentos

- Criação de registros de pagamentos.
- Consulta de pagamentos.
- Acompanhamento do status dos pagamentos.
- Recebimento de atualizações por meio de webhooks.
- Tratamento de eventos duplicados utilizando idempotência.

A implementação atual contempla os fluxos internos de pagamentos. A integração com um gateway financeiro externo ainda não deve ser considerada disponível.

---

## Fluxo principal

O fluxo comercial proposto pelo aplicativo segue as seguintes etapas:

```text
Cadastro / Login
       |
       v
    Dashboard
       |
       v
Seleção do Cliente
       |
       v
  Novo Orçamento
       |
       v
Pesquisa de Produtos
       |
       v
Seleção dos Produtos
       |
       v
Definição de Quantidades
       |
       v
Definição de Preços
       |
       v
Aplicação de Descontos
       |
       v
 Cálculo do Total
       |
       v
Visualização do Orçamento
       |
       v
   Geração do PDF
       |
       v
  Compartilhamento
       |
       v
Aprovação do Orçamento
       |
       v
      Pedido
       |
       v
    Pagamento
       |
       v
Possível Integração com
Serviços de Compra Externos
```

---

## Arquitetura

O sistema utiliza uma arquitetura baseada em serviços REST, separando as responsabilidades do aplicativo mobile e dos serviços de backend.

A solução é composta por quatro APIs:

| Serviço | Responsabilidade | Porta local |
|---|---|---:|
| Core API | Autenticação, empresas, clientes, orçamentos, dashboard e histórico | 8000 |
| Order API | Pedidos e conversão de orçamentos aprovados | 8001 |
| Payment API | Pagamentos e webhooks | 8002 |
| Product API | Catálogo, pesquisa e consulta de produtos | 8050 |

As três APIs de negócio utilizam PostgreSQL, com os bancos lógicos `business_db` e `commerce_db`.

A Product API possui uma infraestrutura separada, utilizando outro contêiner PostgreSQL.

### Diagrama da arquitetura

```mermaid
flowchart TB
    APP[Aplicativo Mobile<br/>Expo + React Native]

    subgraph BUSINESS["Ambiente: orcamento-app"]
        CORE[Core API<br/>Autenticação, Empresas,<br/>Clientes e Orçamentos]
        ORDER[Order API<br/>Pedidos]
        PAYMENT[Payment API<br/>Pagamentos e Webhooks]
        DB[(PostgreSQL 16<br/>business_db e commerce_db)]

        CORE --> DB
        ORDER --> DB
        PAYMENT --> DB
    end

    subgraph CATALOG["Ambiente: api-ingestion"]
        PRODUCT[Product API<br/>Catálogo de Produtos]
        PDB[(PostgreSQL 16<br/>Banco do Catálogo)]

        PRODUCT --> PDB
    end

    APP --> CORE
    APP --> ORDER
    APP --> PAYMENT
    APP --> PRODUCT
```

O diagrama representa a organização lógica dos serviços e bancos de dados configurados no ambiente de desenvolvimento. Não representa uma infraestrutura de produção.

---

## Tecnologias

### Aplicativo mobile

| Tecnologia | Utilização |
|---|---|
| React Native | Desenvolvimento da aplicação mobile |
| Expo SDK 58 | Ambiente e ferramentas de desenvolvimento |
| TypeScript | Linguagem de programação |
| React | Construção da interface |
| Expo Router | Navegação entre telas |
| Expo Secure Store | Armazenamento seguro da sessão |
| Expo Print | Geração de documentos PDF |
| Expo Sharing | Compartilhamento de documentos |

### Backend

| Tecnologia | Utilização |
|---|---|
| Python 3.12 | Linguagem dos serviços backend |
| FastAPI | Desenvolvimento das APIs REST |
| SQLAlchemy | ORM e acesso ao banco de dados |
| PostgreSQL 16 | Persistência dos dados |
| Alembic | Gerenciamento de migrações |
| JWT | Autenticação e autorização |
| Pytest | Testes automatizados |
| HTTPX | Testes e requisições HTTP |

### Infraestrutura e ferramentas

| Tecnologia | Utilização |
|---|---|
| Docker | Containerização dos serviços |
| Docker Compose | Orquestração do ambiente local |
| Node.js | Ambiente JavaScript |
| npm | Gerenciamento de dependências |
| Git | Controle de versão |
| GitHub | Hospedagem do código-fonte |

As versões indicadas refletem as declarações e configurações encontradas no projeto. Dependências com prefixos como `^`, `~` ou operadores de versão podem resolver para versões diferentes durante a instalação.

---

## Estrutura do repositório

```text
.
├── api-ingestion/
│   ├── database/
│   │   └── Scripts SQL e carga inicial do catálogo
│   ├── README.md
│   ├── Dockerfile
│   └── docker-compose.yml
│
├── orcamento-app/
│   ├── src/
│   │   └── Aplicativo Expo / React Native
│   │
│   ├── backend/
│   │   ├── api/
│   │   │   ├── core_api/
│   │   │   ├── order_api/
│   │   │   └── payment_api/
│   │   │
│   │   ├── database/
│   │   ├── tests/
│   │   └── Dockerfile
│   │
│   ├── package.json
│   └── docker-compose.yml
│
├── DOCUMENTACAO_UNIFICADA.md
├── RELATORIO_ERRO_CADASTRO.md
└── README.md
```

---

## Pré-requisitos

Para executar o projeto localmente, são necessários:

- Git;
- Docker Engine ou Docker Desktop;
- Docker Compose;
- Node.js;
- npm;
- Expo Go em um dispositivo compatível ou emulador configurado.

Para executar os testes do backend diretamente na máquina, também será necessário Python compatível com o projeto e suas dependências.

As APIs podem ser executadas pelos arquivos Docker Compose, sem a necessidade de instalar Python globalmente.

---

## Execução local

### 1. Clonar o repositório

```bash
git clone https://github.com/jao761/trbalho-dispositivos-moveis-.git

cd trbalho-dispositivos-moveis-
```

### 2. Iniciar as APIs de negócio

Entre no diretório do aplicativo:

```bash
cd orcamento-app
```

Inicie os serviços:

```bash
docker compose up --build -d
```

Esse comando inicializa:

- PostgreSQL;
- Core API;
- Order API;
- Payment API;
- Serviço opcional de seed, quando habilitado pelo perfil correspondente.

As APIs utilizam migrações Alembic para preparar os bancos de dados.

Para verificar os contêineres:

```bash
docker compose ps
```

Para acompanhar os logs:

```bash
docker compose logs -f
```

### 3. Iniciar a Product API

Em outro terminal, volte para a raiz do repositório:

```bash
cd api-ingestion
```

Inicie o catálogo:

```bash
docker compose up --build -d
```

A Product API utiliza seu próprio contêiner PostgreSQL, independente dos bancos de negócio.

A documentação específica dessa API está disponível em:

[`api-ingestion/README.md`](api-ingestion/README.md)

**Atenção:** o PostgreSQL da Product API utiliza a porta `5432` no host por padrão. Caso ela já esteja ocupada, ajuste a variável `POSTGRES_PORT` no arquivo `.env` correspondente antes de iniciar o serviço.

A porta publicada da API pode ser configurada pela variável `API_PORT`, cujo padrão é `8050`.

### 4. Verificar os serviços

Com os dois ambientes iniciados, execute:

```bash
curl http://localhost:8000/health

curl http://localhost:8001/health

curl http://localhost:8002/health

curl http://localhost:8050/health
```

As quatro APIs devem responder às verificações de disponibilidade.

### 5. Iniciar o aplicativo mobile

Em outro terminal, entre novamente no diretório:

```bash
cd orcamento-app
```

Instale as dependências:

```bash
npm install
```

Configure as URLs das APIs no arquivo `.env`, conforme a seção seguinte.

Depois, inicie o Expo:

```bash
npx expo start
```

Para executar a versão web:

```bash
npx expo start --web
```

O projeto também possui scripts `npm run android` e `npm run ios` declarados no `package.json`.

### 6. Encerrar os serviços

Para encerrar os serviços de negócio, dentro de `orcamento-app`:

```bash
docker compose down
```

Para encerrar a Product API, dentro de `api-ingestion`:

```bash
docker compose down
```

Para remover também os volumes e os dados armazenados localmente:

```bash
docker compose down -v
```

> **Atenção:** a opção `-v` remove os volumes e apaga os dados persistidos no banco de dados daquele ambiente.

---

## Configuração do aplicativo mobile

O aplicativo utiliza variáveis de ambiente para definir os endereços das APIs.

Crie um arquivo `.env` dentro de `orcamento-app`:

```env
EXPO_PUBLIC_CORE_API_URL=http://localhost:8000

EXPO_PUBLIC_ORDER_API_URL=http://localhost:8001

EXPO_PUBLIC_PAYMENT_API_URL=http://localhost:8002

EXPO_PUBLIC_PRODUCT_API_URL=http://localhost:8050

EXPO_PUBLIC_USE_MOCKS=false
```

A variável `EXPO_PUBLIC_USE_MOCKS` controla a utilização dos dados simulados. Para utilizar os serviços reais, mantenha o valor `false`.

### Execução em dispositivo físico

Quando o aplicativo é executado em um celular físico, o endereço `localhost` representa o próprio celular, e não o computador que executa as APIs.

Nesse cenário, substitua `localhost` pelo endereço IP local do computador.

Exemplo:

```env
EXPO_PUBLIC_CORE_API_URL=http://192.168.0.10:8000

EXPO_PUBLIC_ORDER_API_URL=http://192.168.0.10:8001

EXPO_PUBLIC_PAYMENT_API_URL=http://192.168.0.10:8002

EXPO_PUBLIC_PRODUCT_API_URL=http://192.168.0.10:8050

EXPO_PUBLIC_USE_MOCKS=false
```

O IP `192.168.0.10` é apenas ilustrativo. Utilize o endereço atual da sua máquina.

O computador e o celular precisam estar conectados a uma rede que permita a comunicação entre os dispositivos. O firewall também deve permitir o acesso às portas utilizadas pelas APIs.

Caso o endereço IP da máquina seja alterado, atualize as variáveis de ambiente.

---

## Documentação das APIs

As APIs desenvolvidas com FastAPI disponibilizam documentação interativa por meio do Swagger/OpenAPI.

| API | Documentação |
|---|---|
| Core API | http://localhost:8000/docs |
| Order API | http://localhost:8001/docs |
| Payment API | http://localhost:8002/docs |
| Product API | http://localhost:8050/docs |

A Core API concentra as operações de autenticação, empresas, clientes, orçamentos, dashboard e histórico.

A Order API gerencia os pedidos e a conversão de orçamentos aprovados.

A Payment API administra os registros de pagamentos e o recebimento de webhooks.

A Product API disponibiliza os recursos de busca e consulta ao catálogo.

---

## Testes e validação

O projeto possui testes automatizados de backend organizados no diretório:

```text
orcamento-app/backend/tests/
```

Para executar a suíte de testes, com as dependências Python instaladas, utilize:

```bash
cd orcamento-app

python -m pytest backend/tests -q
```

### Verificações técnicas

Durante o desenvolvimento, foram registradas as seguintes verificações:

| Verificação | Resultado documentado |
|---|---|
| TypeScript (`npx tsc --noEmit`) | Aprovado |
| Lint (`npm run lint`) | Sem erros bloqueantes, com avisos |
| Health checks | Quatro serviços aprovados |
| Fluxo integrado de backend em Docker | Aprovado |
| Exportação web com Expo | Aprovada |
| Webhook de pagamento duplicado | Evento duplicado ignorado |
| Status final de pedido testado | PAID |

### Testes automatizados de backend

O relatório de validação registra uma execução do Pytest realizada em 24 de novembro de 2026:

| Indicador | Resultado |
|---|---:|
| Testes executados | 9 |
| Testes aprovados | 9 |
| Falhas | 0 |
| Testes ignorados | 0 |
| Avisos | 18 |
| Tempo de execução | 5,38 segundos |

Os testes abrangem cenários de dashboard, histórico, isolamento multiempresa, operações de negócio, alteração de senha, sincronização e tratamento de aliases.

Os 18 avisos registrados não impediram a conclusão da execução. Entre eles, foram identificados avisos relacionados ao Starlette e ao comprimento da chave HMAC utilizada pelo JWT.

Esses resultados representam uma execução documentada durante o desenvolvimento. Não constituem certificação de segurança, desempenho ou prontidão para produção.

---

## Catálogo de produtos

A Product API é responsável por fornecer informações centralizadas de produtos para a composição dos orçamentos.

Sua implementação utiliza:

- Python;
- FastAPI;
- SQLAlchemy;
- PostgreSQL.

Conforme a documentação técnica da API, a carga inicial do banco utiliza o arquivo `dados-do-banco.sql`, contendo:

- 20 categorias;
- 1.000 produtos.

A base possui informações como identificação, nome, marca, código de barras e categoria dos produtos.

Os valores de preços, estoques e indicadores utilizados na demonstração são preenchidos de maneira determinística. Portanto, não representam preços de mercado ou disponibilidade comercial em tempo real.

### Exemplos de consultas

Busca de produtos por nome:

```http
GET /produtos/busca?q=martelo
```

Consulta com paginação:

```http
GET /produtos?q=martelo&page=1&pageSize=20&sort=relevancia
```

Ordenação por quantidade vendida:

```http
GET /produtos?sort=mais_comprados
```

Inclusão de produtos inativos:

```http
GET /produtos?incluir_inativos=true
```

Para consultar todos os parâmetros disponíveis e os formatos de resposta, acesse:

http://localhost:8050/docs

---

## Limitações e segurança

O projeto é um protótipo funcional e ainda necessita de melhorias antes de uma implantação pública ou utilização com dados comerciais reais.

### Funcionalidades pendentes

- Recuperação de senha e redefinição de credenciais.
- Integração com gateway financeiro externo.
- Integração com serviços externos para realização de compras.

### Segurança

- Revisar o comprimento e o gerenciamento da chave HMAC utilizada na autenticação JWT.
- Substituir credenciais de exemplo por segredos fortes e exclusivos.
- Revisar as configurações de CORS.
- Configurar HTTPS para ambientes externos.
- Restringir as origens e o acesso às APIs.
- Revisar permissões e políticas de autenticação.

### Qualidade e infraestrutura

- Corrigir os avisos de lint registrados durante a validação.
- Revisar os avisos identificados na execução dos testes.
- Ampliar a cobertura de testes automatizados, especialmente para a interface mobile.
- Planejar observabilidade, logs, alertas e monitoramento.
- Implementar estratégias de backup e recuperação dos dados.
- Realizar testes de carga e aceitação antes de uma implantação operacional.

### Dados de demonstração

Os valores de preço, estoque e estatísticas da base inicial de produtos são demonstrativos. Para utilização comercial, será necessário utilizar fontes de dados reais, atualizadas e adequadas ao contexto de operação.

> Não armazene senhas, tokens, chaves JWT ou credenciais reais em arquivos versionados no GitHub. Utilize variáveis de ambiente e mecanismos apropriados de gerenciamento de segredos.

---

## Evoluções futuras

Entre as possibilidades de evolução do projeto estão:

- Implementação completa da recuperação de senha.
- Integração com gateways de pagamento externos.
- Possível integração com serviços como Mercado Pago.
- Integração com plataformas externas para realização de compras.
- Atualização automática dos preços e estoques do catálogo.
- Ampliação dos testes automatizados.
- Melhorias de segurança e observabilidade.
- Preparação da infraestrutura para implantação em produção.

---

## Documentação complementar

O repositório possui documentos adicionais para detalhar a arquitetura, os requisitos e o processo de desenvolvimento.

| Documento | Descrição |
|---|---|
| [DOCUMENTACAO_UNIFICADA.md](DOCUMENTACAO_UNIFICADA.md) | Documentação consolidada do produto, requisitos funcionais e não funcionais, estado da implementação, bugs conhecidos e validação ponta a ponta. |
| [api-ingestion/README.md](api-ingestion/README.md) | Documentação específica da API de produtos, incluindo execução, carga inicial e consultas. |
| [RELATORIO_ERRO_CADASTRO.md](RELATORIO_ERRO_CADASTRO.md) | Registro do diagnóstico técnico de conectividade realizado durante o desenvolvimento. |

---

## Projeto acadêmico

Projeto desenvolvido no contexto da disciplina **Programação para Dispositivos Móveis em Android**, do curso de **Análise e Desenvolvimento de Sistemas da UniMetrocamp Wyden**.

O desenvolvimento teve como objetivo aplicar conhecimentos de desenvolvimento mobile, integração entre APIs REST, persistência de dados, arquitetura de software, autenticação e containerização.

---

**Repositório:** https://github.com/jao761/trbalho-dispositivos-moveis-
