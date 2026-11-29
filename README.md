# Gia Sư Hoàng Hà — Website

Website chính thức của Trung tâm Gia Sư Hoàng Hà (Thanh Hóa).

**Production:** https://giasuhoangha.com  
**Preview (nhánh `dev`):** https://gia-su-hoang-ha-client-git-dev-angelo-buis-projects.vercel.app

## Tech stack

| Layer    | Công nghệ                                           |
| -------- | --------------------------------------------------- |
| Frontend | Next.js 16 (App Router), React 18, TypeScript       |
| UI       | Tailwind CSS v4, Shadcn/ui, TanStack Query, Zustand |
| Backend  | Supabase (PostgreSQL, Auth, Storage)                |
| ORM      | Prisma 6                                            |
| Deploy   | Vercel                                              |
| Email    | EmailJS                                             |

## Cài đặt local

```bash
git clone <repository-url>
cd gia-su-hoang-ha-website
npm install
cp .env.example .env   # điền Supabase, EmailJS, GA
npm run dev            # http://localhost:3000
```

### Biến môi trường chính

Xem `.env.example`. Cần tối thiểu:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (upload ảnh panel, server actions)
- `DATABASE_URL` (pooler port 6543 trên Vercel), `DIRECT_URL` (port 5432 cho migrate local)
- `NEXT_PUBLIC_EMAILJS_*`, `NEXT_PUBLIC_GA_TRACKING_ID`

Tùy chọn: `LEAD_RATE_LIMIT_SALT` là secret phía server (chuỗi ngẫu nhiên ít nhất 32 ký tự).
Trên Vercel, ứng dụng dùng secret này để tính mã HMAC từ header IP do Vercel đặt, không lưu IP thô.
Nếu không có secret hoặc không chạy trên Vercel, biểu mẫu vẫn giới hạn theo số điện thoại và tổng lượt gửi.

## Scripts

### Development

```bash
npm run dev              # Dev server
npm run build            # prisma generate + next build
npm run lint             # ESLint
npm run test:run         # Vitest
```

### Database (Supabase)

```bash
npm run prisma:generate  # Generate Prisma client
npm run prisma:migrate   # Migrate schema (local)
npm run prisma:studio    # GUI xem DB
npm run seed:supabase    # Seed qua REST API
npm run migrate:images   # Upload ảnh export → Supabase Storage
```

Với cơ sở dữ liệu hiện có, cần review và áp dụng
[`prisma/sql/20261129_lead_intake_limits.sql`](prisma/sql/20261129_lead_intake_limits.sql)
trước khi phát hành phiên bản mới. SQL này chỉ bổ sung cột và index; bước build không chạy SQL.

### Deploy

| Lệnh                       | Môi trường     | Ghi chú                      |
| -------------------------- | -------------- | ---------------------------- |
| `npm run env:sync:preview` | Vercel Preview | Đồng bộ env từ `.env` local  |
| `npm run deploy`           | Preview        | Lint + test + build + deploy |
| `npm run deploy:quick`     | Preview        | Build + deploy (nhanh)       |
| `npm run env:sync:prod`    | Production     | Cần gõ `production`          |
| `npm run deploy:prod`      | Production     | Cần gõ `production`          |

> Nhánh `dev` → auto-deploy **preview** trên Vercel.  
> Nhánh `master`/`main` → production (`giasuhoangha.com`) — chỉ merge khi đã test kỹ preview.

## Cấu trúc thư mục

```
prisma/           # Schema + seed
src/
  app/            # Next.js App Router (Server Components + metadata + fetch)
  actions/        # Server actions (mutations)
  data/           # Server data layer (reads)
  components/
    screens/      # Client page islands (*Screen.tsx)
    ui/           # Shadcn/ui primitives
    ...           # sections, panel, shared
  hooks/          # TanStack Query hooks
  lib/            # prisma, supabase, env, validations, utils
  services/       # auth, email
  stores/         # Zustand (theme, v.v.)
scripts/          # deploy, seed, migrate, test-seo
public/           # Static assets
```

### UI & theme

- **Shadcn/ui** + semantic tokens (`background`, `foreground`, `muted`, `primary`, …) trong `src/app/globals.css`.
- **Light / dark / system:** `ThemeToggle` + `useThemeStore` (persist `gia-su-theme`); blocking script trong `src/app/layout.tsx` tránh flash sai mode.
- **Form panel & contact:** React Hook Form + Zod (`src/lib/validations/`).
- Trang public: data fetch ở `app/**/page.tsx` (RSC), UI tương tác ở `components/screens/*`.

## CI / Deploy

- **Deploy:** Vercel Git Integration (preview trên `dev`, production trên `main`/`master`) — không dùng GitHub Actions deploy.
- **CI:** GitHub Actions (`CI` workflow) chạy trên push vào `dev` và PR vào `dev`, `main`, `master`:
  - `prisma validate` → lint → format → test → build
- **Dependabot:** tự mở PR cập nhật npm packages và GitHub Actions hàng tuần.

Nên bật **branch protection** trên GitHub: require status check `CI / quality` trước khi merge.

## Liên hệ

- Địa chỉ: 265 - Đường 06, Phường Nam Ngạn, Thanh Hóa
- Điện thoại: 0385.510.892 - 0962.390.161
- Email: lienhe@giasuhoangha.com
- Facebook: https://www.facebook.com/profile.php?id=61575087818708
