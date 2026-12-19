/**
 * Proto Rent A Car — Real Fleet Catalogue & Türkiye Road Atlas Data
 * Every vehicle entry maps directly to the verified photographs in `assets/`
 * and links to a calibrated 3D Studio Stage paint preset.
 */

export const PAINT_PRESETS = {
  matteBlack: {
    id: "matteBlack",
    label: "Frozen Matte Black",
    hex: "#0c0e12",
    metalness: 0.22,
    roughness: 0.60,
    clearcoat: 0.04,
    clearcoatRoughness: 0.66,
    envMapIntensity: 0.38
  },
  titanium: {
    id: "titanium",
    label: "Brooklyn Grey Metallic",
    hex: "#8f99a6",
    metalness: 0.68,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35
  },
  obsidian: {
    id: "obsidian",
    label: "Black Sapphire Metallic",
    hex: "#14171c",
    metalness: 0.74,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35
  },
  cobalt: {
    id: "cobalt",
    label: "Portimao Blue Metallic",
    hex: "#1852ad",
    metalness: 0.72,
    roughness: 0.19,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35
  },
  carmine: {
    id: "carmine",
    label: "Toronto Red Metallic",
    hex: "#aa1e22",
    metalness: 0.68,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35
  },
  volt: {
    id: "volt",
    label: "São Paulo Volt Edition",
    hex: "#cbe346",
    metalness: 0.52,
    roughness: 0.21,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35
  }
};

export const FLEET_VEHICLES = [
  {
    id: "audi-a6-avant",
    name: "Audi A6 Avant S-Line Quattro",
    subtitle: "Executive Performance Tourer · 4×4",
    category: "executive",
    categoryLabel: "EXECUTIVE & GT",
    featured: true,
    image: "assets/car-audi.webp",
    dailyRate: 3650,
    routeTag: "IST → Alaçatı Uzun Yol",
    paintPreset: "titanium",
    pills: ["Quattro AWD", "S-Tronic Otomatik", "5 Koltuk", "565 L Bagaj"],
    summary:
      "Uzun otoyol etapları ve havalimanı VIP iş transferleri için ideal denge. Geniş Avant bagaj hacmi, çift katmanlı akustik camları ve dört çeker Quattro tutuşuyla dört mevsim kusursuz konfor sunar.",
    metrics: [
      { label: "Motor & Güç", value: "2.0 TDI / TFSI · 204 BG" },
      { label: "Şanzıman", value: "7-İleri S-Tronic" },
      { label: "Bagaj Kapasitesi", value: "565 Litre (4 Büyük Valiz)" },
      { label: "Ortalama Tüketim", value: "5.8 L / 100 km" },
      { label: "Minimum Yaş", value: "25 Yaş · 3 Yıl Ehliyet" },
      { label: "Kasko Sınıfı", value: "Full Ticari Rent-A-Car" }
    ],
    features: [
      "Matrix LED far sistemi ve dinamik sinyal aydınlatması",
      "Kablosuz Apple CarPlay, Android Auto ve Bang & Olufsen ses",
      "4 bölgeli tam otomatik iklimlendirme ve ısıtmalı ön koltuklar",
      "İstanbul (IST / SAW) ve İzmir (ADB) 7/24 VIP peron teslimatı"
    ]
  },
  {
    id: "jaguar-xkrs-gt",
    name: "Jaguar XKR-S Coupe Atelier",
    subtitle: "Signature Grand Tourer · Prestij Serisi",
    category: "executive",
    categoryLabel: "EXECUTIVE & GT",
    featured: false,
    image: "assets/hero-road.webp",
    dailyRate: 6400,
    routeTag: "ADB → Bodrum Prestij",
    paintPreset: "cobalt",
    pills: ["5.0 V8 Supercharged", "Otomatik Paddle", "2+2 Coupe", "Özel Tahsis"],
    summary:
      "Özel hafta sonu kaçamakları, davetler ve Ege sahil rotaları için Proto Atelier koleksiyonunun amiral gemisi. Safkan Grand Tourer karakterini concierge teslimat ayrıcalığıyla birleştirir.",
    metrics: [
      { label: "Motor & Güç", value: "5.0L V8 · 550 BG" },
      { label: "0–100 km/s", value: "4.4 Saniye" },
      { label: "Sürüş Modu", value: "GT Comfort & Dynamic Track" },
      { label: "Teslimat Şekli", value: "Kapalı Çekici / Özel Concierge" },
      { label: "Minimum Yaş", value: "27 Yaş · 5 Yıl Ehliyet" },
      { label: "Güvence", value: "VIP Tam Kapsamlı Poliçe" }
    ],
    features: [
      "Karbon fiber ön splitter ve arka difüzör aerodinamik paketi",
      "Performans deri spor koltuklar ve Bowers & Wilkins kabin akustiği",
      "İsteğe bağlı otel veya marina kapısına özel teslimat",
      "7/24 kişisel Proto Concierge hattı erişimi"
    ]
  },
  {
    id: "dodge-durango-gt",
    name: "Dodge Durango GT AWD",
    subtitle: "Full-Size 7-Kişilik VIP SUV",
    category: "vip",
    categoryLabel: "VIP 7-KİŞİLİK",
    featured: false,
    image: "assets/car-dodge.webp",
    dailyRate: 4450,
    routeTag: "IST → Sapanca & Aile",
    paintPreset: "obsidian",
    pills: ["7 Tam Koltuk", "AWD Dört Çeker", "8-İleri Otomatik", "Geniş Kabin"],
    summary:
      "Kalabalık aile yolculukları, kayak merkezi transferleri ve VIP heyet kullanımları için üç sıra tam boy koltuk konforu ve yüksek sürüş hakimiyeti sağlayan güçlü Amerikan SUV.",
    metrics: [
      { label: "Koltuk Düzeni", value: "7 Kişilik (3 Sıra Tam Boy)" },
      { label: "Çekiş Sistemi", value: "Akıllı AWD Dört Çeker" },
      { label: "Şanzıman", value: "8-İleri TorqueFlite Otomatik" },
      { label: "Bagaj Hacmi", value: "487 L – 1.350 L (Katlanır)" },
      { label: "Minimum Yaş", value: "25 Yaş · 3 Yıl Ehliyet" },
      { label: "Çocuk Koltuğu", value: "ISOFIX · Ücretsiz Talep" }
    ],
    features: [
      "Üç bölgeli bağımsız arka kabin klima kontrolü",
      "20 inç parlatılmış alaşım jantlar ve uzun yol süspansiyonu",
      "Elektrikli bagaj kapağı ve anahtarsız çalıştırma",
      "Ücretsiz HGS aktivasyonu ve havalimanı terminal karşılama"
    ]
  },
  {
    id: "toyota-rav4-awd",
    name: "Toyota RAV4 Hybrid AWD",
    subtitle: "Sahil & Doğa Kaçamağı SUV",
    category: "suv",
    categoryLabel: "SUV & 4×4",
    featured: false,
    image: "assets/car-blue.webp",
    dailyRate: 2650,
    routeTag: "AYT → Kaş D400 Sahil",
    paintPreset: "titanium",
    pills: ["Self-Charging Hybrid", "e-CVT Otomatik", "AWD-i", "580 L Bagaj"],
    summary:
      "Akdeniz ve Ege kıyı virajlarında düşük yakıt tüketimi, yüksek görüş açısı ve sessiz hibrit sürüşü bir arada arayanlar için çok yönlü modern SUV.",
    metrics: [
      { label: "Güç Ünitesi", value: "2.5 Hybrid · 222 BG AWD-i" },
      { label: "Şanzıman", value: "Sarsıntısız e-CVT Otomatik" },
      { label: "Ortalama Tüketim", value: "4.7 L / 100 km" },
      { label: "Bagaj Kapasitesi", value: "580 Litre" },
      { label: "Minimum Yaş", value: "22 Yaş · 2 Yıl Ehliyet" },
      { label: "Kasko Sınıfı", value: "Full Ticari Rent-A-Car" }
    ],
    features: [
      "Şarj kablosu gerektirmeyen kendi kendini şarj eden hibrit sistem",
      "Toyota Safety Sense adaptif hız sabitleyici ve şerit takip",
      "Panoramik geri görüş kamerası ve yüksek zemin açıklığı",
      "Antalya (AYT), Bodrum (BJV) ve İzmir (ADB) hızlı teslim"
    ]
  },
  {
    id: "suzuki-sx4-urban",
    name: "Suzuki SX4 Crossover Otomatik",
    subtitle: "Çevik Şehir & Sahil Kasabası",
    category: "compact",
    categoryLabel: "COMPACT & ŞEHİR",
    featured: false,
    image: "assets/car-creta.webp",
    dailyRate: 1580,
    routeTag: "Şehir İçi & Çeşme/Alaçatı",
    paintPreset: "volt",
    pills: ["Tam Otomatik", "Ekonomik Tüketim", "5 Koltuk", "Kolay Park"],
    summary:
      "Dar sahil sokaklarında, şehir içi toplantı trafiğinde ve günlük pratik ulaşımda zahmetsiz park kabiliyeti ve ekonomik yakıt performansı sunan yüksek oturma pozisyonlu kompakt crossover.",
    metrics: [
      { label: "Motor & Yakıt", value: "1.6 Benzinli · Ekonomik Mod" },
      { label: "Şanzıman", value: "Tam Otomatik" },
      { label: "Kapasite", value: "5 Yetişkin · 2 Orta Valiz" },
      { label: "Ortalama Tüketim", value: "6.1 L / 100 km" },
      { label: "Minimum Yaş", value: "22 Yaş · 2 Yıl Ehliyet" },
      { label: "Günlük KM Limiti", value: "350 km / Gün Dahil" }
    ],
    features: [
      "Kompakt dış boyutlarla yüksek görüş açılı crossover kabin",
      "Düşük yakıt maliyeti ve ücretsiz 24 saat öncesi iptal esnekliği",
      "Bluetooth multimedya bağlantısı ve dijital klima",
      "Tüm havalimanı ve şehir ofislerimizde anında teslim"
    ]
  }
];

export const CURATED_ROUTES = {
  alacati: {
    code: "IST → ALAÇATI",
    distance: "465 km · O-5 & Çeşme Sahil Hattı",
    story:
      "İstanbul Havalimanı VIP peronundan çıkış yapıp Osmangazi geçişiyle Ege kıyılarına uzanan üç günlük akıcı grand tourer rotası.",
    pickup: "İstanbul Havalimanı (IST)",
    dropoff: "İzmir Adnan Menderes (ADB)",
    days: 3,
    vehicleId: "audi-a6-avant",
    vehicleName: "Audi A6 Avant S-Line Quattro",
    paintPreset: "titanium"
  },
  bodrum: {
    code: "ADB → BODRUM YARIMADA",
    distance: "238 km · Söke & Bafa Gölü Kıyı Geçişi",
    story:
      "İzmir Adnan Menderes terminalinden özel karşılama ile başlayıp Yalıkavak ve Türkbükü koylarına uzanan prestij sürüşü.",
    pickup: "İzmir Adnan Menderes (ADB)",
    dropoff: "Milas–Bodrum Havalimanı (BJV)",
    days: 4,
    vehicleId: "jaguar-xkrs-gt",
    vehicleName: "Jaguar XKR-S Coupe Atelier",
    paintPreset: "cobalt"
  },
  kas: {
    code: "AYT → KAŞ D400",
    distance: "188 km · Kemer, Finike & Akdeniz Panoraması",
    story:
      "Türkiye’nin en ikonik sahil karayolu D400 üzerinde turkuaz koy manzaraları eşliğinde sessiz hibrit AWD sürüşü.",
    pickup: "Antalya Havalimanı (AYT)",
    dropoff: "Antalya Havalimanı (AYT)",
    days: 5,
    vehicleId: "toyota-rav4-awd",
    vehicleName: "Toyota RAV4 Hybrid AWD",
    paintPreset: "titanium"
  },
  sapanca: {
    code: "IST → SAPANCA & KIRKPINAR",
    distance: "162 km · Kuzey Marmara Orman Etabı",
    story:
      "Şehirden yalnızca 90 dakika uzaklıkta, tüm ailenin ve hafta sonu ekipmanlarının konforla sığdığı 7 kişilik VIP kaçamak.",
    pickup: "İstanbul Levent Atelier Lounge",
    dropoff: "İstanbul Levent Atelier Lounge",
    days: 2,
    vehicleId: "dodge-durango-gt",
    vehicleName: "Dodge Durango GT AWD",
    paintPreset: "obsidian"
  }
};
