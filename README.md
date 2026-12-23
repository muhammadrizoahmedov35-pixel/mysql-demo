# Oceanus — Tilaklar dengizi
© 2026 Oceanus · KomilovaM
Netlify + TiDB Cloud, eski mysql-demo kodidan moslashtirilgan. Vercel ham ixtiyoriy ravishda qo‘llab-quvvatlanadi.

## Nima saqlandi
Yuklangan mysql-demo-main.zip ichidagi auth.js, messages.js, admin.js, login.html, messages.html va admin.html kodlari asosida eski login, ro‘yxatdan o‘tish, sessiya, xabarlar va admin rollari yangilandi. Netlify Functions va Vercel uchun API fayllar to‘g‘ri joylashtirildi; eski qattiq yozilgan test database va 4000 port env orqali olinadi. Asl ZIP va amaldagi Netlify sayti o‘zgartirilmadi.
- `/archive.html`: avvalgi bosh sahifadagi notes jadvali yozuvlari (oxirgi 50 ta), ism va sana. Eski geolokatsiya ma’lumoti qayta tarqatilmaydi.
- `/login.html`: eski akkauntlar. Eski parol hash/sessiya formati saqlangan; sessiya muddati tugagan yoki boshqa domen ishlatilgan bo‘lsa qayta login qilish kerak.
- `/messages.html`: eski loginli xabarlar (oxirgi 50 ta), yuborish ham ishlatiladi.
- `/admin.html`: eski foydalanuvchilar/xabarlar admini; `/oceanus-admin.html`: yangi maktublar va izohlar moderatsiyasi, o‘sha admin sessiyasi asosida.
- `/`: Oceanus. Yangi maktublar, izohlar, reaksiyalar, 100 bepul virtual sovg‘a, brauzerga alohida o‘qilganlik belgisi. Eski ma’lumotlar yangi ochiq sohilga avtomatik nusxalanmaydi; ular o‘z arxiv va sahifalarida qoladi.

## 1. TiDB — yangi baza, eski ma’lumotlar xavfsiz
Eski loyiha arxivda `test` database ishlatgan; `notes(name,country,created_at)`, `messages(user_id,message,created_at)`, `users`, `sessions` jadvallariga tayanadi. Arxivda CREATE TABLE eski sxemasi yo‘q, shuning uchun bu jadvallarni qayta yaratmang. TiDB’da avval zaxira nusxa oling va eski database nomini tekshiring.
Teacher yangi messages jadvalida `name` va `text` talab qilgan. Shu sabab yangi, alohida `oceanus` database-da schema.sql ni bajaring. Bu eski test bazasidagi jadvallarga tegmaydi. DROP yoki ALTER yo‘q.
Bir cluster ichidagi ikkala bazaga zarur huquqi bo‘lgan foydalanuvchi kerak (yangi jadvallarni ko‘rish, yozish va moderatsiya; eski notes uchun SELECT; eski login/xabar/admin ishlashi uchun kerakli mavjud huquqlar). Iloji bo‘lsa, alohida minimal huquqli DB foydalanuvchisi yarating. Parollarni chatga yoki GitHub'ga yozmang.

## 2. GitHub — mavjud mysql-demo
Maqsad eski Netlify saytini yangilash, domenni saqlab qolish. Avval eski repo va baza zaxirasini saqlang. Tavsiya: mavjud mysql-demo repositoryda alohida oceanus branch yarating, ZIP ichidagi fayllarni papka tuzilishi bilan repo ildiziga joylang. ZIP faylning o‘zini emas. `api/`, `public/`, `lib/` va `netlify/` bir darajada qolishi shart.
Eski repo ildizidagi index.html, login.html va boshqa HTML fayllar yangi publish katalogidan tashqarida qoladi. Eski netlify/functions/api.mjs, admin.mjs va messages.mjs fayllari yangi versiyalari bilan almashtiriladi.

## 3. Netlify — mavjud mkomilova sayti
Netlify'da yangi sayt ochish shart emas. Hozirgi mkomilova.netlify.app loyihasida GitHub repo ulanishini saqlang. `netlify.toml` publish katalogini public va Functions katalogini netlify/functions qilib belgilaydi. Node 24; npm dependencies o‘rnatiladi. Netlify functions uchun maxsus path konfiguratsiyasida yangi va eski API manzillari ko‘rsatilgan.

Project configuration → Environment variables bo‘limida mavjud DB_HOST, DB_USER, DB_PASSWORD qiymatlari saqlanadi. Quyidagilarni tekshiring/qo‘shing (Functions uchun mavjud bo‘lsin):

| Kalit | Qiymat |
| --- | --- |
| DB_HOST | Eski TiDB Connect host |
| DB_PORT | TiDB Connect port (eski kodda 4000, haqiqiysini tekshiring) |
| DB_USER | Mavjud TiDB user |
| DB_PASSWORD | Mavjud TiDB parol |
| DB_NAME | oceanus |
| LEGACY_DB_NAME | test (yoki eski bazaning haqiqiy nomi) |

Parolni kodga yozmang. Schema avval bajarilgan bo‘lishi kerak. Env o‘zgarsa, qayta deploy kerak.
Avval branch deploy/Deploy Preview orqali yangi maktub yozish, eski arxivni ochish, oldingi akkaunt bilan login va admin huquqini tekshiring. SQL Editor’da yangi database jadvaliga xabar tushganini tekshiring. So‘ng production branchga birlashtiring. Mavjud Netlify sayt manzili o‘zgarmaydi, agar sayt nomini o‘zgartirmasangiz. Agar eski DB nomi yoki huquqlar yetishmasa, yangi maktublar bo‘limi alohida ishlashi mumkin, arxiv/admin esa xato beradi. DB_NAME va LEGACY_DB_NAME bir xil bo‘lmasligi kerak.
Netlify rasmiy qo‘llanmalari: https://docs.netlify.com/build/functions/configuration/ va https://docs.netlify.com/build/functions/environment-variables/

## 4. Ixtiyoriy Vercel
Domlaning Vercel talabi qat’iy bo‘lsa, xuddi shu repo uchun Vercel'da alohida project ochish mumkin: Framework Other, Root ./, Output public; env qiymatlari Netlify'dagi bilan bir xil. Netlify sayt ishlab qoladi. Ikkalasi bir TiDB bazasiga ulansa, xabarlar umumiy bo‘ladi. Sayt manzili har platformada alohida; login sessiyasi domen bo‘yicha alohida.

## Talablar
`api/messages.js` GET oxirgi 50 ta xabar, POST yangi xabar; `schema.sql` domlaning messages jadvali. SQL foydalanuvchi qiymatlari ? parametrlarida. DOM textContent. DB TLS sertifikat/host tekshiruvi va environment variables. Xabar qo‘shilganda reload yo‘q. Nisbiy vaqt. Muallif CV havolasi.
Virtual sovg‘alar faqat emoji, pul yoki to‘lov yo‘q. Reaksiyalar va sovg‘alar brauzer identifikatori bilan hisoblanadi, anonim identifikator autentifikatsiya emas. Ochiq maktublarda taxallus ishlating va shaxsiy ma’lumot yozmang. Admin nomaqbul xabar yoki izohlarni o‘chira oladi. Ommaviy ishga tushirishdan oldin doimiy spam/rate limit qo‘shish tavsiya etiladi.

## Tekshiruv
npm ci && npm test — mock DB bilan 17 ta test (Netlify adapter va yo‘llarni ham qamrab oladi). Haqiqiy TiDB, eski sxema, akkauntlar hamda Netlify/Vercel deployment tekshirilmagan. Eski ZIPda haqiqiy bazaning dump’i bo‘lmagani uchun jadvallarning real tuzilishi va tarkibi tekshirilmagan.

## Vizual
Dengiz videosi — Aleksandar Rasic, Pexels: https://www.pexels.com/video/aerial-view-of-serene-sandy-beach-and-turquoise-waves-32733980/
Shisha va tarixiy qog‘oz original yaratilgan rasmlar. Qopqoq, shisha suzishi, suv yuvishi — CSS animatsiyasi, real suv fizikasi emas. Ovoz sintezlangan dengiz shovqini; videoda audio yo‘q.
