# ifrankShop (ร้าน iFrank) — คู่มือสำหรับ Claude

เว็บเมนูร้าน iFrank ของ Frank — HTML/CSS/JS ล้วน ใช้บนมือถือเป็นหลัก ธีม Candy Pop
- โดเมน: https://www.ifrank.club (Vercel, repo `worksrujikorn/ifrankShop`, ทั้งเว็บ noindex)
- **งานร้านอย่างเดียว** — Southpaw (แอปออกกำลังกาย) ย้ายไป ~/Projects/southpaw แล้ว อย่าแตะจากงานนี้
  (`/southpaw` และ `/api/southpaw*` ที่นี่เป็นแค่ redirect ใน vercel.json)

## โครงสร้าง
```
index.html        หน้าร้าน 4 แท็บ (ร้าน / กลิ่นสัมผัส / ใบสั่งซื้อ / ตั้งค่า)
admin.html        หลังบ้าน (/admin)
story.html        สร้างสตอรี่เมนู 9:16 (/story)
themes.html       แกลเลอรีธีม
assets/shared.js  ธีม, badge, เทอร์ปีน, แกนกลิ่น, กราฟเรดาร์ (ใช้ร่วม index + admin)
api/products.js   เมนู GET สาธารณะ / POST ต้องรหัสแอดมิน
api/orders.js     ออเดอร์ POST สาธารณะ / GET, PATCH แอดมิน
api/visits.js     ตัวนับคนเข้าเว็บ (Redis) POST นับ / GET ดูสถิติ 14 วัน
api/_lib.js       helper (ไม่ใช่ route)
manifest.webmanifest, assets/icons/  ไอคอนแอป + ภาพพรีวิวลิงก์
data/products.json ข้อมูลตั้งต้น/สำรอง
scripts/menu.mjs  สคริปต์เมนู
```
Env: `ADMIN_PASSWORD`, `KV_REST_API_URL`/`KV_REST_API_TOKEN` (หรือ `UPSTASH_REDIS_REST_*`)
ไม่มีการตัดเงินบนเว็บ — เซิร์ฟเวอร์คำนวณราคาใหม่เสมอ

## กติกาการทำงาน
- คุยกับ Frank เป็นภาษาไทยแบบกันเอง ตอบสั้น copy-paste ได้
- แก้ทีละน้อย ไม่ rewrite ทั้งไฟล์
- เช็ก `node --check` ไฟล์ JS ที่แก้ก่อนจบงาน
- commit ได้ แต่ **ห้าม push** จนกว่า Frank จะสั่ง
- ข้อความ commit ขึ้นต้นด้วย `shop:` หรือ `admin:`
