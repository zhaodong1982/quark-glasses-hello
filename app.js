App({
  onLaunch() {
    qk.onLaunch((res) => {
      if (typeof res === 'string') {
        try { res = JSON.parse(res); } catch (e) {}
      }
      console.log('App launched, entry:', res.entry);
    });
  },
});
