# LLM Chat Backend

## Prerequisites

- Node.js v22 or higher
- pnpm v9 or higher

## Project architecture
```                                                                                                                                                                                                                               
                            _______________________                                                                                                                                                                                 
                           |    Client / Swagger   |                                                                                                                                                                                
                           |_______________________|                                                                                                                                                                                
                                      |                                                                                                                                                                                             
                                      |  REST / JSON                                                                                                                                                                                
                                      v                                                                                                                                                                                             
     _________________________________________________________________                                                                                                                                                              
    |                  apps/server  -  NestJS + Fastify               |                                                                                                                                                             
    |                                                                 |                                                                                                                                                             
    |   HTTP LAYER                                                    |                                                                                                                                                             
    |    ______________________        ____________________________  |                                                                                                                                                              
    |   |   ChatController     |      |     MessageController      |  |                                                                                                                                                             
    |   |   /server/chats      |      | /chats/:chatId/messages    |  |                                                                                                                                                             
    |   |______________________|      |____________________________|  |                                                                                                                                                             
    |             |                              |                    |                                                                                                                                                             
    |             v                              v                    |                                                                                                                                                             
    |   SERVICE LAYER                                                 |                                                                                                                                                             
    |    ______________________        ____________________________   |                                                                                                                                                              
    |   |     ChatService      | ---> |      MessageService        |  |                                                                                                                                                             
    |   |______________________|      |____________________________|  |                                                                                                                                                             
    |             |                     |                |            |                                                                                                                                                             
    |             |                     |                v            |                                                                                                                                                             
    |             |                     |     ___________________     |                                                                                                                                                             
    |             |                     |    |   NvidiaService   |----+---->  ____________________                                                                                                                                  
    |             |                     |    |___________________|    |      |                    |                                                                                                                                 
    |             |                     |                             | <----|   NVIDIA AI API    |                                                                                                                                  
    |             |                     |                             |      |____________________|                                                                                                     
    |             |                     |                             |                                                                                                                                       
    |             |                     |                             |                                                                                                                                                             
    |             v                     v                             |                                                                                                                                                             
    |   DATA LAYER                                                    |                                                                                                                                                             
    |    ___________________________________________________________  |                                                                                                                                                              
    |   |                    PrismaService                          | |                                                                                                                                                              
    |   |___________________________________________________________| |                                                                                                                                                              
    |_____________________________|___________________________________| 
                                     |                                                                                                                                                                                                 
                                  |  Prisma 7 + pg adapter                                                                                                                                                                          
                                  v                                                                                                                                                                                                 
                           ________________________                                                                                                                                                                                 
                          |      PostgreSQL        |                                                                                                                                                                                
                          |   chats  -  messages   |                                                                                                                                                                                
                          |________________________|                                                                                                                                                                                
  ```  

### Request flow for sending a message
```                                                                                                                                                                                                                               
  Client            MessageController        MessageService           PostgreSQL         NVIDIA AI                                                                                                                                    
    |                       |                       |                      |                  |                                                                                                                                       
    |-- POST message -----> |                       |                      |                  |                                                                                                                                       
    |                       |-- sendMessage() ----> |                      |                  |                                                                                                                                       
    |                       |                       |-- save USER msg ---->|                  |                                                                                                                                       
    |                       |                       |-- load history ----->|                  |                                                                                                                                       
    |                       |                       |<-- messages ---------|                  |                                                                                                                                       
    |                       |                       |-- chat/completions -------------------->|                                                                                                                                       
    |                       |                       |<-- AI answer ---------------------------| 
    |                       |                       |-- update USER msg -->|                  |                                                                                                                                       
    |                       |                       |-- save AI msg ------>|                  |                                                                                                                                       
    |                       |<-- AI MessageDto -----|                      |                  |                                                                                                                                       
    |<-- 201 AI message --- |                       |                      |                  |                                                                                                                                       
  ``` 

### project structure
```                                                                                                                                                                                                                               
  tricuss-chatbot/backend/          # pnpm workspace + Turborepo root                                                                                                                                                               
  ├─ apps/                                                                                                                                                                                                                          
  │  └─ server/                     # NestJS API (Fastify, ESM)                                                                                                                                                                     
  │     ├─ prisma/                                                                                                                                                                                                                  
  │     │  ├─ schema/               # split schema: chat.prisma, message.prisma                                                                                                                                                     
  │     │  └─ client/generated/     # generated Prisma client                                                                                                                                                                       
  │     ├─ src/                                                                                                                                                                                                                     
  │     │  ├─ index.ts              # bootstrap: prefix /server, Swagger, port 3000                                                                                                                                                 
  │     │  ├─ app/app.module.ts     # DI wiring: controllers + providers                                                                                                                                                            
  │     │  ├─ controllers/          # HTTP routes (chat, message)                                                                                                                                                                   
  │     │  ├─ services/             # business logic (chat, message, nvidia, prisma)                                                                                                                                                
  │     │  ├─ dtos/                 # request/response shapes + validation                                                                                                                                                          
  │     │  └─ queries/              # query-param objects (pagination, filters)                                                                                                                                                     
  │     └─ .env                     # DATABASE_URL, NVIDIA_API_KEY, API_BASEPATH                                                                                                                                                    
  ├─ turbo.json                     # Turborepo task pipeline                                                                                                                                                                       
  ├─ pnpm-workspace.yaml                                                                                                                                                                                                            
  └─ package.json                                                                                                                                                                                                                   
  ```

## Run the project
### Run locally
In `./apps/server/` duplicate `.env.template` and rename it `.env`. Then put the api key you got from https://build.nvidia.com/meta/llama-3_1-8b-instruct.
Example:
```
NVIDIA_API_KEY="nvapi-xxxxxxxxxxx"
```

After that, from `./backend`

```
pnpm install

// to get database running
pnpm prisma
pnpm --filter server migrate:dev

// run app
pnpm dev
```

### Run on Docker
First, duplicate `.env.template` into `.env` and put you the api key you got from https://build.nvidia.com/meta/llama-3_1-8b-instruct.
Example:
```
NVIDIA_API_KEY="nvapi-xxxxxxxxxxx"
```
Then 
```
docker compose up --build
```

## Automated tests
Automated tests are available in `./apps/server/tests`.

To run them, go to `./apps/server/` then `pnpm run test`.

Mocks for prisma service and nvidia service have been done for testing purposes.
The approach for testing was to do end to end tests for each endpoint of each controller. By doing so we cover a wide range of source code while testing all the routes of the apps.

## Database schemas
This app has two schemas: 
- Chat. It represent a conversation session
- Message. It represent message that can be sent and displayed in a chat

### Chat schema
```
model Chat {
  id    Int     @id @default(autoincrement()) @map("chat_id")
  title String? 
  // chat title can be null because when creating a new chat, user do not enter the chat 
  // title but directly the message.
  // When looking in the chat service, we see that right now it is always taking the first 
  // message as title but it could be different depending on the client's need

  createdAt DateTime  @default(now()) @map("created_at")
  updatedAt DateTime? @map("updated_at")

  messages Message[] // many-to-one relation to get all the messages linked to the chat

  @@map("chats")
}
```

### Message schema
```
enum MessageStatus {
  PENDING
  COMPLETED
  FAILED
}

enum SentBy {
  USER
  AI
}

model Message {
  id      Int           @id @default(autoincrement()) @map("message_id")
  content String
  status  MessageStatus @default(PENDING)
  sentBy  SentBy        @map("sent_by")

  errorCode    String? @map("error_code")    // only in case of failure so optional
  errorMessage String? @map("error_message") // only in case of failure so optional

  createdAt DateTime @default(now()) @map("created_at")
  // No updated at because no message is edited after being sent

  chat   Chat @relation(fields: [chatId], references: [id], onDelete: Cascade)
  chatId Int  @map("chat_id")
  // relation to corresponding Chat

  @@map("messages")
}
```

The data model allows to query chat sessions. The ChatDto does not include messages because for it to be displayed as a list of chat sessions, we only need basic information about the chat, such as the title, the date it was created and updated and such.

When using the unique id of a chat, we can query a specific chat. Right now the messages of a specific chat are get from another endpoint to allow cursor pagination and get more and more messages as user scroll up, but we can totally imaging creating a more detailled ChatDto to get chat session information as well as the last 20 or so messages in an unique query.

The Message model also allows to get messages linked to a chat and a specific message with its unique id. Right now, getting a specific message has no real value be we can imagine behavior where it can be useful. 

On Chat deletion, the messages are deleted as well.

Thanks to cursor pagination use can browse chat or message histories without worrying about getting stuck in loading a huge query.

## Build vs Reuse decisions
### Reuse
#### NestJS
The biggest reuse decision was to use NestJS framework. First of all it is because I am familiar with it, but it also because it provides a lot of very useful functionalities such as class-validator for DTOs and swagger decorations for route and DTOs documentation. The tradeoff is that it imposes a structure and it can be decorator heavy but once it is setup, everything is done at the same time when making the API: type validation and documentation. No need to have an external or different tool for documentation.

#### Prisma ORM
I used Prisma ORM instead of hand written SQL. In my opinion Prisma is a good tradeoff because it allows to make database queries easier to do and to read while still allowing to use pure SQL (with queryRaw) when a specific query needs the best optimization possible.

It also allows to get type safe queries generated from the schemas without using any other package for type validation (like zod for example).

### Build
#### Cursor pagination
It is not very useful for this exercise, but if we imagine this as a production ready API, getting a lot of different chat sessions or hundreds of messages when in a chat can lead to long request. That is why I implemented a cursor pagination query, to get either chats or messages little by little. It applies especially well with messages, where only the last ones need to be queried at first, and if the user scroll up the conversation, the previous messages can be queries as the user scroll. No need to query all the chat's messages in one call.

Creating a functionning cursor pagination is quite easy and once it has been implemented once, it can be reused in multiple places. I did not had the need to use a specific package for this.

## Link to API documentation
When the app is running, you can go to http://localhost:3000/server/swagger to acces API documentation.



