# Mossini Portfolio: site + yönetim paneli

```
frontend/   React portfolyo sitesi (Vite). İçeriği API'den okur, API yoksa kendi içindeki metinleri kullanır.
backend/    Python FastAPI API: içerik, giriş, görsel yükleme, iletişim mesajları. Paneli /admin altında sunar.
admin/      Yönetim paneli arayüzü (React). Derlenince backend/app/static/admin içine yazılır.
```

## Panelden yönetilenler

- **Profil ve bağlantılar:** ad, e-posta, GitHub, LinkedIn
- **Site metinleri:** giriş, hakkımda, deneyim, bölüm başlıkları, iletişim, menü, SEO. Her metin TR ve EN yan yana; liste öğeleri (paragraflar, odak alanları vb.) eklenip silinip sıralanabilir.
- **Projeler:** ekle, düzenle, sil, sırala, gizle; TR/EN ad, tür, açıklama; teknoloji etiketleri; GitHub ve demo linkleri; ekran görüntüsü yükleme; arka plan rengi
- **Teknolojiler:** gruplar (TR/EN adı) ve içindeki etiketler
- **Mesajlar:** iletişim formundan gelenler; okundu/okunmadı, silme, e-postayla yanıtlama. İstersen yeni mesaj gelince e-posta bildirimi (SMTP).
- **Ayarlar:** şifre değiştirme (diğer oturumları kapatır), içerik yedeğini indirme ve geri yükleme

## Yerelde çalıştırma

İlk seferde:

```bash
# 1) Backend
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env        # ADMIN_PASSWORD ve SECRET_KEY değerlerini doldur
uvicorn app.main:app --reload --port 8000

# 2) Panel arayüzü (ayrı terminal)
cd admin && npm install && npm run build      # backend/app/static/admin içine derler
# Panel: http://localhost:8000/admin

# 3) Site (ayrı terminal)
cd frontend && npm install
cp .env.example .env        # VITE_API_URL=http://localhost:8000
npm run dev                 # http://localhost:5173
```

Site çalışırken panele http://localhost:5173/admin adresinden de girebilirsin (Vite, canlıdaki gibi /api ve /admin'i 8000'e iletir).

Panelin kodunu değiştirirken `cd admin && npm run dev` ile http://localhost:5174/admin/ adresinden canlı yenilemeyle çalışabilirsin (istekler 8000'deki backend'e yönlenir).

İlk açılışta veritabanı, sitenin mevcut metinleriyle (`backend/app/seed.json`) otomatik doldurulur. Admin hesabı `.env` içindeki `ADMIN_USERNAME` / `ADMIN_PASSWORD` ile oluşturulur. Sonradan şifreyi unutursan:

```bash
cd backend && python -m app.cli create-admin
```

Testler: `cd backend && pytest`

## Nasıl çalışıyor

- Site açılırken `GET /api/content` çağrılır; yanıt sitenin beklediği şekilde gelir (`site`, `projects`, `stack`, `i18n.tr`, `i18n.en`). Son gelen içerik tarayıcıda saklanır, sonraki ziyaretlerde site anında açılır ve arkadan güncellenir.
- API'ye ulaşılamazsa site `src/config/site.ts` ve `src/i18n/*.ts` içindeki gömülü içerikle açılır. Yani backend çökse bile site kapanmaz.
- Paneldeki değişiklik kaydedilince en geç ~30 saniye içinde sitede görünür; siteyi yeniden derlemek gerekmez.
- İletişim formu için hazır yardımcı: `frontend/src/content/index.tsx` içindeki `sendMessage()`. (Sitede henüz form yok; tasarımına uygun bir form eklenince bu fonksiyon çağrılır.)

## Güvenlik

- Şifreler bcrypt ile saklanır; oturum `HttpOnly` + `SameSite=Strict` çerezde (JWT). Panelden yapılan her yazma isteği ayrıca özel bir başlık ister (CSRF koruması).
- Giriş denemeleri ve form mesajları IP başına sınırlanır; formda bot tuzağı (honeypot) alanı var.
- Görseller Pillow ile doğrulanır; yalnızca PNG/JPEG/WEBP/GIF kabul edilir (SVG yok), en fazla 5 MB.
- Görseller veritabanında tutulur; böylece diski her deploy'da sıfırlanan sunucularda kaybolmaz.
- Üretimde mutlaka: uzun rastgele `SECRET_KEY` (Render kendisi üretir), güçlü `ADMIN_PASSWORD`, `COOKIE_SECURE=true`, `CORS_ORIGINS` = sitenin gerçek adresi.

## Yayına alma

Adım adım rehber: **[DEPLOY.md](DEPLOY.md)**

Özet: site Vercel'de, API + panel Render'da (Docker), veritabanı Neon'da. Vercel `/api` ve `/admin` isteklerini arkadan Render'a iletir (`frontend/vercel.json`), yani her şey tek alan adında: `siten.com` site, `siten.com/admin` panel.
