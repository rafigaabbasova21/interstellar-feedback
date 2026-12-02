# INTERSTELLAR · «Логикалық сызбалар» кері байланысы

| Бет | Мекенжай |
|---|---|
| Мұғалімдерге арналған форма | `/` |
| Жалпы экран (16:9) | `/live/` |
| Әкімші беті | `/admin/` |

## Іске қосу (бір рет)

1. **Supabase** → жаңа жоба құрыңыз.
2. **Authentication → Users → Add user**: әкімшінің email-і мен құпиясөзін енгізіңіз (Auto confirm қосулы болсын).
3. **Authentication → Sign In / Providers → Email**: «Allow new users to sign up» өшіріңіз.
4. **SQL Editor**: `supabase.sql` файлын қойып, соңғы жолдағы `admin@example.com` орнына 2-қадамдағы email-ді жазып, **Run** басыңыз.
5. **Project Settings → API**: `Project URL` мен `anon public` кілтін `assets/config.js` файлына қойыңыз, `ADMIN_EMAIL` өрісіне әкімші email-ін жазыңыз.
6. GitHub → **Settings → Pages → Branch: main / root** → Save.

## Қауіпсіздік

- Мұғалімдер тек жауап *қоса* алады, ешкімнің жауабын оқи алмайды.
- `/live` тек бағаларды және жариялауға келісім берілген аты-жөн мен пікірлерді көреді.
- Толық деректерді оқу, Excel-ге жүктеу және тазарту тек `admins` кестесіндегі Supabase Auth пайдаланушысына рұқсат етілген (RLS).
