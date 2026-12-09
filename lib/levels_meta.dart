// Bu dosya oyunun levels.js dosyasından otomatik üretildi. Elle düzenleme; oyunla birlikte güncelle.

class LevelMeta {
  final int index;
  final String name;
  final int world;
  final List<double> medals; // altın, gümüş, bronz (saniye)
  final bool brain;
  const LevelMeta(this.index, this.name, this.world, this.medals, this.brain);
}

const List<String> kWorlds = ['Yeşil Vadi', 'Kızıl Kanyon', 'Buz Kalesi', 'Uzun Parkurlar'];

const List<LevelMeta> kLevels = [
  LevelMeta(0, 'İlk Adımlar', 0, [7.0, 10.0, 16.0], false),
  LevelMeta(1, 'Yaylı Zıplama', 0, [9.0, 13.0, 19.0], false),
  LevelMeta(2, 'Kayan Yollar', 0, [24.0, 34.0, 49.0], false),
  LevelMeta(3, 'Çöken Köprü', 0, [14.0, 20.0, 30.0], false),
  LevelMeta(4, 'Dönen Kollar', 0, [17.0, 25.0, 36.0], false),
  LevelMeta(5, 'Düğme ve Anahtar', 0, [19.0, 27.0, 40.0], true),
  LevelMeta(6, 'Ritim', 0, [22.0, 31.0, 46.0], false),
  LevelMeta(7, 'Hafıza Karoları', 0, [18.0, 26.0, 38.0], true),
  LevelMeta(8, 'Buz ve Rüzgâr', 0, [16.0, 22.0, 33.0], false),
  LevelMeta(9, 'Son Sınav', 0, [33.0, 47.0, 68.0], true),
  LevelMeta(10, 'Kanyon Girişi', 1, [8.0, 11.0, 17.0], false),
  LevelMeta(11, 'Sarkaç Köprüsü', 1, [8.0, 11.0, 17.0], false),
  LevelMeta(12, 'Diken Tarlası', 1, [8.0, 11.0, 17.0], false),
  LevelMeta(13, 'Hız Rampası', 1, [9.0, 12.0, 19.0], false),
  LevelMeta(14, 'Dönen Taşlar', 1, [10.0, 15.0, 22.0], false),
  LevelMeta(15, 'Portallar', 1, [6.0, 9.0, 14.0], true),
  LevelMeta(16, 'Sarkaç ve Diken', 1, [10.0, 14.0, 21.0], false),
  LevelMeta(17, 'Lav Kaçışı', 1, [21.0, 30.0, 44.0], false),
  LevelMeta(18, 'Rüzgâr Kanyonu', 1, [11.0, 15.0, 23.0], false),
  LevelMeta(19, 'Kanyon Finali', 1, [15.0, 22.0, 32.0], true),
  LevelMeta(20, 'Kristal Kapı', 2, [14.0, 20.0, 30.0], true),
  LevelMeta(21, 'Lazer Koridoru', 2, [8.0, 12.0, 18.0], false),
  LevelMeta(22, 'Görünmez Yol', 2, [16.0, 23.0, 34.0], true),
  LevelMeta(23, 'Buz Kayağı', 2, [17.0, 25.0, 37.0], true),
  LevelMeta(24, 'Hafıza Kulesi', 2, [15.0, 22.0, 32.0], true),
  LevelMeta(25, 'Portal Labirenti', 2, [5.0, 8.0, 12.0], true),
  LevelMeta(26, 'Donmuş Sarkaçlar', 2, [8.0, 12.0, 18.0], false),
  LevelMeta(27, 'Yükselen Buz Suyu', 2, [22.0, 31.0, 46.0], true),
  LevelMeta(28, 'Kristal Kale', 2, [16.0, 24.0, 35.0], true),
  LevelMeta(29, 'Zirve', 2, [20.0, 29.0, 42.0], true),
  LevelMeta(30, 'Hızlı Tur', 3, [30.0, 43.0, 64.0], false),
  LevelMeta(31, 'Kanyon Maratonu', 3, [47.0, 66.0, 98.0], false),
  LevelMeta(32, 'Buzul Geçidi', 3, [50.0, 70.0, 103.0], false),
  LevelMeta(33, 'Gök Kulesi', 3, [44.0, 62.0, 92.0], false),
  LevelMeta(34, 'Sonsuz Köprü', 3, [55.0, 77.0, 113.0], false),
  LevelMeta(35, 'Ölüm Koşusu', 3, [102.0, 142.0, 207.0], false),
  LevelMeta(36, 'Sarmal Kule', 3, [56.0, 78.0, 115.0], false),
  LevelMeta(37, 'Yılan Yolu', 3, [53.0, 75.0, 110.0], false),
  LevelMeta(38, 'Trambolin Adaları', 3, [46.0, 65.0, 95.0], false),
  LevelMeta(39, 'Dev Çark', 3, [44.0, 62.0, 91.0], false),
  LevelMeta(40, 'Gece Maratonu', 3, [141.0, 197.0, 286.0], false),
];
