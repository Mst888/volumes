<div align="center">

# 🔊 Volumes

**Firefox için Sekme Bazlı Ses Kontrolü**

[![Firefox](https://img.shields.io/badge/Firefox-FF7139?style=for-the-badge&logo=Firefox&logoColor=white)](https://www.mozilla.org/firefox/)
[![Version](https://img.shields.io/badge/version-1.1.1-blue?style=for-the-badge)](manifest.json)
[![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)](LICENSE)

</div>

---

## ✨ Özellikler

<table>
<tr>
<td>

🎯 **Sekme Bazlı Kontrol**
- Her sekme için bağımsız ses seviyesi
- Aktif sekme ve ses çalan tüm sekmeler listesi
- Sıra numaralı, favicon'lu görsel liste

</td>
<td>

⚡ **Anlık Ayar**
- 0%, 25%, 50%, 75%, 100% preset butonları
- Kaydırıcı ile hassas ayar (0-100%)
- Anlık ses değişimi

</td>
</tr>
<tr>
<td>

🌐 **Tüm Siteler**
- YouTube, Spotify, Twitch desteği
- Shadow DOM ve iframe desteği
- Dinamik yüklenen medyaları otomatik algılar

</td>
<td>

🎨 **Kişiselleştirme**
- Açık/Koyu/Sistem teması
- Türkçe/İngilizce dil desteği
- Sayfada ses rozeti göster/gizle

</td>
</tr>
</table>

---

## 📸 Ekran Görüntüsü

```
┌─────────────────────────────┐
│  Volumes               [⚙️]  │
├─────────────────────────────┤
│  youtube.com                │
│  [━━━━━●━━━━━] 50%         │
│  [0%] [25%] [50%] [75%] [💯]│
├─────────────────────────────┤
│  SES ÇALAN SEKMELER         │
│  ① 🎵 spotify.com  [━━●━━]  │
│  ② 📺 twitch.tv    [━━━━●]  │
└─────────────────────────────┘
```

---

## 🚀 Kurulum

### Geliştirici Modu (Test)

```bash
# 1. Firefox'da about:debugging adresine git
about:debugging#/runtime/this-firefox

# 2. "Geçici Eklenti Yükle" butonuna tıkla

# 3. manifest.json dosyasını seç
```

### Manuel Adımlar

| Adım | İşlem |
|------|-------|
| 1️⃣ | Firefox'u aç ve `about:debugging` git |
| 2️⃣ | "This Firefox" sekmesine tıkla |
| 3️⃣ | "Load Temporary Add-on" butonuna bas |
| 4️⃣ | `manifest.json` dosyasını seç |

---

## 📁 Dosya Yapısı

```
volumes/
├── 📄 manifest.json      # v2, 1.1.1
├── 📜 background.js      # Event handlers
├── 📜 content.js         # Media injection
├── 🎨 popup.html         # Minimalist UI
├── 📜 popup.js           # Popup logic
├── 🎨 options.html       # Settings page
├── 📜 options.js         # Settings logic
└── 🖼️  icons/             # SVG icons
```

---

## 🎮 Kullanım

### Popup (Araç Çubuğu)

1. 🔊 **Volumes** ikonuna tıkla
2. Ana sekme için ses ayarla
3. Alttaki listede diğer sekmeleri gör
4. Sürgü ile her sekme için ayrı ses ayarla

### Ayarlar

- ⚙️ Butonu → Inline ayarlar paneli
- "Tam ayarlar sayfası" → about:addons
- Sağ tık menüsü → "Volumes Ayarları"

---

## ⚙️ Teknik Detaylar

| Teknoloji | Kullanım |
|-----------|----------|
| `WebExtensions API` | Firefox Manifest v2 |
| `browser.tabs` | Sekme yönetimi |
| `content_scripts` | Sayfa içi enjeksiyon |
| `MutationObserver` | DOM değişiklik izleme |
| `Shadow DOM` | Deep media scanning |
| `WeakSet` | Memory-safe tracking |

---

## 🔒 Gizlilik

- ✅ Hiçbir veri sunucuya gitmez
- ✅ Tüm işlemler yerel (localStorage)
- ✅ Açık kaynak kod
- ✅ İzleme yok, analytics yok

---

## 📜 Lisans

MIT © 2024

<div align="center">

**[⬆ Yukarı Dön](#volumes)**

</div>
