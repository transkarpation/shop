# Shop — маркетплейс магазинів

Платформа, де користувачі реєструють власні магазини й продають товари, а покупці купують у різних продавців з одного кошика.

**Стек (T3):** Next.js 15 (App Router) · tRPC 11 · Drizzle ORM · PostgreSQL 17 (Docker Compose) · Auth.js v5 · Tailwind CSS 4 · Zod

## Швидкий старт

Потрібні Node.js 20+, pnpm і Docker.

```bash
pnpm install
cp .env.example .env          # і встав AUTH_SECRET: npx auth secret
pnpm db:setup                 # підняти Postgres → міграції → демо-дані
pnpm dev                      # http://localhost:3000
```

Демо-акаунти (пароль `password123`):

| Email               | Роль                        |
| ------------------- | --------------------------- |
| alice@example.com   | власниця магазину Coffee Lab |
| bob@example.com     | власник магазину Wood Craft  |
| buyer@example.com   | покупець                    |

## Скрипти

| Команда            | Що робить                                         |
| ------------------ | ------------------------------------------------- |
| `pnpm db:up`       | запускає Postgres у Docker і чекає healthcheck    |
| `pnpm db:down`     | зупиняє контейнер (дані лишаються у volume)       |
| `pnpm db:generate` | генерує SQL-міграцію зі змін у `schema.ts`        |
| `pnpm db:migrate`  | застосовує міграції з `drizzle/`                  |
| `pnpm db:push`     | синхронізує схему без міграцій (лише для прототипування) |
| `pnpm db:seed`     | демо-дані (пропускається, якщо БД не порожня)     |
| `pnpm db:studio`   | Drizzle Studio — GUI для бази                     |
| `pnpm typecheck`   | перевірка типів                                   |

Повністю скинути базу: `docker compose down -v && pnpm db:setup`.

## Структура

```
src/
├── app/                      # сторінки (App Router)
│   ├── page.tsx              # каталог товарів + пошук
│   ├── stores/               # список магазинів і вітрина /stores/[slug]
│   ├── products/[id]/        # сторінка товару, «Додати в кошик»
│   ├── cart/                 # кошик і оформлення
│   ├── orders/               # замовлення покупця
│   ├── dashboard/            # кабінет продавця: магазини, товари, замовлення
│   └── (auth)/               # /login, /register
├── server/
│   ├── api/
│   │   ├── routers/          # tRPC: auth, store, product, cart, order
│   │   ├── ownership.ts      # перевірки «це мій магазин / товар»
│   │   └── trpc.ts           # контекст, publicProcedure, protectedProcedure
│   ├── auth/                 # Auth.js: email+пароль, опційно Discord
│   └── db/
│       ├── schema.ts         # Drizzle-схема
│       └── seed.ts
├── lib/format.ts             # ціни, статуси замовлень, переходи статусів
└── trpc/                     # tRPC-клієнти для RSC і React
drizzle/                      # SQL-міграції (комітяться в репозиторій)
docker-compose.yml            # Postgres
```

## Модель даних

- **user** — акаунт; `passwordHash` для входу через email, `null` для OAuth.
- **store** — магазин користувача, унікальний `slug` → `/stores/<slug>`. В одного користувача може бути кілька магазинів.
- **product** — товар магазину. Ціна в копійках (`priceCents`), залишок `stock`.
- **cart_item** — кошик, зберігається в БД (ключ `userId + productId`).
- **order** — замовлення **в одному магазині**. Кошик з товарами кількох продавців при оформленні розбивається на кілька замовлень.
- **order_item** — знімок назви й ціни на момент покупки, тож пізніші зміни товару не змінюють історію.

### Життєвий цикл замовлення

```
pending ──► paid ──► shipped ──► delivered
   │          │
   └──────────┴──► cancelled   (залишки повертаються на склад)
```

Статус змінює продавець. Покупець може скасувати замовлення, поки воно в статусі `pending`. Переходи описані в `sellerTransitions` (`src/lib/format.ts`) і перевіряються на сервері.

Оформлення (`order.checkout`) виконується в одній транзакції з `SELECT … FOR UPDATE` на товарах, тому два одночасні покупці не продадуть більше, ніж є на складі.

## Авторизація

- **Email + пароль** працює одразу (Auth.js Credentials, bcrypt, JWT-сесії).
- **Discord** вмикається, якщо заповнити `AUTH_DISCORD_ID` і `AUTH_DISCORD_SECRET`.
- `AUTH_TRUST_HOST=true` потрібен для `next start` і self-hosting за проксі.

## Що далі

Свідомо не зроблено, щоб лишити основу простою:

- онлайн-оплата (LiqPay / Stripe / Monobank) — зараз статус `paid` продавець ставить вручну;
- завантаження зображень (S3 / UploadThing) — зараз це URL;
- email-сповіщення про нові замовлення;
- категорії, фільтри, пагінація каталогу;
- відгуки й рейтинги;
- комісія платформи й виплати продавцям;
- модерація магазинів і роль адміністратора.
