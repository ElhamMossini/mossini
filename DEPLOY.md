# Yayına alma rehberi

Sonuç: her şey **tek adreste**.

```
siten.com            → portfolyo sitesi (Vercel)
siten.com/admin      → yönetim paneli   (Vercel arkadan Render'a iletir)
siten.com/api/...    → API              (Vercel arkadan Render'a iletir)
```

Ziyaretçi Render adresini hiç görmez. Panel girişi aynı alan adında olduğu için oturum çerezi sorunsuz çalışır.

| Parça | Nerede | Ücret |
| --- | --- | --- |
| Site (`frontend/`) | Vercel | Ücretsiz |
| API + panel (`Dockerfile`) | Render | Ücretsiz |
| Veritabanı | Neon (PostgreSQL) | Ücretsiz |

Toplam ~20 dakika. Sırayla git, çünkü her adım bir öncekinin adresini kullanıyor.

---

## 1) GitHub'a yükle

GitHub'da yeni bir repo aç (ör. `mossini`, Private olabilir). Sonra `mossini` klasöründe:

```bash
cd ~/Desktop/mossini
git init
git add .
git status          # .env, venv, node_modules, data LİSTEDE OLMAMALI
git commit -m "İlk sürüm"
git branch -M main
git remote add origin https://github.com/KULLANICI_ADIN/mossini.git
git push -u origin main
```

`git status` çıktısında `.env` görürsen dur, yükleme: şifren içinde.

## 2) Veritabanı: Neon

1. https://neon.tech → GitHub ile giriş → **New project** (bölge: Frankfurt / `eu-central-1`).
2. **Connection string**'i kopyala. Şuna benzer:
   `postgresql://kullanici:sifre@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`

(Render'ın kendi ücretsiz veritabanı 30 gün sonra siliniyor, Neon'unki silinmiyor. Bu yüzden Neon.)

## 3) API + panel: Render

1. https://render.com → GitHub ile giriş → **New → Blueprint** → `mossini` reposunu seç.
2. Render `render.yaml` dosyasını okuyup `mossini-api` servisini gösterir. Şu üç değeri sorar:
   - `DATABASE_URL` → 2. adımdaki Neon adresi
   - `ADMIN_PASSWORD` → panele gireceğin güçlü şifre
   - `CORS_ORIGINS` → şimdilik `https://mossini.vercel.app` (4. adımda kesinleşir, sonra düzeltebilirsin)
3. **Apply**. İlk derleme birkaç dakika sürer.
4. Bitince servisin adresini not al: `https://mossini-api.onrender.com` gibi.
   Kontrol: `https://mossini-api.onrender.com/api/health` → `{"ok":true}`

**Adres farklı çıktıysa** (ör. `mossini-api-x1y2.onrender.com`): `frontend/vercel.json` içindeki iki `mossini-api.onrender.com` yazısını kendi adresinle değiştir, commit + push yap.

## 4) Site: Vercel

1. https://vercel.com → GitHub ile giriş → **Add New → Project** → `mossini` reposunu seç.
2. **Root Directory: `frontend`** (önemli). Framework otomatik "Vite" gelir; başka ayar gerekmez.
   Ortam değişkeni ekleme. Site, API'yi otomatik olarak aynı adresten okur.
3. **Deploy**. Adresin `https://mossini.vercel.app` gibi olur.
4. Render'a dön → `mossini-api` → **Environment** → `CORS_ORIGINS` değerini Vercel adresinle aynı yap → kaydet.

Kontrol:
- `https://mossini.vercel.app` → site açılır
- `https://mossini.vercel.app/admin` → panel giriş ekranı. Kullanıcı: `admin`, şifre: Render'da yazdığın.

## 5) Kendi alan adın (isteğe bağlı)

1. Alan adını al (ör. `elhammossini.com`; Namecheap, Cloudflare, GoDaddy, isimtescil…).
2. Vercel → proje → **Settings → Domains** → alan adını ekle. Vercel sana DNS kayıtlarını gösterir; bunları alan adını aldığın yerin DNS ayarlarına gir.
3. Render'da `CORS_ORIGINS` → `https://elhammossini.com,https://mossini.vercel.app`

Panel artık `https://elhammossini.com/admin`.

---

## Bilmen gerekenler

- **İlk açılış yavaş olabilir.** Render'ın ücretsiz servisi 15 dk kullanılmayınca uyur, ilk istekte ~1 dk içinde uyanır. Site bu sırada da açılır (gömülü/önbellekteki içerikle), sadece paneli açarken ilk seferde bekleyebilirsin; açılmazsa sayfayı yenile. Hiç uyumasın istersen Render'da ücretli plana (~7$/ay) geçebilirsin.
- **Güncelleme:** kodu değiştirip `git push` yaptığında Vercel ve Render kendiliğinden yeniden yayınlar. İçerik değişiklikleri (metin, proje, görsel) için push gerekmez; panelden kaydetmen yeterli.
- **Şifreyi unutursan:** Render → `mossini-api` → **Shell** → `python -m app.cli create-admin`
- **Yedek:** Panel → Ayarlar → içerik yedeğini indir. Ara sıra al.
- `.env` dosyaları GitHub'a gitmez (`.gitignore`). Gerçek şifreler sadece Render'ın Environment ekranında durur.
