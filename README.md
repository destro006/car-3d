# Proto Rent A Car

[Site](https://proto-rent-a-car-production.up.railway.app/) · [Görsel yönetim](https://proto-rent-a-car-production.up.railway.app/admin)

Uygulama, BMW M4 modelini ve PROTO tabelasını Three.js ile çizer. Model yüklenene kadar aynı sahnenin WebP çıktısını gösterir. WebGL yoksa filo ve fiyat planı kullanılabilir. BMW bir vitrin modelidir. Kiralanabilir araçlar ve günlük ücretler filodan gelir.

Tabelanın krom yüzeyleri kendi stüdyo ışıklarını yansıtır. Üstteki otomobil çizgisi dört LED tüpünden oluşur. PROTO çevresindeki ışık izi, kamerayla hizalanan bir SVG üzerinde 9,2 saniyede bir tur atar. Böylece araç dururken tüm 3D sahne tekrar çizilmez. Hareketi azaltma ayarı açıkken iz sabit kalır.

## Siteyi düzenleme

1. `/admin` sayfasında yönetici parolanızla oturum açın.
2. Metne tıklayıp yazın. Enter ile bitirin, Esc ile vazgeçin. Araç kartından fotoğrafı, ücreti, sınıfı ve ayrıntıları düzenleyin.
3. Bölüm sonundaki **+ İçerik ekle** ile başlık, metin veya görsel ekleyin. **+ Araç** yeni bir kiralanabilir araç ekler. Yeni içerikleri yeniden açarak değiştirebilir veya silebilirsiniz. Yerleşik araçlarda ilk veriye dönüş seçeneği vardır.
4. **Önizle** ile sekmeleri, formları ve bağlantıları deneyin. **Düzenle** ile geri dönün. **Mobil** küçük ekran görünümünü açar.
5. **Yayımla** açık taslağı siteye kaydeder. Aynı anda başka bir oturum içerik yayımladıysa eski taslak kaydın üzerine yazılmaz. Taslak tarayıcı sekmesinde tutulur. Çıkışta yayımlanmamış değişikliklerin silinmesi için onay istenir.

Fiyat planı kullanıcıya toplam ve indirilebilir bir özet verir. Ödeme, stok teyidi, müşteri kaydı ve dış rezervasyon entegrasyonu yoktur. İşletmenin iletişim ve tarife bilgileri yayına alınan ilk sürümde kaynak siteden gelir.

## Yerelde çalıştırma

Node.js 22.15 veya üzeri ve npm kullanın.

```sh
npm ci
npm run build
npm run lint
npm test
npm start
```

Varsayılan adres `http://localhost:3000`. Yönetici girişi için `ADMIN_PASSWORD_HASH` tanımlanmalıdır. Yüksek entropili yönetici anahtarı oluşturmak için aşağıdaki komutu yalnızca kişisel terminalde çalıştırın.

```sh
node --input-type=module -e "import {randomBytes,createHash} from 'node:crypto';const key=randomBytes(32).toString('base64url'); console.log(key,createHash('sha256').update(key).digest('hex'))"
```

İlk değeri parola yöneticisinde saklayın. İkinci değeri sunucunun `ADMIN_PASSWORD_HASH` ortam değişkenine girin. Bu süreç rastgele 256 bit anahtar içindir. Anahtar veya özeti depoya girmemelidir. Oturumlar sekiz saatte veya süreç yeniden başladığında sona erer.

## Railway

`railway.json` dosyası derlemeyi, başlangıç komutunu ve sağlık kontrolünü belirler. `NODE_ENV=production`, dinleme portu için `PORT`, kayıt dizini için `DATA_DIR=/data` kullanılır. `/data` tek sunucu örneğine bağlı kalıcı disktir. `content.json` ve `media/` birlikte yedeklenmelidir. Yayımdan sonra ayrıca derleme gerekmez. Görseller yüklendiği anda benzersiz adres alır. Kullanılmayan dosyalar otomatik silinmez.

## Kaynaklar

- [Model bilgileri ve CC BY 4.0 atfı](assets/models/ATTRIBUTION.md)
- [Poly Haven Studio Small 02](https://polyhaven.com/a/studio_small_02) (CC0)
- [Three.js](vendor/three/LICENSE.txt) ve [meshoptimizer](vendor/three/addons/libs/meshoptimizer-LICENSE.txt)
- [Manrope](assets/fonts/manrope-LICENSE.txt) ve [Space Grotesk](assets/fonts/space-grotesk-LICENSE.txt)
