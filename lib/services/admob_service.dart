import 'dart:async';
import 'dart:io';

import 'package:app_tracking_transparency/app_tracking_transparency.dart';
import 'package:flutter/foundation.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

import 'ad_ids.dart';
import 'ads_service.dart';

/// Google AdMob: UMP izin formu, iOS izleme izni (ATT), geçiş, ödüllü ve banner reklamları.
class AdMobService implements AdsService {
  bool _ready = false;
  bool _disabled = false;
  InterstitialAd? _interstitial;
  RewardedAd? _rewarded;

  /// Ana menü banner'ı; kabuk bunu dinleyip ekranın altında gösterir.
  final ValueNotifier<BannerAd?> banner = ValueNotifier(null);
  bool _bannerWanted = false;

  @override
  bool get ready => _ready && !_disabled && _rewarded != null;

  @override
  set disabled(bool value) {
    _disabled = value;
    if (value) setBanner(false);
  }

  @override
  Future<void> init() async {
    await _gatherConsent();
    if (Platform.isIOS) {
      try {
        if (await AppTrackingTransparency.trackingAuthorizationStatus == TrackingStatus.notDetermined) {
          await Future<void>.delayed(const Duration(milliseconds: 400));
          await AppTrackingTransparency.requestTrackingAuthorization();
        }
      } catch (_) {}
    }
    if (!await ConsentInformation.instance.canRequestAds()) return;
    await MobileAds.instance.initialize();
    _ready = true;
    _loadInterstitial();
    _loadRewarded();
  }

  Future<void> _gatherConsent() {
    final done = Completer<void>();
    ConsentInformation.instance.requestConsentInfoUpdate(
      ConsentRequestParameters(),
      () async {
        await ConsentForm.loadAndShowConsentFormIfRequired((_) {
          if (!done.isCompleted) done.complete();
        });
      },
      (_) {
        if (!done.isCompleted) done.complete();
      },
    );
    return done.future.timeout(const Duration(seconds: 20), onTimeout: () {});
  }

  void _loadInterstitial() {
    if (!_ready || _disabled) return;
    InterstitialAd.load(
      adUnitId: AdIds.interstitial,
      request: const AdRequest(),
      adLoadCallback: InterstitialAdLoadCallback(
        onAdLoaded: (ad) => _interstitial = ad,
        onAdFailedToLoad: (_) => Future<void>.delayed(const Duration(seconds: 60), _loadInterstitial),
      ),
    );
  }

  void _loadRewarded() {
    if (!_ready || _disabled) return;
    RewardedAd.load(
      adUnitId: AdIds.rewarded,
      request: const AdRequest(),
      rewardedAdLoadCallback: RewardedAdLoadCallback(
        onAdLoaded: (ad) => _rewarded = ad,
        onAdFailedToLoad: (_) => Future<void>.delayed(const Duration(seconds: 60), _loadRewarded),
      ),
    );
  }

  @override
  Future<void> showInterstitial() async {
    final ad = _interstitial;
    if (ad == null || _disabled) return;
    _interstitial = null;
    final done = Completer<void>();
    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdDismissedFullScreenContent: (a) {
        a.dispose();
        if (!done.isCompleted) done.complete();
      },
      onAdFailedToShowFullScreenContent: (a, _) {
        a.dispose();
        if (!done.isCompleted) done.complete();
      },
    );
    await ad.show();
    await done.future.timeout(const Duration(minutes: 2), onTimeout: () {});
    _loadInterstitial();
  }

  @override
  Future<bool> showRewarded() async {
    final ad = _rewarded;
    if (ad == null) return false;
    _rewarded = null;
    var earned = false;
    final done = Completer<void>();
    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdDismissedFullScreenContent: (a) {
        a.dispose();
        if (!done.isCompleted) done.complete();
      },
      onAdFailedToShowFullScreenContent: (a, _) {
        a.dispose();
        if (!done.isCompleted) done.complete();
      },
    );
    await ad.show(onUserEarnedReward: (ad, reward) => earned = true);
    await done.future.timeout(const Duration(minutes: 2), onTimeout: () {});
    _loadRewarded();
    return earned;
  }

  @override
  void setBanner(bool visible) {
    _bannerWanted = visible && _ready && !_disabled;
    if (!_bannerWanted) {
      banner.value?.dispose();
      banner.value = null;
      return;
    }
    if (banner.value != null) return;
    BannerAd(
      adUnitId: AdIds.banner,
      size: AdSize.banner,
      request: const AdRequest(),
      listener: BannerAdListener(
        onAdLoaded: (ad) {
          if (_bannerWanted) {
            banner.value = ad as BannerAd;
          } else {
            ad.dispose();
          }
        },
        onAdFailedToLoad: (ad, _) => ad.dispose(),
      ),
    ).load();
  }

  @override
  Future<void> showPrivacyOptions() async {
    final done = Completer<void>();
    await ConsentForm.showPrivacyOptionsForm((_) {
      if (!done.isCompleted) done.complete();
    });
    await done.future.timeout(const Duration(minutes: 5), onTimeout: () {});
  }
}
