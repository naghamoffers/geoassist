# نشر GeoAssist على الإنترنت — Render + MongoDB Atlas (مجاناً)

هاد الدليل كيشرح ليك، خطوة بخطوة وبالنقر بالضبط، كيفاش تنشر المشروع الحقيقي
على الإنترنت: الـ backend على **Render**، قاعدة البيانات على **MongoDB Atlas**،
والـ frontend على **Render** حتى هو. الثمن الإجمالي: **0 درهم**.

الترتيب مهم: **Atlas أولاً** (قاعدة البيانات) ← **GitHub** (الكود) ← **Render** (النشر).

---

## الخطوة 1 — MongoDB Atlas (قاعدة البيانات)

1. ادخل إلى <https://www.mongodb.com/cloud/atlas/register> وأنشئ حساباً
   (بـ Google أو بالإيميل).
2. بعد الدخول، اضغط **« Build a Database »** (أو **Create**).
3. اختر الخطة **M0 — FREE** (المجانية).
4. اختر المزوّد **AWS** وأقرب منطقة (مثلاً Paris أو Frankfurt)، واترك اسم
   الـ cluster كما هو (Cluster0)، ثم اضغط **Create** وانتظر حتى يجهز
   (دقيقة أو دقيقتان).
5. **إنشاء مستخدم قاعدة البيانات:** من القائمة اليسرى اضغط
   **Database Access** ← **Add New Database User**:
   - **Username:** اكتب اسماً بسيطاً، مثلاً `geoassist`
   - **Password:** اضغط **Autogenerate Secure Password** ثم **انسخ كلمة السر
     واحتفظ بها** (ستحتاجها بعد قليل). تجنّب الرموز الخاصة `@ : / ? #`
     في كلمة السر حتى لا تفسد رابط الاتصال.
   - اترك الصلاحية **Read and write to any database** كما هي.
   - اضغط **Add User**.
6. **السماح بالاتصال من أي مكان:** من القائمة اليسرى اضغط
   **Network Access** ← **Add IP Address** ← اختر
   **Allow access from anywhere** (ستظهر `0.0.0.0/0`) ← **Confirm**.
   (هذا ضروري لأن خادم Render لا يملك IP ثابتاً في الخطة المجانية.)
7. **نسخ رابط الاتصال:** ارجع إلى **Database** ← اضغط **Connect** بجانب
   الـ cluster ← اختر **Drivers** ← انسخ الرابط الذي يظهر، شكله هكذا:

   ```
   mongodb+srv://geoassist:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

8. **عدّل الرابط بيدك** قبل استعماله:
   - عوّض `<password>` بكلمة السر الحقيقية التي نسختها في الخطوة 5.
   - أضف `/geoassist` قبل علامة `?` (هذا اسم قاعدة البيانات).

   النتيجة النهائية تكون هكذا:

   ```
   mongodb+srv://geoassist:كلمة-السر@cluster0.xxxxx.mongodb.net/geoassist?retryWrites=true&w=majority
   ```

   احتفظ بهذا الرابط، ستلصقه في Render بعد قليل. **لا تشاركه مع أحد ولا
   تضعه في الكود.**

---

## الخطوة 2 — GitHub (رفع الكود)

1. ادخل إلى <https://github.com> وسجّل الدخول (أو أنشئ حساباً).
2. اضغط **New** (أو علامة **+** في الأعلى ← **New repository**).
3. **Repository name:** اكتب `geoassist`
4. اختر **Public** (أو Private، الاثنان يعملان مع Render).
5. **مهم:** لا تُفعّل أي خيار من « Add a README file » و« Add .gitignore »
   و« Choose a license » — اترك المستودع فارغاً تماماً.
6. اضغط **Create repository** وانسخ رابط المستودع، شكله:

   ```
   https://github.com/اسم-حسابك/geoassist.git
   ```

7. ادفع الكود من حاسوبك (داخل مجلد المشروع `app/`) بهذه الأوامر، مع تعويض
   الرابط برابطك:

   ```bash
   git remote add origin https://github.com/اسم-حسابك/geoassist.git
   git branch -M main
   git push -u origin main
   ```

   > ملاحظة: إذا ربطت حساب GitHub ديالك مع Muse، يقدر هو يدفع الكود
   > بلاصتك — غير قول ليه.

---

## الخطوة 3 — Render (النشر)

1. ادخل إلى <https://render.com> وأنشئ حساباً — **الأسهل: « Sign up with
   GitHub »**، هكذا يتصل Render بمستودعاتك مباشرة.
2. في لوحة التحكم اضغط **New +** ← **Blueprint**.
3. اختر مستودع **geoassist** من القائمة (إذا لم يظهر، اضغط
   **Configure account** واسمح لـ Render بالوصول إلى المستودع).
4. سيقرأ Render ملف `render.yaml` الموجود في المشروع ويقترح خدمتين:
   - **geoassist-backend** — الـ API (Node.js)
   - **geoassist-frontend** — الواجهة (موقع ثابت)
5. قبل الإنشاء، سيطلب منك Render ملء المتغيرات السرية. املأها هكذا بالضبط:

   **في geoassist-backend:**
   | المتغير | القيمة |
   |---|---|
   | `MONGODB_URI` | رابط Atlas الكامل من الخطوة 1 (مع كلمة السر و`/geoassist`) |
   | `JWT_SECRET` | سلسلة طويلة عشوائية من عندك (40 حرفاً أو أكثر، امزج حروفاً وأرقاماً) — لا تشاركها مع أحد |
   | `CLIENT_URL` | `https://geoassist-frontend.onrender.com` |

   **في geoassist-frontend:**
   | المتغير | القيمة |
   |---|---|
   | `VITE_API_URL` | `https://geoassist-backend.onrender.com/api` |

   > لماذا نكتب الروابط قبل أن توجد؟ لأن Render يسمّي الخدمات بأسمائها:
   > `geoassist-backend` تصبح `https://geoassist-backend.onrender.com`
   > وهكذا. إذا كان الاسم مأخوذاً من شخص آخر، يضيف Render لاحقة عشوائية
   > (مثل `geoassist-backend-x7k2.onrender.com`) — في هذه الحالة صحّح
   > القيم بعد النشر كما هو مشروح في « تصحيح الروابط » أسفله.

6. اضغط **Apply** (أو **Create Blueprint**) وانتظر: أول نشر يأخذ بضع دقائق
   (الـ backend يثبّت الحزم ثم يقلع، والـ frontend يُبنى).
7. عندما تظهر حالة **Live** في الخدمتين، افتح رابط الـ frontend:
   `https://geoassist-frontend.onrender.com`

### تصحيح الروابط (إذا أضاف Render لاحقة لاسم خدمة)

- **CLIENT_URL خاطئ:** ادخل خدمة **geoassist-backend** ← تبويب
  **Environment** ← عدّل `CLIENT_URL` إلى رابط الـ frontend الحقيقي
  (بدون `/` في الأخير) ← **Save Changes** (سيعيد النشر تلقائياً).
- **VITE_API_URL خاطئ:** ادخل خدمة **geoassist-frontend** ← تبويب
  **Environment** ← عدّل `VITE_API_URL` إلى رابط الـ backend الحقيقي
  متبوعاً بـ `/api` ← **Save Changes** ← ثم **Manual Deploy** ←
  **Deploy latest commit** (ضروري لأن متغيرات `VITE_*` تُدمج وقت البناء).

---

## الخطوة 4 — البيانات التجريبية (تلقائية)

عند أول إقلاع، إذا كانت قاعدة البيانات فارغة، يزرع الـ backend تلقائياً
البيانات التجريبية (قطاعات، 6 مواقع، 10 تدخلات، 4 حسابات). لا تحتاج أي أمر.

الحسابات (كلمة السر للجميع: `demo1234`):

| الدور | الإيميل |
|---|---|
| زبونة | `sara.client@geoassist.ma` |
| زبون | `omar.client@geoassist.ma` |
| تقني | `yassine.tech@geoassist.ma` |
| تقني | `karim.tech@geoassist.ma` |

---

## الخطوة 5 — التحقق أن كل شيء يعمل

1. افتح رابط الـ frontend وسجّل الدخول كـ **Sara**.
2. بلّغ على عطل جديد من أحد مواقعها.
3. **حدّث الصفحة (Reload):** إذا بقي التبليغ ظاهراً، فالبيانات محفوظة فعلاً
   في MongoDB Atlas — هذا هو الفرق مع نسخة التجربة.
4. افتح نافذة تصفح خاص (Incognito) وسجّل الدخول كـ **Yassine**، فعّل
   التوفر، حدّد موقعك، وابحث في « Demandes proches »: يجب أن تجد التبليغ،
   خذه، ابدأه، ثم أنهِه.

---

## تنبيهات الخطة المجانية

- **الـ backend ينام:** في خطة Render المجانية، الخدمة تنام بعد حوالي
  **15 دقيقة** بدون استعمال، وأول طلب بعد النوم يأخذ حوالي **50 ثانية**
  حتى تستيقظ (الصفحة قد تبدو « عالقة » في تسجيل الدخول). **قبل الـ
  soutenance، افتح الموقع قبل بضع دقائق** لتوقظه، وجرّب تسجيل الدخول مرة.
- **Atlas M0 مجاني للأبد** (512 MB، أكثر من كافٍ لهذا المشروع).
- **الـ frontend لا ينام أبداً** (موقع ثابت).
- الثمن الإجمالي: **0 درهم**، بدون بطاقة بنكية.

## إذا وقع مشكل

| العرَض | السبب المرجّح والحل |
|---|---|
| تسجيل الدخول يفشل / خطأ شبكة | `VITE_API_URL` خاطئ أو ناقص `/api` في الأخير — صحّحه ثم أعد نشر الـ frontend (Manual Deploy) |
| خطأ CORS في Console المتصفح | `CLIENT_URL` لا يطابق رابط الـ frontend بالضبط (تحقق من `https://` وبدون `/` أخير) |
| نشر الـ backend يفشل | افتح تبويب **Logs** في Render: غالباً كلمة سر Atlas خاطئة في `MONGODB_URI`، أو نسيت خطوة **Network Access → 0.0.0.0/0** |
| الصفحة بيضاء بعد تحديث رابط داخلي | لا يجب أن يحدث: `render.yaml` يوجّه كل الروابط إلى `index.html` — تأكد أن النشر تم عبر Blueprint |

---

## بديل بدون بطاقة بنكية — Vercel (خطة Hobby المجانية)

إذا طلب Render بطاقة بنكية للتحقق من الهوية، يمكن نشر نفس المشروع على
**Vercel** بخطة **Hobby** المجانية، **بدون أي بطاقة**. الفكرة: نستورد نفس
مستودع GitHub (`naghamoffers/geoassist`) **مرتين** كمشروعين منفصلين —
واحد للـ backend وواحد للـ frontend. ملفا `backend/vercel.json` و
`frontend/vercel.json` وملف `backend/api/index.js` (نقطة دخول الـ backend
بصيغة serverless) موجودة أصلاً في المستودع، فلا حاجة لتعديل أي كود.
قاعدة البيانات تبقى MongoDB Atlas كما في الخطوة 1.

### الخطوة أ — إنشاء حساب Vercel

1. ادخل إلى [vercel.com](https://vercel.com) واضغط **Sign Up**.
2. اختر **Continue with GitHub** وسجّل الدخول بحساب GitHub الخاص بك
   (`naghamoffers`) ووافق على الربط.
3. اختر خطة **Hobby** (مجانية، لا تطلب بطاقة بنكية).

### الخطوة ب — مشروع الـ backend

1. في لوحة تحكم Vercel: **Add New… → Project**.
2. اختر مستودع **`geoassist`** من قائمة مستودعات GitHub واضغط **Import**.
   (إذا لم يظهر المستودع، اضغط **Adjust GitHub App Permissions** واسمح
   لـ Vercel بالوصول إليه.)
3. في صفحة الإعداد:
   - **Project Name:** `geoassist-backend`
   - **Root Directory:** اضغط **Edit** واختر **`backend`**
   - اترك إعدادات البناء الافتراضية كما هي.
4. افتح قسم **Environment Variables** وأضف المتغيرات الأربعة التالية
   (الاسم في اليسار، والقيمة في اليمين):

   | الاسم | القيمة |
   |---|---|
   | `MONGODB_URI` | رابط Atlas مع كلمة السر الخاصة بك واسم القاعدة: `mongodb+srv://boussouir487_db_user:<كلمة-السر>@geoassist.kdo0bue.mongodb.net/geoassist` |
   | `JWT_SECRET` | سلسلة عشوائية طويلة من عندك (مثلاً 40 حرفاً مختلطاً) — لا تشاركها مع أحد |
   | `NODE_ENV` | `production` |
   | `CLIENT_URL` | `https://geoassist-frontend.vercel.app` (رابط مؤقت، سنصححه في الخطوة د إذا تغيّر) |

5. اضغط **Deploy** وانتظر حتى ينتهي النشر (دقيقة أو دقيقتان).
6. سجّل **رابط الـ backend** الذي يعطيه Vercel، غالباً:
   `https://geoassist-backend.vercel.app`
   يمكنك اختباره بفتح `https://geoassist-backend.vercel.app/api/sante`
   في المتصفح: يجب أن يظهر `{"statut":"ok","service":"geoassist"}`.

### الخطوة ج — مشروع الـ frontend

1. عد إلى لوحة التحكم: **Add New… → Project** من جديد.
2. استورد نفس المستودع **`geoassist`** مرة ثانية.
3. في صفحة الإعداد:
   - **Project Name:** `geoassist-frontend`
   - **Root Directory:** اضغط **Edit** واختر **`frontend`**
   - سيتعرف Vercel تلقائياً على Vite ويضبط أمر البناء ومجلد الإخراج.
4. في **Environment Variables** أضف متغيراً واحداً:

   | الاسم | القيمة |
   |---|---|
   | `VITE_API_URL` | `https://geoassist-backend.vercel.app/api` (رابط الـ backend من الخطوة ب + `/api` في الأخير) |

5. اضغط **Deploy** وانتظر انتهاء النشر، ثم سجّل **رابط الـ frontend**،
   غالباً: `https://geoassist-frontend.vercel.app`

### الخطوة د — تصحيح الروابط إذا أضاف Vercel لاحقة

أحياناً يكون الاسم محجوزاً فيضيف Vercel لاحقة عشوائية، مثل
`geoassist-frontend-abc123.vercel.app`. في هذه الحالة صحّح المتغيرات
لتطابق الروابط الحقيقية بالضبط، ثم أعد نشر المشروع المتأثر:

- إذا تغيّر رابط الـ **frontend**: في مشروع `geoassist-backend` ادخل إلى
  **Settings → Environment Variables** وعدّل `CLIENT_URL` إلى رابط
  الـ frontend الحقيقي (بدون `/` في الأخير)، ثم **Deployments → ⋯ →
  Redeploy**.
- إذا تغيّر رابط الـ **backend**: في مشروع `geoassist-frontend` عدّل
  `VITE_API_URL` إلى رابط الـ backend الحقيقي + `/api`، ثم أعد النشر
  بنفس الطريقة. (متغيرات `VITE_*` تُدمج وقت البناء، فإعادة النشر ضرورية.)

### الخطوة هـ — التحقق أن كل شيء يعمل

1. افتح رابط الـ frontend في المتصفح.
2. سجّل الدخول بحساب تجريبي: `sara.client@geoassist.ma` / `demo1234`
   (البيانات التجريبية تُنشأ تلقائياً عند أول طلب إذا كانت قاعدة Atlas
   فارغة، تماماً كما في Render).
3. بلّغ عن عطل جديد من حساب Sara، ثم **حدّث الصفحة (Refresh)**:
   إذا بقي التبليغ ظاهراً، فالبيانات محفوظة فعلاً في MongoDB Atlas.
4. جرّب أيضاً تحديث صفحة داخلية (مثل صفحة تفاصيل تدخل): يجب أن تبقى
   الصفحة تعمل بفضل إعادة التوجيه في `frontend/vercel.json`.

### ملاحظات خطة Vercel المجانية

- **بدون بطاقة بنكية**، والثمن الإجمالي **0 درهم** (Hobby + Atlas M0).
- الـ backend يعمل بصيغة **serverless**: أول طلب بعد فترة خمول يأخذ
  حوالي **ثانية إلى ثانيتين** إضافيتين (بداية باردة)، ثم تصبح الطلبات
  سريعة. لا يوجد « نوم » طويل كما في Render.
- قبل الـ soutenance، افتح الموقع وسجّل الدخول مرة واحدة لتسخينه.
