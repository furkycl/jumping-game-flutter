import 'dart:io';

import 'package:flutter/foundation.dart';

/// AdMob reklam birimi kimlikleri.
/// Yayın (release) derlemesi gerçek kimlikleri, geliştirme (debug/profile) derlemesi Google'ın test kimliklerini kullanır.
/// Böylece geliştirirken yanlışlıkla gerçek reklama tıklanmaz. İstenirse --dart-define ile değiştirilebilir.
class AdIds {
  // Gerçek kimlikler (AdMob → Kasaba Parkuru)
  static const _realInterstitialAndroid = 'ca-app-pub-4152822010790019/5521868413';
  static const _realRewardedAndroid = 'ca-app-pub-4152822010790019/4340648687';
  static const _realBannerAndroid = 'ca-app-pub-4152822010790019/9700786576';
  static const _realInterstitialIos = 'ca-app-pub-4152822010790019/9534807601';
  static const _realRewardedIos = 'ca-app-pub-4152822010790019/8089863994';
  static const _realBannerIos = 'ca-app-pub-4152822010790019/4342190676';

  // Google'ın resmi test kimlikleri
  static const _testInterstitialAndroid = 'ca-app-pub-3940256099942544/1033173712';
  static const _testRewardedAndroid = 'ca-app-pub-3940256099942544/5224354917';
  static const _testBannerAndroid = 'ca-app-pub-3940256099942544/9214589741';
  static const _testInterstitialIos = 'ca-app-pub-3940256099942544/4411468910';
  static const _testRewardedIos = 'ca-app-pub-3940256099942544/1712485313';
  static const _testBannerIos = 'ca-app-pub-3940256099942544/2435281174';

  static const _forceTest = bool.fromEnvironment('ADMOB_TEST');
  static bool get useTestIds => _forceTest || !kReleaseMode;

  static String _pick(String real, String test) => useTestIds ? test : real;
  static bool get _ios => Platform.isIOS;

  static String get interstitial => _ios
      ? _pick(_realInterstitialIos, _testInterstitialIos)
      : _pick(_realInterstitialAndroid, _testInterstitialAndroid);
  static String get rewarded =>
      _ios ? _pick(_realRewardedIos, _testRewardedIos) : _pick(_realRewardedAndroid, _testRewardedAndroid);
  static String get banner =>
      _ios ? _pick(_realBannerIos, _testBannerIos) : _pick(_realBannerAndroid, _testBannerAndroid);
}
