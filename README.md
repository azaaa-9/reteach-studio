# ReTeach Studio — Vercel хувилбар

Ногоон хөгжлийн цахим портфолио. Өмнөх дизайныг хадгалж, Cloudflare хамаарлыг Vercel Blob + Next.js болгон сольсон.

## 1. VS Code дээр ажиллуулах (нууц түлхүүр шаардлагагүй)

Node.js 22.13+ суулгасан байна. Хавтсаа VS Code-оор нээгээд Terminal дээр:

```bash
npm ci
npm run dev
```

Terminal дээрх localhost хаягийг нээнэ. Энэ горимд материал, зураг, PPT, видео нь төслийн **.reteach-data/** хавтаст хадгалагдана. Хавтсаа устгаж болохгүй. Локал файл бүр 2 MiB хэсгээр дамждаг тул хуучин нэг хүсэлтийн хэмжээний алдаа гарахгүй. Локал өгөгдөл Vercel-д автоматаар шилжихгүй. Хуучин Cloudflare хувилбарын файл болон мэдээлэл энэ шинэ архивт ороогүй.

## 2. Vercel-д байрлуулах

1. GitHub-д шинэ repository үүсгээд энэ хавтасны агуулгыг repository-ийн үндсэн түвшинд оруулна. GitHub-д node_modules, .next, .reteach-data, .env.local, .vercel хавтас, түлхүүрүүд оруулахгүй.
2. Vercel.com → Add New → Project → Import Git Repository. Framework Preset: **Next.js**, Root Directory: ./, Build Command болон Output Directory: default. Deploy.
3. Vercel төслийн **Storage** → Create Storage → **Blob** → **Private** сонгоно. Store нэрээ өгч, тухайн төсөлтэй холбоно. Production, Preview, Development орчноос шаардлагатай орчноо сонгоно.
4. Vercel төслийн Settings → Environment Variables-д `BLOB_READ_WRITE_TOKEN` үүссэн эсэхийг шалгана. Байхгүй бол Private Blob store-ийн Settings/Connect Project хэсгээс read-write token авч зөвхөн Environment Variables-д хадгална. Токеныг код, GitHub, чат, вебсайтад оруулахгүй.
5. Environment Variables-д `ADMIN_PASSWORD` нэмээд өөрөө сонгосон урт, дахин ашиглаагүй нууц үг оруулна. `VIEWER_PASSWORD` нэмэх эсэхээ шийд: нэмбэл үзэгч хүртэл нууц үг шаардлагатай; нэмэхгүй бол gallery линктэй хүн бүр унших боломжтой. Сурагчдын зөвшөөрөлгүй зураг нийтлэхгүй. Эдгээр орчны хувьсагчийг Production-д хадгална.
6. Deployments → хамгийн сүүлийн deployment → Redeploy.
7. Сайтаа нээгээд Нэвтрэх → ADMIN_PASSWORD → Материал нэмэх.

Storage тохиргоогүй үед deployment build боломжтой ч материалын сан тохиргоо дутуу гэсэн мэдэгдэл харуулна. Тохируулсны дараа заавал дахин deploy хийнэ.

## 3. Файл ба хязгаар

- Нэг картанд 1000 хүртэл файлыг нэг нэгээр эсвэл олноор сонгож болно.
- Нэг файл 5 GiB хүртэл. Энэ нь аппын зориуд тавьсан дээд хязгаар; Vercel төлөвлөгөөний бодит хадгалалт, төлбөр, үйлдлийн тоо, сүлжээний нөхцөл өөр байна.
- Vercel горимд файл browser-оос шууд Private Blob store руу байршуулна. 10 MiB-аас том файлд multipart ашиглана. API серверээр зөвхөн жижиг metadata хүсэлт дамжина.
- Файл дээр дарахад бүтэн дэлгэцийн Preview нээгдэнэ. Зураг, PDF, видео, аудио, PPTX, DOCX, XLSX, текст болон кодыг татахгүйгээр үзнэ. Өмнөх/дараах товч, файлын жагсаалт, Esc болон дарааллын сум товч ашиглана. PDF/зураг/видео/аудиог шинэ табд нээх сонголттой.
- PPTX, DOCX, XLSX харагдац нь браузерт дүрслэгддэг бөгөөд эх Office програмын бүх эффект, фонт, хүснэгтийн загвар, томьёог яг ижил харуулахгүй. PPTX/DOCX/XLSX харагдац 100 MiB хүртэл, текст 5 MiB хүртэл; Excel эхний 300 мөр, 60 баганыг харуулна. Хуучин .ppt/.doc/.xls, ZIP болон бусад дэмжигдэхгүй форматыг татна, эсвэл PDF болгож нэмнэ. Upload-ийн 5 GiB хязгаар өөрчлөгдөөгүй. Гадны Office Viewer руу материалыг илгээхгүй.

- Нэвтрэх нууц үгээ нууц хадгална. Viewer password тавиагүй бол үзүүлэхэд зөвшөөрөлтэй материалыг л нийтэлнэ.
- Хадгалах товч дарсны дараа бүх файл хийгдэхийг хүлээнэ. Сүлжээ тасарвал тухайн цонхонд дахин хадгалах боломжтой. Хадгалахаас өмнө цонх хаавал зарим файл Storage-д үлдэж болох тул шаардлагатай бол Blob dashboard-оор цэвэрлэнэ.
- App metadata per-card JSON файлаар private Blob-д хадгалагддаг. Нэмэлт SQL database шаардлагагүй.

## 4. Шалгалт

`npm run check`, `npm run build` амжилттай. Локал Next.js production server дээр нэг картад 7 MiB, 5 MiB, жижиг файл байршуулж, буцаан татахад SHA-256 хэшүүд ижил гарсныг шалгасан. Vercel-д бодитоор deploy хийж, Blob credentials холбох ёстой; тухайн онлайн хадгалалтыг энэ орчноос баталгаажуулаагүй.

Албан ёсны лавлагаа:
- https://vercel.com/docs/vercel-blob/client-upload
- https://vercel.com/docs/vercel-blob/private-storage
- https://vercel.com/docs/vercel-blob/usage-and-pricing

## 5. Өмнөх хувилбараа шинэчлэх (Preview)

**Өмнөх материал хадгалагдана.** Шинэ архивт таны байршуулсан файлууд байхгүй.

- VS Code: өмнөх төслөө нөөцлөөд, шинэ архивын агуулгыг хуучин төслийн үндсэн хавтаст хуулж давхардсан кодын файлуудыг солих, **.reteach-data/** ба **.env.local**-г хэвээр хадгалах. Хуучин серверээ Ctrl+C дарж зогсоогоод `npm ci`, `npm run dev` ажиллуул.
- Vercel: өмнөхтэй ижил GitHub repository-д шинэ код болон package-lock.json-ийг оруулж commit/push хийнэ. Ижил Vercel төсөл, Private Blob store, environment variables-аа хэвээр ашиглана. Төслийг шинээр үүсгэх, storage устгах хэрэггүй.
- PPTX renderer нь npm run dev, npm run build үед автоматаар үүснэ. Бусад Office форматын дүрслэгч нь хэрэгтэй үед л ачаалагдана.

### Preview шинэчлэлийн шалгалт

TypeScript болон production build амжилттай. Локал API-аар жишээ PPTX, DOCX, XLSX, TXT, PNG файлуудыг stream хийж эх файлтай байт бүрээр нь тулгасан. DOCX/XLSX parser-ийн жишээ агуулгыг шалгасан. Энэ орчинд Chromium-ийн executable байхгүй тул браузер доторх PPTX дүрслэлт, товчлуурын end-to-end шалгалт хийгдээгүй; онлайн Vercel deployment мөн хэрэглэгчийн Storage-тай холбож шалгагдаагүй.
