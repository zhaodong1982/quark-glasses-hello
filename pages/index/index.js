Page({
  data: {
    greeting: 'Hello World!',
    deviceInfo: null,
  },

  onLoad() {
    this.loadDeviceInfo();
  },

  loadDeviceInfo() {
    qk.getSystemInfo({
      success: (res) => {
        this.setData({
          deviceInfo: {
            platform: res.platform,
            model: res.model,
            system: res.system,
            version: res.version,
            sdkVersion: res.SDKVersion,
            screenWidth: res.screenWidth,
            screenHeight: res.screenHeight,
            env: res.env || 'prod',
          },
        });
        console.log('Device info:', JSON.stringify(res));
      },
      fail: (err) => {
        console.error('getSystemInfo failed:', err);
      },
    });
  },
});
