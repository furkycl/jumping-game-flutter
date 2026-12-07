import 'dart:io';

/// AdMob reklam birimi kimlikleri. Varsayılanlar Google'ın resmi test kimlikleridir.
/// Yayın derlemesinde kendi kimliklerini --dart-define ile ver (bkz. README.md).
class AdIds {
  static const _iInterstitialAndroid = String.fromEnvironment('ADMOB_INTERSTITIAL_ANDROID', defaultValue: 'ca-app-pub-3940256099942544/1033173712');
  static const _iRewardedAndroid = String.fromEnvironment('ADMOB_REWARDED_ANDROID', defaultValue: 'ca-app-pub-3940256099942544/5224354917');
  static const _iBannerAndroid = String.fromEnvironment('ADMOB_BANNER_ANDROID', defaultValue: 'ca-app-pub-3940256099942544/9214589741');
  static const _iInterstitialIos = String.fromEnvironment('ADMOB_INTERSTITIAL_IOS', defaultValue: 'ca-app-pub-3940256099942544/4411468910');
  static const _iRewardedIos = String.fromEnvironment('ADMOB_REWARDED_IOS', defaultValue: 'ca-app-pub-3940256099942544/1712485313');
  static const _iBannerIos = String.fromEnvironment('ADMOB_BANNER_IOS', defaultValue: 'ca-app-pub-3940256099942544/2435281174');

  static bool get _ios => Platform.isIOS;
  static String get interstitial => _ios ? _iInterstitialIos : _iInterstitialAndroid;
  static String get rewarded => _ios ? _iRewardedIos : _iRewardedAndroid;
  static String get banner => _ios ? _iBannerIos : _iBannerAndroid;

  /// Test kimlikleriyle mi çalışıyoruz (yayın öncesi kontrol için).
  static bool get usingTestIds => interstitial.startsWith('ca-app-pub-3940256099942544/');
}
