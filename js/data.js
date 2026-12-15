// Hareket kataloğu ve haftalık program.
export const MUSCLE = {
  gogus: 'Göğüs', omuz: 'Omuz', biceps: 'Biceps', triceps: 'Triceps', onkol: 'Ön kol', karin: 'Karın',
  yan_karin: 'Yan karın', sirt: 'Sırt', trapez: 'Trapez', bel: 'Bel', kalca: 'Kalça',
  on_bacak: 'Ön bacak', arka_bacak: 'Arka bacak', baldir: 'Baldır',
};

const STAND = { target: [0, 0.95, 0], w: 1.5, h: 2.1, az: 32, el: 8 };
const FLOOR = { target: [0, 0.32, 0.05], w: 2.25, h: 1.15, az: 68, el: 14 };
const cam = (base, o = {}) => ({ ...base, ...o });
const UP = [1.2, 0.35, 1.8, 0.3];   // t=1 kasılma tepe noktası
const DOWN = [1.8, 0.3, 1.2, 0.3];  // t=1 inişin dibi

// equip: 'db' çift dambıl, 'db1' tek dambıl iki elle, 'bw' vücut ağırlığı
const list = [
  { id: 'sinav', bottom: true, name: 'Şınav', equip: 'bw', prim: ['gogus'], sec: ['triceps', 'omuz', 'karin'], range: [8, 20], sets: 3, tempo: DOWN, cam: cam(FLOOR, { az: 62 }),
    tips: ['Eller omuz hizasının biraz dışında, parmaklar ileri bakar.', 'Baştan topuğa düz bir çizgi tut; kalça düşmesin, havaya da kalkmasın.', 'Dirsekler gövdeye yaklaşık 45 derece açıyla geriye gider; göğüs yere yaklaşınca it.'] },
  { id: 'floor_press', name: 'Yerde Dambıl Press', equip: 'db', startW: 7, prim: ['gogus'], sec: ['triceps', 'omuz'], range: [10, 15], sets: 3, tempo: UP, cam: cam(FLOOR),
    tips: ['Sırtüstü yat, dizler bükülü, tabanlar yerde.', 'Üst kollar gövdeyle yaklaşık 45 derece açıda yere değer; ön kollar dik durur.', 'Dambılları göğsün üstünde kollar düzleşene kadar it, yavaşça indir.'] },
  { id: 'floor_fly', name: 'Yerde Dambıl Fly', equip: 'db', startW: 5, prim: ['gogus'], sec: ['omuz'], range: [10, 15], sets: 3, tempo: UP, cam: cam(FLOOR, { az: 50, el: 22 }),
    tips: ['Dirsekler hafif bükülü ve hareket boyunca aynı açıda kalır.', 'Kolları geniş bir yay çizerek yanlara aç; dirsekler yere hafifçe dokunsun.', 'Göğsü sıkarak dambılları göğüs üstünde buluştur.'] },
  { id: 'triceps_ext', name: 'Baş Üstü Triceps Açma', equip: 'db', startW: 3, prim: ['triceps'], sec: ['omuz'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { target: [0, 1.1, 0], h: 2.5, az: 55 }),
    tips: ['Üst kollar kulakların yanında dik ve sabit kalır.', 'Yalnız dirsekten bük: dambıllar başın arkasına iner.', 'Kollar tam düzleşene kadar yukarı aç; bel boşluğunu büyütme.'] },

  { id: 'row', name: 'Öne Eğilerek Dambıl Row', equip: 'db', startW: 7, prim: ['sirt'], sec: ['biceps', 'trapez', 'bel'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { az: 62, target: [0, 0.85, 0.05] }),
    tips: ['Kalçadan öne eğil, sırt düz, dizler hafif bükülü.', 'Dambılları dirsekleri geriye sürerek belin yanına çek.', 'Tepe noktada kürek kemiklerini sık, yavaşça indir.'] },
  { id: 'pullover', bottom: true, name: 'Yerde Dambıl Pullover', equip: 'db', startW: 5, prim: ['sirt'], sec: ['gogus', 'triceps'], range: [10, 15], sets: 3, tempo: [1.8, 0.3, 1.4, 0.3], cam: cam(FLOOR, { w: 2.5 }),
    tips: ['Sırtüstü yat, dambılları göğsün üstünde tut.', 'Dirsekler hafif bükülü, kolları başın arkasına doğru indir.', 'Bel yerden kalkmasın; sırt kaslarıyla dambılları geri çek.'] },
  { id: 'curl', name: 'Biceps Curl', equip: 'db', startW: 5, prim: ['biceps'], sec: ['onkol'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { az: 38 }),
    tips: ['Dirsekler gövdenin yanında sabit kalır.', 'Avuçlar yukarı bakar; dambılları omuza doğru kaldır.', 'İnişi yavaş yap, gövdeyle sallanma.'] },
  { id: 'hammer', name: 'Hammer Curl', equip: 'db', startW: 5, prim: ['biceps', 'onkol'], sec: [], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { az: 48 }),
    tips: ['Avuçlar birbirine bakar, başparmak yukarıda.', 'Dirsekler sabit; dambılları omuza doğru kaldır.', 'Tepe noktada bir an sık, yavaş indir.'] },

  { id: 'squat', bottom: true, name: 'Dambıl Squat', equip: 'db', startW: 7, prim: ['on_bacak', 'kalca'], sec: ['arka_bacak', 'bel'], range: [12, 20], sets: 3, tempo: DOWN, cam: cam(STAND, { az: 55, target: [0, 0.8, 0] }),
    tips: ['Ayaklar omuz genişliğinde, parmak uçları hafif dışa bakar.', 'Kalçayı geriye iterek otur; dizler parmak uçlarının yönünde açılır.', 'Uyluklar yere paralel olunca topuklardan iterek kalk; göğüs dik.'] },
  { id: 'reverse_lunge', bottom: true, name: 'Geri Lunge', equip: 'db', startW: 5, alt: true, each: true, prim: ['on_bacak', 'kalca'], sec: ['arka_bacak', 'baldir'], range: [8, 14], sets: 3, tempo: [1.5, 0.25, 1.2, 0.35], cam: cam(STAND, { az: 72, w: 1.9, target: [0, 0.85, -0.3] }),
    tips: ['Bir ayağınla geriye büyük bir adım at.', 'Arka diz yere yaklaşana kadar dikey in; ön diz ayak bileğinin üstünde kalır.', 'Ön topuktan iterek başlangıca dön, bacak değiştir.'] },
  { id: 'sumo_squat', bottom: true, name: 'Sumo Squat', equip: 'db1', startW: 7, prim: ['on_bacak', 'kalca'], sec: ['arka_bacak'], range: [12, 20], sets: 3, tempo: DOWN, cam: cam(STAND, { az: 18, target: [0, 0.8, 0] }),
    tips: ['Ayaklar omuzdan geniş, parmak uçları 45 derece dışa bakar.', 'Dambılı iki elle bacak arasında tut; gövde dik in.', 'Dizler parmak uçlarının yönünde açılır; kalçayı sıkarak kalk.'] },
  { id: 'calf_raise', name: 'Baldır Kaldırma', equip: 'db', startW: 7, prim: ['baldir'], sec: [], range: [15, 25], sets: 3, tempo: [1.0, 0.6, 1.4, 0.2], cam: cam(STAND, { az: 78 }),
    tips: ['Ayak parmaklarının üzerinde olabildiğince yüksel.', 'Tepe noktada bir saniye bekle.', 'Topukları yavaşça indir; dizler düz kalır.'] },

  { id: 'shoulder_press', name: 'Omuz Press', equip: 'db', startW: 5, prim: ['omuz'], sec: ['triceps', 'trapez'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { target: [0, 1.1, 0], h: 2.5, w: 1.6, az: 25 }),
    tips: ['Dambıllar kulak hizasında, dirsekler bileklerin altında.', 'Dambılları baş üstünde kollar düzleşene kadar it.', 'Bel boşluğunu büyütme; karnı sıkı tut.'] },
  { id: 'lateral_raise', name: 'Yana Açış', equip: 'db', startW: 3, prim: ['omuz'], sec: ['trapez'], range: [12, 18], sets: 3, tempo: UP, cam: cam(STAND, { az: 18, w: 2.0 }),
    tips: ['Dirsekler hafif bükülü; kolları yanlara omuz hizasına kadar kaldır.', 'Omuzları kulaklara çekme.', 'İnişi kontrollü yap, sallanma.'] },
  { id: 'front_raise', name: 'Öne Kaldırış', equip: 'db', startW: 3, prim: ['omuz'], sec: ['gogus'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { az: 60 }),
    tips: ['Avuçlar aşağı bakar; kolları öne omuz hizasına kadar kaldır.', 'Gövde sabit kalır, geriye yaslanma.', 'Yavaşça indir.'] },
  { id: 'reverse_fly', name: 'Ters Fly', equip: 'db', startW: 3, prim: ['omuz', 'sirt'], sec: ['trapez'], range: [12, 18], sets: 3, tempo: UP, cam: cam(STAND, { az: 40, w: 2.0, target: [0, 0.85, 0.1] }),
    tips: ['Kalçadan öne eğil, sırt düz.', 'Dirsekler hafif bükülü; kolları yanlara kanat gibi aç.', 'Kürek kemiklerini birbirine yaklaştır, yavaş indir.'] },

  { id: 'rdl', bottom: true, name: 'Romanian Deadlift', equip: 'db', startW: 7, prim: ['arka_bacak', 'kalca'], sec: ['bel', 'sirt'], range: [12, 18], sets: 4, tempo: DOWN, cam: cam(STAND, { az: 68, target: [0, 0.85, 0.05] }),
    tips: ['Dizler hafif bükülü ve sabit; kalçayı geriye it.', 'Dambıllar bacaklara yakın, kaval kemiği ortasına kadar iner; sırt düz.', 'Arka bacakta gerginlik hissedince kalçayı öne sürerek doğrul.'] },
  { id: 'glute_bridge', name: 'Dambıllı Kalça Köprüsü', equip: 'db1', startW: 7, prim: ['kalca'], sec: ['arka_bacak', 'bel'], range: [12, 20], sets: 4, tempo: [1.1, 0.8, 1.5, 0.3], cam: cam(FLOOR),
    tips: ['Sırtüstü yat, dizler bükülü; dambılı kasığın üstünde tut.', 'Topuklardan iterek kalçayı kaldır; omuz-kalça-diz düz çizgi olsun.', 'Tepe noktada kalçayı sık ve bir saniye bekle.'] },
  { id: 'superman', name: 'Superman', equip: 'bw', prim: ['bel'], sec: ['kalca', 'sirt'], range: [10, 15], sets: 3, tempo: [1.2, 0.8, 1.4, 0.4], cam: cam(FLOOR, { w: 2.5 }),
    tips: ['Yüzüstü yat, kollar ileri uzanır.', 'Göğsü, kolları ve bacakları aynı anda yerden kaldır.', 'Boynu geriye kırma; bakış yere doğru kalır.'] },

  { id: 'crunch', name: 'Mekik (Crunch)', equip: 'bw', prim: ['karin'], sec: ['yan_karin'], range: [12, 25], sets: 3, tempo: [1.1, 0.5, 1.4, 0.3], cam: cam(FLOOR),
    tips: ['Eller kulakların yanında; boynu çekme.', 'Kürek kemikleri yerden kalkana kadar karnı sıkarak yüksel.', 'Bel yerde kalır; yavaşça in.'] },
  { id: 'leg_raise', name: 'Bacak Kaldırma', equip: 'bw', prim: ['karin'], sec: ['on_bacak'], range: [8, 15], sets: 3, tempo: [1.5, 0.3, 1.9, 0.3], cam: cam(FLOOR, { h: 1.5, target: [0, 0.45, 0.2] }),
    tips: ['Sırtüstü yat, eller kalçanın yanında yerde.', 'Bacaklar düz, dik olana kadar kaldır.', 'Bel yerden ayrılmadan yavaşça indir; topuklar yere değmez.'] },
  { id: 'russian_twist', noTempo: true, name: 'Russian Twist', equip: 'db1', startW: 5, alt: true, prim: ['yan_karin'], sec: ['karin'], range: [16, 30], sets: 3, tempo: [0.7, 0.2, 0.7, 0.05], cam: cam(FLOOR, { az: 35, el: 18, w: 1.9, h: 1.4, target: [0, 0.45, 0.05] }),
    tips: ['Otur, gövdeyi hafif geriye yasla, sırt düz.', 'Dambılı iki elle tut; omuzlardan dönerek bir sağa bir sola götür.', 'Her dokunuş bir tekrar sayılır.'] },
  { id: 'plank', name: 'Plank', equip: 'bw', timed: true, prim: ['karin'], sec: ['yan_karin', 'omuz', 'bel'], range: [30, 90], sets: 3, tempo: [2, 0, 2, 0], cam: cam(FLOOR, { az: 62 }),
    tips: ['Dirsekler omuzların tam altında.', 'Baştan topuğa düz çizgi; kalça düşmesin.', 'Karnı ve kalçayı sık, nefesini tutma.'] },

  { id: 'thruster', name: 'Squat + Press', equip: 'db', startW: 5, prim: ['on_bacak', 'omuz', 'kalca'], sec: ['triceps', 'karin'], range: [10, 15], sets: 3, tempo: [2.0, 0.3, 2.0, 0.2], cam: cam(STAND, { target: [0, 1.05, 0], h: 2.5, az: 45 }),
    tips: ['Dambıllar omuzlarda; squat yap.', 'Kalkarken bacak gücünü kullanıp dambılları baş üstüne it.', 'Dambılları omuza indirirken tekrar squata in.'] },

  // ---- Ek hareketler ----
  { id: 'wide_pushup', name: 'Geniş Şınav', bottom: true, equip: 'bw', prim: ['gogus'], sec: ['omuz', 'triceps'], range: [8, 20], sets: 3, tempo: DOWN, cam: cam(FLOOR, { az: 40, el: 20 }),
    tips: ['Eller omuz genişliğinin bir buçuk katı kadar açık.', 'Gövde düz; göğüs iki elin arasına iner.', 'Dirsekler yana açılır; göğsü sıkarak it.'] },
  { id: 'diamond_pushup', name: 'Elmas Şınav', bottom: true, equip: 'bw', prim: ['triceps'], sec: ['gogus', 'omuz'], range: [6, 15], sets: 3, tempo: DOWN, cam: cam(FLOOR, { az: 62 }),
    tips: ['Eller göğsün altında yan yana; işaret ve başparmaklar birbirine değer.', 'Dirsekler gövdeye yakın geriye gider.', 'Göğüs ellere yaklaşınca triceps ile it.'] },
  { id: 'pike_pushup', name: 'Pike Şınav', bottom: true, equip: 'bw', prim: ['omuz'], sec: ['triceps', 'trapez'], range: [6, 15], sets: 3, tempo: DOWN, cam: cam(STAND, { az: 75, target: [0, 0.5, 0], h: 1.4, w: 1.6 }),
    tips: ['Kalçayı yukarı kaldırıp ters V oluştur; bacaklar düz.', 'Dirsekleri bükerek başın tepesini ellerin biraz önüne indir.', 'Omuzlarla iterek başlangıca dön.'] },
  { id: 'squeeze_press', name: 'Sıkıştırmalı Press', equip: 'db', startW: 5, prim: ['gogus'], sec: ['triceps'], range: [10, 15], sets: 3, tempo: UP, cam: cam(FLOOR, { az: 50, el: 22 }),
    tips: ['Sırtüstü yat; dambılları göğsün üstünde birbirine bastır.', 'Baskıyı bırakmadan yukarı it.', 'Aynı baskıyla göğse indir.'] },
  { id: 'one_arm_floor_press', side: 'L', name: 'Tek Kol Yerde Press', alt: true, each: true, equip: 'db', startW: 7, prim: ['gogus'], sec: ['triceps', 'yan_karin'], range: [8, 14], sets: 3, tempo: UP, cam: cam(FLOOR, { az: 45, el: 22 }),
    tips: ['Tek dambılla çalış; diğer kol yerde gövdenin yanında.', 'Gövde dönmesin; karnı sıkı tut.', 'Bir kolun tekrarlarını bitirip öbür kola geç.'] },
  { id: 'one_arm_row', side: 'L', name: 'Tek Kol Row', alt: true, each: true, equip: 'db', startW: 7, prim: ['sirt'], sec: ['biceps', 'trapez'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { az: 62, target: [0, 0.85, 0.05] }),
    tips: ['Öne eğil, boştaki elinle dizinden destek al.', 'Dambılı dirseği geriye sürerek belin yanına çek.', 'Gövde dönmesin; yavaş indir, sonra kol değiştir.'] },
  { id: 'renegade_row', name: 'Plank Row', alt: true, each: true, noTempo: true, equip: 'db', startW: 5, prim: ['sirt', 'karin'], sec: ['biceps', 'omuz'], range: [6, 12], sets: 3, tempo: [1.0, 0.3, 1.0, 0.3], cam: cam(FLOOR, { az: 50, el: 20 }),
    tips: ['Dambılların üstünde şınav pozisyonu; ayaklar geniş.', 'Bir dambılı belin yanına çek, kalça dönmesin.', 'İndir, öbür kolla tekrarla.'] },
  { id: 'good_morning', bottom: true, name: 'Good Morning', equip: 'db1', startW: 5, prim: ['bel', 'arka_bacak'], sec: ['kalca'], range: [10, 15], sets: 3, tempo: [1.6, 0.3, 1.3, 0.3], cam: cam(STAND, { az: 68, target: [0, 0.9, 0.05] }),
    tips: ['Tek dambılı iki elle göğsüne bastır, ayaklar kalça genişliğinde, dizler hafif bükük.', 'Kalçayı geriye iterek gövdeyi öne yatır; sırt ve bel dümdüz kalır.', 'Arka bacak gerildiğinde dur, kalçayı öne iterek doğrul.'] },
  { id: 'swimmer', name: 'Yüzücü', alt: true, noTempo: true, equip: 'bw', prim: ['bel'], sec: ['kalca', 'sirt', 'omuz'], range: [16, 30], sets: 3, tempo: [0.9, 0.5, 0.9, 0.1], cam: cam(FLOOR, { w: 2.5 }),
    tips: ['Yüzüstü uzan, kollar ileride, bakış yerde.', 'Bir kolu ve karşı bacağı aynı anda yerden kaldır, yarım saniye tut.', 'İndirip öbür çapraza geç; her kaldırış bir tekrar. Beli savurma, yavaş çalış.'] },
  { id: 'prone_leg_raise', name: 'Yüzüstü Bacak Kaldırma', equip: 'bw', prim: ['bel', 'kalca'], sec: ['arka_bacak'], range: [10, 16], sets: 3, tempo: [1.2, 0.8, 1.4, 0.3], cam: cam(FLOOR, { w: 2.5 }),
    tips: ['Yüzüstü uzan, alnını üst üste koyduğun ellerine yasla.', 'Kalçayı sıkarak iki bacağı düz biçimde yerden kaldır; leğen kemiği yerde kalır.', 'Tepede kısa tut, yavaşça indir. Belde sıkışma olursa daha az kaldır.'] },
  { id: 'prone_y', name: 'Yüzüstü Y Kaldırış', equip: 'bw', prim: ['trapez', 'sirt'], sec: ['omuz', 'bel'], range: [10, 15], sets: 3, tempo: [1.2, 0.8, 1.4, 0.4], cam: cam(FLOOR, { az: 40, el: 24, w: 2.5 }),
    tips: ['Yüzüstü yat; kollar başın üstünde Y şeklinde.', 'Başparmaklar yukarı, kolları ve göğsü yerden kaldır.', 'Kürek kemiklerini sık, yavaş indir.'] },
  { id: 'arnold_press', name: 'Arnold Press', equip: 'db', startW: 5, prim: ['omuz'], sec: ['triceps'], range: [10, 15], sets: 3, tempo: UP, cam: cam(STAND, { target: [0, 1.1, 0], h: 2.5, w: 1.6, az: 30 }),
    tips: ['Dambıllar göğsün önünde, avuçlar sana bakar.', 'Yukarı iterken bilekleri çevir; tepede avuçlar ileri bakar.', 'Aynı yoldan geri dönerek indir.'] },
  { id: 'one_arm_press', side: 'L', name: 'Tek Kol Omuz Press', alt: true, each: true, equip: 'db', startW: 5, prim: ['omuz'], sec: ['triceps', 'yan_karin'], range: [8, 14], sets: 3, tempo: UP, cam: cam(STAND, { target: [0, 1.1, 0], h: 2.5, az: 25 }),
    tips: ['Tek dambıl; boştaki el kalçada.', 'Gövde yana yatmadan dambılı baş üstüne it.', 'Bir kolu bitirip öbür kola geç.'] },
  { id: 'alt_curl', name: 'Dönüşümlü Curl', alt: true, each: true, equip: 'db', startW: 5, prim: ['biceps'], sec: ['onkol'], range: [8, 14], sets: 3, tempo: [1.1, 0.3, 1.4, 0.1], cam: cam(STAND, { az: 38 }),
    tips: ['Bir kol kaldırırken öbürü aşağıda bekler.', 'Dirsekler gövdenin yanında sabit.', 'Her kol kendi tekrarını tam yapar.'] },
  { id: 'kickback', name: 'Triceps Kickback', equip: 'db', startW: 3, prim: ['triceps'], sec: [], range: [12, 18], sets: 3, tempo: UP, cam: cam(STAND, { az: 75, target: [0, 0.85, 0.05] }),
    tips: ['Öne eğil; üst kollar gövdeye yapışık ve yere paralel.', 'Yalnız dirsekten açarak kolları geriye düzleştir.', 'Tepe noktada bir an sık, yavaşça bük.'] },
  { id: 'skullcrusher', name: 'Yerde Triceps Açma', equip: 'db', startW: 3, prim: ['triceps'], sec: [], range: [10, 15], sets: 3, tempo: UP, cam: cam(FLOOR),
    tips: ['Sırtüstü yat; kollar göğsün üstünde dik.', 'Üst kollar sabit; dambılları başın iki yanına indir.', 'Kolları yeniden düzleştir.'] },
  { id: 'front_squat', name: 'Önde Dambıl Squat', bottom: true, equip: 'db', startW: 5, prim: ['on_bacak'], sec: ['kalca', 'karin'], range: [12, 20], sets: 3, tempo: DOWN, cam: cam(STAND, { az: 55, target: [0, 0.8, 0] }),
    tips: ['Dambıllar omuzlarda, dirsekler önde.', 'Gövdeyi dik tutarak otur.', 'Topuklardan iterek kalk.'] },
  { id: 'split_squat', side: 'R', name: 'Split Squat', alt: true, each: true, bottom: true, equip: 'db', startW: 5, prim: ['on_bacak', 'kalca'], sec: ['arka_bacak'], range: [8, 14], sets: 3, tempo: [1.5, 0.25, 1.2, 0.3], cam: cam(STAND, { az: 72, w: 1.9, target: [0, 0.8, -0.35] }),
    tips: ['Bir ayak önde, bir ayak arkada; ayaklar yerinden oynamaz.', 'Arka diz yere yaklaşana kadar dikey in.', 'Ön topuktan iterek kalk; bir bacağı bitirip değiştir.'] },
  { id: 'single_leg_rdl', side: 'R', name: 'Tek Bacak Deadlift', alt: true, each: true, bottom: true, equip: 'db', startW: 5, prim: ['arka_bacak', 'kalca'], sec: ['bel'], range: [8, 14], sets: 3, tempo: [1.8, 0.3, 1.4, 0.4], cam: cam(STAND, { az: 72, w: 2.2, target: [0, 0.85, -0.2] }),
    tips: ['Tek bacak üzerinde dur, diz hafif bükülü.', 'Kalçadan öne eğilirken boştaki bacak geriye uzanır; sırt düz.', 'Dambıllar kaval kemiğine inince kalçayı sıkarak doğrul.'] },
  { id: 'single_leg_bridge', side: 'R', name: 'Tek Bacak Köprü', alt: true, each: true, equip: 'bw', prim: ['kalca'], sec: ['arka_bacak', 'bel'], range: [8, 15], sets: 3, tempo: [1.1, 0.8, 1.5, 0.3], cam: cam(FLOOR),
    tips: ['Sırtüstü yat; bir ayak yerde, öbür bacak havada.', 'Yerdeki topuktan iterek kalçayı kaldır.', 'Kalça yana düşmesin; tepede bir saniye sık.'] },
  { id: 'side_lunge', side: 'L', name: 'Yana Lunge', alt: true, each: true, bottom: true, equip: 'db', startW: 5, prim: ['on_bacak', 'kalca'], sec: ['arka_bacak'], range: [8, 14], sets: 3, tempo: [1.4, 0.25, 1.2, 0.3], cam: cam(STAND, { az: 12, w: 2.4, target: [0, 0.8, 0] }),
    tips: ['Yana geniş bir adım at.', 'Adım attığın bacağın kalçasını geriye iterek otur; öbür bacak düz kalır.', 'Topuktan iterek başlangıca dön.'] },
  { id: 'single_leg_calf', side: 'R', name: 'Tek Bacak Baldır', alt: true, each: true, equip: 'db', startW: 5, prim: ['baldir'], sec: [], range: [10, 20], sets: 3, tempo: [1.0, 0.6, 1.4, 0.2], cam: cam(STAND, { az: 78 }),
    tips: ['Tek ayak üzerinde dur; gerekirse duvardan denge al.', 'Parmak ucunda olabildiğince yüksel.', 'Topuğu yavaşça indir.'] },
  { id: 'bicycle_crunch', name: 'Bisiklet Mekik', alt: true, noTempo: true, equip: 'bw', prim: ['yan_karin', 'karin'], sec: [], range: [16, 30], sets: 3, tempo: [0.8, 0.2, 0.8, 0.05], cam: cam(FLOOR, { az: 50, el: 22 }),
    tips: ['Eller kulakların yanında, omuzlar yerden kalkık.', 'Bir dizi çekerken karşı omzu o dize döndür.', 'Öbür bacak yere değmeden uzanır; her dönüş bir tekrar.'] },
  { id: 'side_plank', side: 'L', name: 'Yan Plank', equip: 'bw', timed: true, prim: ['yan_karin'], sec: ['karin', 'omuz'], range: [20, 60], sets: 2, tempo: [2, 0, 2, 0], cam: cam(FLOOR, { az: 250, el: 12 }),
    tips: ['Dirsek omzun tam altında, ayaklar üst üste.', 'Baştan topuğa düz çizgi; kalça düşmesin.', 'Her sette yan değiştir.'] },
  { id: 'mountain_climber', name: 'Dağ Tırmanışı', alt: true, noTempo: true, equip: 'bw', prim: ['karin'], sec: ['omuz', 'on_bacak'], range: [20, 40], sets: 3, tempo: [0.35, 0.05, 0.35, 0.05], cam: cam(FLOOR, { az: 62 }),
    tips: ['Şınav pozisyonunda başla.', 'Dizleri sırayla göğse çek; kalça yükselmesin.', 'Her diz çekişi bir tekrar.'] },
  { id: 'dead_bug', name: 'Dead Bug', alt: true, noTempo: true, equip: 'bw', prim: ['karin'], sec: ['yan_karin'], range: [10, 20], sets: 3, tempo: [1.4, 0.4, 1.4, 0.2], cam: cam(FLOOR, { h: 1.3, target: [0, 0.4, 0.05] }),
    tips: ['Sırtüstü yat; kollar yukarı, dizler 90 derece.', 'Karşı kol ve bacağı yere doğru uzat; bel yerden kalkmasın.', 'Geri dön, öbür tarafı uzat.'] },
  { id: 'reverse_crunch', name: 'Ters Mekik', equip: 'bw', prim: ['karin'], sec: [], range: [10, 20], sets: 3, tempo: [1.1, 0.4, 1.5, 0.3], cam: cam(FLOOR),
    tips: ['Sırtüstü yat, dizler bükülü havada.', 'Karnı sıkarak kalçayı yerden kaldır, dizleri göğse yaklaştır.', 'Sallanmadan yavaşça indir.'] },
  { id: 'bird_dog', name: 'Bird Dog', alt: true, noTempo: true, equip: 'bw', prim: ['bel'], sec: ['kalca', 'karin', 'omuz'], range: [10, 20], sets: 3, tempo: [1.3, 0.8, 1.3, 0.3], cam: cam(FLOOR, { w: 2.6, h: 1.4, target: [0, 0.4, -0.15] }),
    tips: ['Eller omuzların, dizler kalçaların altında.', 'Karşı kol ve bacağı yere paralel uzat.', 'Kalça dönmesin; bir saniye bekle, taraf değiştir.'] },
  { id: 'donkey_kick', side: 'L', name: 'Geri Tekme', alt: true, each: true, equip: 'bw', prim: ['kalca'], sec: ['arka_bacak'], range: [12, 20], sets: 3, tempo: [1.0, 0.6, 1.2, 0.2], cam: cam(FLOOR, { w: 2.2, h: 1.5, target: [0, 0.45, -0.2] }),
    tips: ['Eller ve dizler yerde.', 'Diz bükülü, topuğu tavana doğru it.', 'Bel çukurlaşmasın; kalçayı sıkarak kaldır.'] },

  // ---- Yan karın ve bel ----
  { id: 'side_bend', side: 'L', name: 'Dambıllı Yana Eğilme', alt: true, each: true, bottom: true, equip: 'db1', startW: 7, prim: ['yan_karin'], sec: ['bel'], range: [12, 20], sets: 3, tempo: [1.5, 0.3, 1.3, 0.2], cam: cam(STAND, { az: 10 }),
    tips: ['Tek elde dambıl, öbür el başın arkasında.', 'Dambılı bacağın yanından dizine doğru indirerek yana eğil; öne ya da arkaya yatma.', 'Karşı taraftaki yan karnı sıkarak doğrul; bir tarafı bitirip el değiştir.'] },
  { id: 'woodchop', side: 'L', name: 'Odun Kesme', alt: true, each: true, bottom: true, equip: 'db1', startW: 5, prim: ['yan_karin'], sec: ['karin', 'omuz', 'on_bacak'], range: [10, 16], sets: 3, tempo: [1.2, 0.2, 1.5, 0.2], cam: cam(STAND, { az: 20, h: 2.3, target: [0, 1.0, 0] }),
    tips: ['Dambılı iki elle bir omzunun üstünde tut.', 'Gövdeyi döndürüp hafif çömelerek dambılı çaprazdaki kalçanın dışına indir.', 'Aynı yoldan kontrollü kaldır; bir tarafı bitirip yön değiştir.'] },
  { id: 'heel_touch', name: 'Topuğa Dokunma', alt: true, noTempo: true, equip: 'bw', prim: ['yan_karin'], sec: ['karin'], range: [20, 40], sets: 3, tempo: [0.7, 0.2, 0.7, 0.05], cam: cam(FLOOR, { az: 20, el: 35, w: 1.9 }),
    tips: ['Sırtüstü yat, dizler bükülü, omuzlar yerden hafif kalkık.', 'Yana eğilerek bir elinle aynı taraftaki topuğa uzan.', 'Ortaya dönmeden öbür tarafa geç; her dokunuş bir tekrar.'] },
  { id: 'side_plank_dip', side: 'L', name: 'Yan Plank Kalça İndirme', each: true, bottom: true, equip: 'bw', prim: ['yan_karin'], sec: ['omuz', 'kalca'], range: [8, 16], sets: 2, tempo: [1.3, 0.2, 1.1, 0.5], cam: cam(FLOOR, { az: 250, el: 12 }),
    tips: ['Yan plank pozisyonu: dirsek omzun altında.', 'Kalçayı yere doğru indir, yere değdirmeden geri kaldır.', 'Bir tarafın tekrarlarını bitirip öbür yana dön.'] },
  { id: 'side_leg_raise', side: 'R', name: 'Yan Yatarak Bacak Kaldırma', each: true, equip: 'bw', prim: ['kalca'], sec: ['yan_karin'], range: [12, 20], sets: 3, tempo: [1.1, 0.5, 1.4, 0.2], cam: cam(FLOOR, { az: 250, el: 14, w: 2.4 }),
    tips: ['Yan yat, alttaki kol başın altında, vücut düz.', 'Üstteki bacağı düz tutarak yukarı kaldır; parmak ucu ileri bakar.', 'Yavaşça indir; bir tarafı bitirip öbür yana dön.'] },

  // Isınma ve esneme (kayıt tutulmaz)
  { id: 'arm_circles', name: 'Kol Çevirme', equip: 'bw', aux: true, prim: ['omuz'], sec: [], tempo: [1.2, 0, 1.2, 0], cam: cam(STAND, { az: 28, w: 2.0 }),
    tips: ['Kollar yanlara açık; küçükten büyüğe daireler çiz.'] },
  { id: 'torso_twist', name: 'Gövde Dönüşü', equip: 'bw', aux: true, prim: ['yan_karin'], sec: ['bel'], tempo: [1.1, 0, 1.1, 0], cam: cam(STAND, { az: 25 }),
    tips: ['Ayaklar sabit; gövdeyi sağa ve sola rahatça döndür.'] },
  { id: 'bw_squat', name: 'Serbest Squat', equip: 'bw', aux: true, prim: ['on_bacak', 'kalca'], sec: [], tempo: [1.3, 0.2, 1.1, 0.2], cam: cam(STAND, { az: 55, target: [0, 0.8, 0] }),
    tips: ['Ağırlıksız, rahat tempoda squat; kollar öne uzanır.'] },
  { id: 'high_knees', name: 'Yerinde Diz Çekme', equip: 'bw', aux: true, alt: true, prim: ['on_bacak'], sec: ['karin', 'baldir'], tempo: [0.28, 0.04, 0.28, 0.04], cam: cam(STAND, { az: 50 }),
    tips: ['Yerinde hızlı tempoda dizleri sırayla bel hizasına çek; kollar koşar gibi çalışır.'] },
  { id: 'forward_fold', name: 'Öne Eğilme', equip: 'bw', aux: true, prim: ['arka_bacak'], sec: ['bel'], tempo: [2.5, 0, 2.5, 0], cam: cam(STAND, { az: 70, target: [0, 0.75, 0] }),
    tips: ['Kalçadan öne katlan, kolları serbest bırak; arka bacağı esnet.'] },
  { id: 'child_pose', name: 'Çocuk Pozu', equip: 'bw', aux: true, prim: ['bel', 'sirt'], sec: ['omuz'], tempo: [2.5, 0, 2.5, 0], cam: cam(FLOOR, { w: 1.9 }),
    tips: ['Topukların üstüne otur, kolları ileri uzat, alnı yere yaklaştır.'] },
  { id: 'cobra', name: 'Kobra', equip: 'bw', aux: true, prim: ['karin'], sec: ['bel'], tempo: [2.5, 1.5, 2.5, 0.5], cam: cam(FLOOR, { w: 2.4 }),
    tips: ['Yüzüstü yat, ellerle göğsü yukarı it; kalça yerde kalır.'] },
];

export const EX = Object.fromEntries(list.map((e) => [e.id, e]));
export const MAIN = list.filter((e) => !e.aux);
export const WARMUP = ['arm_circles', 'torso_twist', 'bw_squat'];
export const STRETCH = ['forward_fold', 'child_pose', 'cobra'];
export const AUX_SEC = 30;
// Yağ yakım bitirişi: 8 × 30 sn, aralıksız.
export const FINISHER = ['high_knees', 'mountain_climber', 'bw_squat', 'bicycle_crunch', 'high_knees', 'mountain_climber', 'bw_squat', 'bicycle_crunch'];

export const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
// Antrenman döngüsü: sırayla yapılır, kaçırılan gün sırayı bozmaz.
export const DAYS = [
  { short: 'Pzt', title: 'Göğüs ve Triceps', items: ['sinav', 'floor_press', 'floor_fly', 'triceps_ext'] },
  { short: 'Sal', title: 'Sırt ve Biceps', items: ['row', 'pullover', 'curl', 'hammer'] },
  { short: 'Çar', title: 'Bacak', items: ['squat', 'reverse_lunge', 'sumo_squat', 'calf_raise'] },
  { short: 'Per', title: 'Omuz', items: ['shoulder_press', 'lateral_raise', 'front_raise', 'reverse_fly'] },
  { short: 'Cum', title: 'Kalça ve Arka Bacak', items: ['rdl', 'glute_bridge', 'superman'] },
  { short: 'Cmt', title: 'Karın', items: ['crunch', 'leg_raise', 'russian_twist', 'plank'] },
  { short: 'Paz', title: 'Tüm Vücut', items: ['thruster', 'sinav', 'row', 'plank'] },
];

// Geliştirme bölgeleri ve hareket havuzları (her hareket tek bölgede).
export const REGIONS = [
  { id: 'gogus', name: 'Göğüs', pool: ['floor_press', 'sinav', 'floor_fly', 'squeeze_press', 'wide_pushup', 'one_arm_floor_press'] },
  { id: 'sirt', name: 'Sırt', pool: ['row', 'pullover', 'one_arm_row', 'renegade_row', 'prone_y'] },
  { id: 'omuz', name: 'Omuz', pool: ['shoulder_press', 'lateral_raise', 'reverse_fly', 'arnold_press', 'front_raise', 'one_arm_press', 'pike_pushup'] },
  { id: 'kol', name: 'Kol', pool: ['curl', 'triceps_ext', 'hammer', 'kickback', 'alt_curl', 'skullcrusher', 'diamond_pushup'] },
  { id: 'karin', name: 'Karın (ön)', short: 'Karın', pool: ['crunch', 'plank', 'leg_raise', 'reverse_crunch', 'dead_bug', 'mountain_climber'] },
  { id: 'yan', name: 'Yan karın', pool: ['russian_twist', 'side_bend', 'bicycle_crunch', 'woodchop', 'side_plank', 'heel_touch', 'side_plank_dip', 'side_leg_raise'] },
  { id: 'bel', name: 'Bel arkası', short: 'Bel', pool: ['superman', 'good_morning', 'swimmer', 'bird_dog', 'prone_leg_raise'] },
  { id: 'kalca', name: 'Kalça', pool: ['glute_bridge', 'rdl', 'single_leg_bridge', 'sumo_squat', 'donkey_kick', 'single_leg_rdl'] },
  { id: 'bacak', name: 'Bacak', pool: ['squat', 'reverse_lunge', 'split_squat', 'front_squat', 'side_lunge', 'thruster'] },
  { id: 'baldir', name: 'Baldır', pool: ['calf_raise', 'single_leg_calf'] },
];
for (const r of REGIONS) for (const id of r.pool) EX[id].region = r.id;
