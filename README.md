# ქორწილის დამგეგმავი

Wedy.ge-ს ფლოუზე დაფუძნებული, მხოლოდ ქორწილზე ორიენტირებული პლატფორმა + **Telegram** შეტყობინებები სტუმრებისთვის.
ამოღებულია: ნათლობა/დაბადების დღე, მომწოდებლების კატალოგი, ფასიანი პაკეტები — ყველა ფუნქცია ყველასთვის ჩართულია.

## ფუნქციები
| მოდული | რას აკეთებს |
|---|---|
| სტუმრები | დამატება სათითაოდ / სიის ჩასმით (`სახელი +2`) / CSV იმპორტი; ჯგუფები, მხარე, თანმხლებები, „ოჯახით“; ფილტრები; CSV ექსპორტი |
| RSVP | პერსონალური ბმული (`?g=`) + საჯარო ფორმა; ბოლო ვადა; საბოლოო პასუხის შემდეგ იკეტება (დაფიდან იხსნება); „ვერ მოდის“ ათავისუფლებს მაგიდას |
| ონლაინ მოსაწვევი | კონვერტი/ჭიშკარი შესვლის ეფექტით, სტუმრის სახელი და მაგიდა კონვერტზე, countdown, ისტორია, განრიგი, რუკა/მარშრუტი, დრესკოდი, გალერეა, მილოცვების წიგნი, მუსიკა, 4 დიზაინი, პაროლით დაცვა, QR |
| **Telegram** | სტუმარი პერსონალური ბოტის ბმულით მიება; RSVP ღილაკები ჩატში; მასობრივი შეტყობინებები (ყველას / უპასუხოებს / დადასტურებულებს / ჯგუფს) `{name}` `{date}` `{venue}` `{link}` ცვლადებით; შაბლონები; ისტორია |
| მაგიდები | drag & drop, ტევადობა თანმხლებების ჩათვლით, „იპოვე მაგიდა“ გვერდი QR-ით |
| ბიუჯეტი | კატეგორიები, დაგეგმილი/რეალური/გადახდილი, დარჩენილი, CSV |
| ჩეკლისტი | 23 რეკომენდებული დავალება ვადებით ქორწილის თარიღიდან, პრიორიტეტი, ვადაგადაცილება |
| სტუმრების ფოტოები | QR → ატვირთვა (ფოტო/ვიდეო 50 MB-მდე), ავტო ან ხელით დამტკიცება, ZIP ჩამოტვირთვა, 14 დღეში იკეტება |
| ასისტენტი | ქართულად პასუხობს თქვენს მონაცემებზე (Claude API); გასაღების გარეშე — მარტივი რეჟიმი |
| პარტნიორი | მეორე ადამიანის მოწვევა იმავე დაფაზე |

## სად რა მუშაობს
| ნაწილი | სად |
|---|---|
| საიტი (სტატიკური Next.js) | GitHub Pages |
| ბაზა, შესვლა, ფაილები | Supabase |
| Telegram ბოტი, AI ასისტენტი | Supabase Edge Functions |

`main`-ზე ყოველი push ყველაფერს თავისით აახლებს ([deploy.yml](.github/workflows/deploy.yml)).

## პირველი გაშვება

**1. Supabase**
1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**. ბაზის პაროლი შეინახეთ. რეგიონი: Frankfurt (eu-central-1).
2. **Authentication → Sign In / Providers → Email** → გამორთეთ **Confirm email**. (Supabase-ის ჩაშენებული ფოსტა უცხო მისამართებზე წერილს არ აგზავნის, ამიტომ პარტნიორი ვერ დარეგისტრირდება.)
3. [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens) → შექმენით შეზღუდული ტოკენი მხოლოდ ამ პროექტისთვის. უფლებები: Project settings, API keys, API key secrets და Connection pooling → Read only; Edge Functions და Edge function secrets → Read-write.

**2. GitHub** (რეპოს **Settings**)
1. **Pages → Source: GitHub Actions**.
2. **Secrets and variables → Actions**:

| ტიპი | სახელი | მნიშვნელობა |
|---|---|---|
| Secret | `SUPABASE_ACCESS_TOKEN` | ზემოთ შექმნილი ტოკენი |
| Secret | `SUPABASE_DB_PASSWORD` | ბაზის პაროლი |
| Variable | `SUPABASE_URL` | `https://….supabase.co` |
| Variable | `SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` (Project Settings → API Keys) |
| Variable | `COUPLE_NAMES` | სახელები ბმულის პრევიუსთვის (არასავალდებულო) |

**3. გაშვება:** push `main`-ზე ან **Actions → Deploy → Run workflow**. **დასრულებისთანავე დარეგისტრირდით საიტზე: პირველი ანგარიში ხდება მფლობელი**, შემდეგ რეგისტრაცია მხოლოდ დაფიდან მოწვეულებს შეუძლიათ.

**4. Telegram**
1. Telegram → **@BotFather** → `/newbot` → ტოკენი.
2. Supabase → **Edge Functions → Secrets** → `TELEGRAM_BOT_TOKEN`.
3. დაფა → Telegram → „შემოწმება“ → „ბოტის ჩართვა“.

> Telegram-ის წესით ბოტი ადამიანს პირველი ვერ მისწერს — სტუმარმა ერთხელ უნდა დააჭიროს „Start“-ს.

**5. AI (არასავალდებულო):** იქვე `ANTHROPIC_API_KEY`, სურვილისამებრ `ANTHROPIC_MODEL`.

## რა უნდა ვიცოდეთ
- **უფასო გეგმა:** 1 GB ფაილები, 50 MB თითო ფაილზე. 1 კვირა უმოქმედობის შემდეგ პროექტი ჩერდება, ამიტომ [keepalive.yml](.github/workflows/keepalive.yml) დღეში ერთხელ მიმართავს ბაზას.
- **GitHub საჯარო რეპოში დაგეგმილ workflow-ს თიშავს, თუ 60 დღე commit არ ყოფილა** — მოდის წერილი, Actions-ში ერთი დაჭერით ირთვება.
- პაროლის აღდგენა: Supabase → Authentication → Users.
- `sb_secret_…` გასაღები და ბოტის ტოკენი რეპოში ან ფრონტში არასდროს ჩაწეროთ.

## ლოკალური მუშაობა
```bash
npm install
cp .env.example .env.local     # ჩასვით Supabase-ის URL და publishable გასაღები
npm run dev                    # http://localhost:3000
```
ლოკალური საიტი იმავე (ნამდვილ) ბაზასთან მუშაობს.

## ტესტები
ტესტები მონაცემებს შლის, ამიტომ მხოლოდ ლოკალურ Supabase-ზე ეშვება (`supabase start`, საჭიროა Docker).
`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` და `SUPABASE_SECRET_KEY` აიღეთ `supabase status`-იდან და გაუშვით `node --test tests/backend.test.mjs`.
`tests/functions.test.mjs`-ს დამატებით სჭირდება ყალბი Telegram (`node tests/fake-telegram.mjs`) და ფუნქციები, რომლებსაც `TELEGRAM_API` მასზე აქვთ მიმართული.

## სტრუქტურა
```
src/app/dashboard/*      დაფის გვერდები
src/app/w                საჯარო მოსაწვევი: /w/?g=<სტუმარი>, /w/?s=<ქორწილი>, /w/table
src/app/m                სტუმრების ფოტოები
src/lib/actions          მონაცემების ცვლილებები
src/components/Print.tsx  ლურჯი სუფრის ნახატები: მედალიონი, არშია, მაგიდა ზემოდან (ფიგურები: src/lib/print.ts)
src/lib                  supabase, session, data (ჩატვირთვა/განახლება), media, stats, content (შაბლონები)
supabase/migrations      ცხრილები, წვდომის წესები, სტუმრის ფუნქციები
supabase/functions       telegram, telegram-webhook, assistant
```
