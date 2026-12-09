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
