/* TapTap H5 rewarded video: https://developer.taptap.cn/minigameapidoc/dev/tutorial/open-capabilities/ad/ad/ */
(function () {
  'use strict';
  let pending = false;
  const ads = {
    lastError: '',
    isSupported() { return typeof window.tap?.createRewardedVideoAd === 'function'; },
    async showRewarded(placement) {
      if (pending || placement !== 'revive') return false;
      ads.lastError = '';
      if (!ads.isSupported()) {
        ads.lastError = '请在 TapTap App 内打开游戏后观看广告';
        return false;
      }
      pending = true;
      return new Promise(resolve => {
        let ad, timer, settled = false;
        function finish(rewarded, message = '') {
          if (settled) return;
          settled = true; clearTimeout(timer); pending = false;
          ads.lastError = message;
          try { ad?.destroy(); } catch (_) { /* Best-effort SDK cleanup. */ }
          resolve(rewarded);
        }
        function fail(error) {
          const code = Number(error?.errCode ?? error?.errno);
          finish(false, code === 1004 ? '暂时没有可用广告，请稍后再试' : '广告加载或播放失败，请稍后再试');
        }
        try {
          // Resolved from this app's live TapTap configuration, not a sample ID.
          ad = window.tap.createRewardedVideoAd({ adUnitId: '1065042', orientation: 'portrait' });
          ad.onClose(result => finish(result?.isEnded === true,
            result?.isEnded === true ? '' : '完整观看广告后才能复活，本次未消耗机会'));
          ad.onError(fail);
          timer = setTimeout(() => finish(false, '广告响应超时，请稍后再试'), 180000);
          Promise.resolve(ad.load()).then(() => {
            if (!settled) return ad.show();
          }).catch(fail);
        } catch (error) { fail(error); }
      });
    }
  };
  window.NeonFlightAds = ads;
})();
