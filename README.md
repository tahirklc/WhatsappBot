# 🚀 WhatsApp Profesyonel Takip Botu (V9 - Ultra Performans)

Bu proje, yoğun mesaj trafiğine sahip (50+) WhatsApp grubu ve kanalını aynı anda donmadan takip edebilmek, belirlenen anahtar kelimeleri anında yakalamak ve modern bir web paneli üzerinden yönetmek için geliştirilmiş profesyonel bir otomasyon sistemidir.

## ❓ Bu Bot Ne İşe Yarar?

Özellikle alım-satım, ihale, iş ilanları ve ticari fırsat kovalayan kullanıcılar için 7/24 kesintisiz çalışacak şekilde tasarlanmıştır.

* **Fırsatları Kaçırmaz:** Sadece sizin belirlediğiniz anahtar kelimeleri (örn: *fiyat, satılık, acil, alıyorum*) içeren mesajları on binlerce mesaj arasından saniyeler içinde cımbızla çeker.
* **Asla Donmaz:** Node.js, Baileys ve SQLite (WAL Modu) altyapısıyla kodlanmıştır. Geçmiş mesaj senkronizasyonunu atlayan ve RAM kullanımını otomatik optimize eden mimarisi sayesinde sunucuyu asla yormaz ve kilitlenmez.
* **Gizli Numaraları Bulur:** WhatsApp gruplarındaki gizli numaraların (LID) arkasındaki gerçek telefon numaralarını tespit eder.
* **Spam Koruması:** Aynı kişinin aynı mesajı üst üste atması durumunda veritabanını çöpe çevirmemek için geçici spam filtresi uygular.
* **Modern Web Paneli:** Yakalanan fırsat mesajlarını, gönderen kişiyi ve saati canlı (Socket.io) olarak web arayüzüne düşürür.
* **Excel Çıktısı (CSV):** Web panelindeki yakalanmış mesajları tek tıkla Excel formatında indirebilir, müşteri datası oluşturabilirsiniz.

---

## ⚙️ Sistem Gereksinimleri

Bu projeyi kendi bilgisayarınızda veya bir Windows/Linux VPS (Sanal Sunucu) üzerinde çalıştırabilirsiniz.
* **Node.js** (v18 veya üzeri önerilir)
* **Git** (Projeyi klonlamak için)

---

## 🛠️ Kurulum Adımları

Projeyi sıfırdan kurmak ve çalıştırmak için aşağıdaki adımları sırasıyla izleyin.

### 1. Projeyi İndirin
Terminalinize (veya CMD/PowerShell) aşağıdaki komutu yazarak projeyi bilgisayarınıza çekin ve klasörün içine girin:
```bash
git clone [https://github.com/tahirklc/WhatsappBot.git]
cd WhatsappBotPro

2. Kütüphaneleri Yükleyin
Gerekli altyapı paketlerini kurmak için şu komutu çalıştırın:

Bash
npm install
3. Anahtar Kelimelerinizi Ayarlayın
Proje ana dizininde bulunan keywords.txt dosyasını açın. Yakalamak istediğiniz kelimeleri alt alta gelecek şekilde yazıp kaydedin. Bot çalışırken bu dosyayı güncellediğinizde sistemi yeniden başlatmanıza gerek kalmaz, anında algılar.

🚀 Botu Çalıştırma ve WhatsApp'a Bağlama
Tüm kurulum bittikten sonra botu başlatmak için şu komutu girin:

Bash
node index.js
Komutu girdikten birkaç saniye sonra terminal ekranınızda büyük bir Karekod (QR Kod) belirecektir.

Telefonunuzdan WhatsApp uygulamasını açın.

Sağ üst köşeden Bağlı Cihazlar (Linked Devices) > Cihaz Bağla seçeneğine dokunun.

Terminaldeki karekodu telefonunuza okutun.

Terminalde ✅ Sistem Aktif (ULTRA Performans Modu) yazısını gördüğünüzde botunuz grupları dinlemeye başlamış demektir!

🖥️ Müşteri Paneline Erişim
Bot arka planda çalışırken, yakaladığı mesajları görmek ve silmek için herhangi bir web tarayıcısından şu adrese girin:

👉 http://localhost:3000 (Eğer botu uzak bir sunucuya (VPS) kurduysanız, localhost yerine sunucunuzun IP adresini yazmalısınız. Örn: http://192.168.1.50:3000)

♾️ 7/24 Kesintisiz Çalıştırma (PM2)
Botu sunucunuzda terminali kapatsanız dahi sürekli açık kalması için PM2 kullanmanız şiddetle önerilir.

PM2'yi global olarak kurmak için: npm install -g pm2

Botu arka planda başlatmak için: pm2 start index.js --name "wp-bot"

Sunucu yeniden başladığında botun da otomatik başlaması için: pm2 save

⚠️ Hata Çözümleri ve Uyarılar
Karekod Gelmiyorsa veya Bağlantı Kopuyorsa: Proje klasörü içindeki auth_info_baileys klasörünü tamamen silin ve node index.js komutuyla sistemi taze bir karekod üretmeye zorlayın.

Yasal Uyarı: Bu yazılım tamamen kişisel veya ticari asistanlık amacıyla geliştirilmiştir. WhatsApp'ın hizmet şartlarını ihlal edecek düzeyde aşırı spam mesaj atımı numaralarınızın yasaklanmasına yol açabilir. Sorumluluk kullanıcıya aittir.
